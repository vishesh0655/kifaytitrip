import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { grantMessage, resolveUnlockAmount, type Grant } from "./trip-unlock";

const RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/orders";

const CreateOrderInput = z.object({
  plan: z.enum(["starter", "vip"]),
  upgrade: z.boolean().optional().default(false),
  trip: z.string().regex(/^[a-f0-9]{64}$/),
  starterSignature: z.string().regex(/^[a-f0-9]{64}$/).optional(),
});

const VerifyPaymentInput = CreateOrderInput.extend({
  razorpayOrderId: z.string().trim().min(1).max(100),
  razorpayPaymentId: z.string().trim().min(1).max(100),
  razorpaySignature: z.string().trim().regex(/^[0-9a-f]{64}$/i, "Invalid payment signature"),
});

export type CreateRazorpayOrderResult =
  | {
      ok: true;
      keyId: string;
      orderId: string;
      amountPaise: number;
      amountInr: number;
      currency: "INR";
    }
  | { ok: false; error: string };

export type VerifyRazorpayPaymentResult =
  | { ok: true; verified: true; paymentId: string; grant: Grant }
  | { ok: false; verified: false; error: string };

function getRazorpayConfig() {
  // Keep RAZORPAY_KEY_SECRET strictly server-side (never prefix with VITE_).
  const keyId = process.env["RAZORPAY_KEY_ID"]?.trim();
  const keySecret = process.env["RAZORPAY_KEY_SECRET"]?.trim();
  return { keyId, keySecret };
}

export const createRazorpayOrder = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => CreateOrderInput.parse(input))
  .handler(async ({ data }): Promise<CreateRazorpayOrderResult> => {
    const { keyId, keySecret } = getRazorpayConfig();
    if (!keyId || !keySecret) {
      return { ok: false, error: "Razorpay is not configured on the server." };
    }

    if (data.upgrade && (data.plan !== "vip" || !data.starterSignature ||
      !timingSafeEqual(Buffer.from(data.starterSignature), Buffer.from(createHmac("sha256", keySecret)
        .update(grantMessage("starter", data.trip)).digest("hex"))))) {
      return { ok: false, error: "A verified Starter plan is required." };
    }
    const amountInr = resolveUnlockAmount(data.plan, data.upgrade);
    const amountPaise = amountInr * 100;
    const receipt = `kt_${Date.now()}_${randomUUID().slice(0, 6)}`;
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    try {
      const res = await fetch(RAZORPAY_ORDERS_URL, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt,
          notes: {
            tier: data.plan,
            trip: data.trip,
            upgrade: String(data.upgrade),
          },
        }),
      });

      const json = (await res.json()) as {
        id?: string;
        error?: { description?: string; reason?: string };
      };

      if (!res.ok || !json.id) {
        return {
          ok: false,
          error: json.error?.description || "Could not create Razorpay order. Please try again.",
        };
      }

      return {
        ok: true,
        keyId,
        orderId: json.id,
        amountPaise,
        amountInr,
        currency: "INR",
      };
    } catch {
      return { ok: false, error: "Unable to reach Razorpay. Please try again." };
    }
  });

export const verifyRazorpayPayment = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => VerifyPaymentInput.parse(input))
  .handler(async ({ data }): Promise<VerifyRazorpayPaymentResult> => {
    const { keyId, keySecret } = getRazorpayConfig();
    if (!keyId || !keySecret) {
      return { ok: false, verified: false, error: "Razorpay is not configured on the server." };
    }

    const expected = createHmac("sha256", keySecret)
      .update(`${data.razorpayOrderId}|${data.razorpayPaymentId}`)
      .digest("hex");

    const actualBuf = Buffer.from(data.razorpaySignature.toLowerCase(), "utf8");
    const expectedBuf = Buffer.from(expected.toLowerCase(), "utf8");

    if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
      return { ok: false, verified: false, error: "Payment signature verification failed." };
    }

    const headers = { Authorization: "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64") };
    const failure = { ok: false, verified: false, error: "Payment has not been confirmed for this trip." } as const;
    try {
      const [orderRes, paymentRes] = await Promise.all([
        fetch(RAZORPAY_ORDERS_URL + "/" + encodeURIComponent(data.razorpayOrderId), { headers }),
        fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(data.razorpayPaymentId), { headers }),
      ]);
      if (!orderRes.ok || !paymentRes.ok) return failure;
      const order = await orderRes.json();
      const payment = await paymentRes.json();
      const amount = resolveUnlockAmount(data.plan, data.upgrade) * 100;
      if (order.id !== data.razorpayOrderId || order.status !== "paid" ||
          order.notes?.trip !== data.trip || order.notes.tier !== data.plan ||
          order.notes.upgrade !== String(data.upgrade) || order.amount !== amount || order.currency !== "INR" ||
          payment.id !== data.razorpayPaymentId || payment.order_id !== order.id ||
          payment.amount !== amount || payment.currency !== "INR" || payment.status !== "captured" ||
          payment.amount_refunded !== 0) return failure;
      const signature = createHmac("sha256", keySecret).update(grantMessage(data.plan, data.trip)).digest("hex");
      return { ok: true, verified: true, paymentId: data.razorpayPaymentId,
        grant: { tier: data.plan, trip: data.trip, signature } };
    } catch {
      return failure;
    }
  });
