import { minuteLimit, readJson, trustedOrigin } from "../../supabase/functions/_shared/request-guards.ts";
import type { checkoutSettings } from "../../supabase/functions/_shared/checkout-settings.ts";

// Server only. Both the TanStack server and the hosted Edge Function use this handler.
import { Buffer } from "node:buffer";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";
import { z } from "zod";
import { grantMessage, resolveUnlockAmount } from "./trip-unlock.ts";

const allowOrder = minuteLimit(12, 180);
const allowVerification = minuteLimit(30, 400);
const orderIdSchema = z.string().regex(/^order_[A-Za-z0-9]{1,80}$/);
const signature = z.string().regex(/^[a-f0-9]{64}$/);
const purchase = z.object({
  plan: z.enum(["starter", "vip"]),
  trip: signature,
  upgrade: z.boolean().default(false),
  starterSignature: signature.optional(),
  amount: z.number().int().min(100).optional(),
  currency: z.literal("INR").optional(),
}).strict();
const recovery = purchase.extend({
  order_proof: signature,
  razorpay_order_id: orderIdSchema,
});
const payment = recovery.extend({
  order_proof: signature.optional(),
  razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]{1,80}$/),
  razorpay_signature: signature,
});

type Settings = ReturnType<typeof checkoutSettings>;
const sign = (key: string, value: string) => createHmac("sha256", key).update(value).digest("hex");
const matches = (expected: string, actual: string) =>
  timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(actual, "hex"));

export async function checkout(request: Request, config: Settings) {
  const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin" });
  const reply = (status: number, body: object) => Response.json(body, { status, headers });
  const fail = (status: number, error: string) => reply(status, { ok: false, error });
  const origin = request.headers.get("origin");
  const { mode, keyId, keySecret, grantSecret, liveOrigins } = config;
  if (origin) {
    if (!trustedOrigin(origin)) return fail(403, "origin");
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Headers", "content-type");
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  if (mode === "live" && (!origin?.startsWith("https://") || !liveOrigins.includes(origin)))
    return fail(403, "origin");
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return fail(405, "method");
  const action = new URL(request.url).pathname.split("/").pop();
  if (action !== "create-order" && action !== "verify-payment" && action !== "checkout-config" && action !== "restore-order")
    return fail(404, "endpoint");
  if (!request.headers.get("content-type")?.startsWith("application/json")) return fail(400, "input");
  const input = await readJson(request, 4096);
  if (!input.ok) return fail(input.status, "input");
  if ((mode !== "test" && mode !== "live") || !keyId.startsWith("rzp_" + mode + "_") ||
      !/^rzp_(test|live)_[A-Za-z0-9]+$/.test(keyId) || !keySecret || !grantSecret ||
      keySecret === keyId || keySecret === grantSecret || keyId === grantSecret)
    return fail(503, "configuration");
  if (action === "checkout-config") return reply(200, { ok: true, key_id: keyId });
  const body = input.data;
  const callback = action === "verify-payment" ? payment.safeParse(body) : null;
  const restore = action === "restore-order" ? recovery.safeParse(body) : null;
  const parsed = callback ?? restore ?? purchase.safeParse(body);
  if (!parsed.success) return fail(400, "input");
  const data = parsed.data;
  const amount = resolveUnlockAmount(data.plan, data.upgrade) * 100;
  if (!Number.isSafeInteger(amount) || amount < 100 || (data.amount !== undefined && data.amount !== amount))
    return fail(400, "amount");
  // Recovery already has a signed order which could only be created after the upgrade check.
  if (data.upgrade && (data.plan !== "vip" || (!restore && (!data.starterSignature ||
      !matches(sign(grantSecret, grantMessage("starter", data.trip)), data.starterSignature)))))
    return fail(400, "upgrade");

  // Carry the server-issued order ID and purchase across requests without a database.
  const orderProof = (id: string) => sign(grantSecret, JSON.stringify([
    "kifayati:order:v1", keyId, origin, id, data.trip, data.plan, data.upgrade, amount, "INR",
  ]));
  try {
    const client = new Razorpay({ key_id: keyId, key_secret: keySecret });
    if (!callback && !restore) {
      if (!allowOrder(request)) return fail(429, "rate");
      const order = await client.orders.create({
        amount, currency: "INR", receipt: "kt_" + randomUUID(),
        notes: { tier: data.plan, trip: data.trip, upgrade: String(data.upgrade) },
      });
      if (!orderIdSchema.safeParse(order.id).success || Number(order.amount) !== amount || order.currency !== "INR")
        return fail(500, "order");
      return reply(200, { ok: true, key_id: keyId, order_id: order.id, order_proof: orderProof(order.id), amount, currency: "INR" });
    }

    const receipt = callback ?? restore;
    if (!receipt?.success) return fail(400, "input");
    const { razorpay_order_id: orderId, order_proof: binding } = receipt.data;
    // Only older test clients can omit the order binding during the rollout.
    if (binding ? !matches(orderProof(orderId), binding) : mode !== "test") return fail(400, "order");
    const paymentId = callback?.success ? callback.data.razorpay_payment_id : null;
    if (callback?.success && !matches(sign(keySecret, orderId + "|" + paymentId), callback.data.razorpay_signature))
      return fail(400, "signature");

    // Reconcile the signed callback against Razorpay's server-side order and captured payment.
    if (!allowVerification(request)) return fail(429, "rate");
    const [order, payments] = await Promise.all([
      client.orders.fetch(orderId),
      paymentId ? client.payments.fetch(paymentId).then(p => [p]) : client.orders.fetchPayments(orderId).then(r => r.items),
    ]);
    if (order.id !== orderId || order.notes?.["trip"] !== data.trip ||
        order.notes["tier"] !== data.plan || order.notes["upgrade"] !== String(data.upgrade) ||
        Number(order.amount) !== amount || order.currency !== "INR")
      return fail(400, "unconfirmed");
    if (restore && order.status !== "paid" && payments.every(p => p.status === "failed"))
      return reply(200, { ok: true, verified: false });
    const paid = payments.find(p => p.status === "captured" && p.order_id === orderId);
    if (order.status !== "paid" || !paid || (paymentId && paid.id !== paymentId) || Number(paid.amount) !== amount ||
        paid.currency !== "INR" || paid.status !== "captured" || paid.amount_refunded !== 0)
      return fail(400, "unconfirmed");
    return reply(200, { ok: true, verified: true, grant: {
      tier: data.plan, trip: data.trip, signature: sign(grantSecret, grantMessage(data.plan, data.trip)),
    } });
  } catch (error) {
    return (error as { statusCode?: number } | null)?.statusCode === 401
      ? fail(401, "authentication") : fail(500, "gateway");
  }
}
