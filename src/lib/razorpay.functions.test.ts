import { createHmac } from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";
import { checkout } from "./razorpay.functions";
import { verifyGrant } from "../../supabase/functions/_shared/access";

const api = vi.hoisted(() => ({
  orders: { create: vi.fn(), fetch: vi.fn() }, payments: { fetch: vi.fn() },
}));
vi.mock("razorpay", () => ({ default: class { orders = api.orders; payments = api.payments; } }));

const config = { keyId: "fixture", keySecret: "gateway fixture", grantSecret: "grant fixture" };
const purchase = { plan: "starter", trip: "a".repeat(64), amount: 4900 };
const order = { id: "order_example", status: "paid", amount: 4900, currency: "INR",
  notes: { tier: "starter", trip: purchase.trip, upgrade: "false" } };
const paid = { id: "pay_example", order_id: order.id, amount: 4900, currency: "INR", status: "captured", amount_refunded: 0 };
const callback = { ...purchase, razorpay_payment_id: paid.id, razorpay_order_id: order.id,
  razorpay_signature: createHmac("sha256", config.keySecret).update(order.id + "|" + paid.id).digest("hex") };
function post(data: object, path = "verify-payment") {
  return checkout(new Request("https://example.org/api/" + path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  }), config);
}
beforeEach(() => {
  vi.resetAllMocks();
  api.orders.create.mockResolvedValue(order);
  api.orders.fetch.mockResolvedValue(order);
  api.payments.fetch.mockResolvedValue(paid);
});

it("creates a server-priced order without leaking either secret", async () => {
  const result = await post(purchase, "create-order");
  expect(await result.json()).toEqual({ ok: true, key_id: config.keyId, order_id: order.id, amount: 4900, currency: "INR" });
  expect(api.orders.create).toHaveBeenCalledWith(expect.objectContaining({ amount: 4900, currency: "INR", notes: order.notes }));
});
it("rejects price tampering, invalid upgrades, missing fields and invalid signatures", async () => {
  for (const amount of [0, 99, 100, 9900])
    expect((await post({ ...purchase, amount }, "create-order")).status).toBe(400);
  expect((await post({ ...purchase, plan: "vip", amount: 5000, upgrade: true }, "create-order")).status).toBe(400);
  expect((await post(purchase)).status).toBe(400);
  expect((await post({ ...callback, razorpay_signature: "0".repeat(64) })).status).toBe(400);
  expect(api.orders.create).not.toHaveBeenCalled();
  expect(api.orders.fetch).not.toHaveBeenCalled();
});
it("maps gateway failures without returning raw errors", async () => {
  for (const [code, status] of [[401, 401], [429, 500], [503, 500]]) {
    api.orders.create.mockRejectedValueOnce({ statusCode: code, message: config.keySecret });
    const result = await post(purchase, "create-order");
    expect(result.status).toBe(status);
    expect(await result.text()).not.toContain(config.keySecret);
  }
});
it("requires a matching captured, unrefunded payment on the original trip", async () => {
  for (const patch of [{ status: "authorized" }, { amount_refunded: 1 }, { amount: 1 }, { order_id: "other" }]) {
    api.payments.fetch.mockResolvedValueOnce({ ...paid, ...patch });
    expect((await post(callback)).status).toBe(400);
  }
  expect((await post({ ...callback, trip: "b".repeat(64) })).status).toBe(400);
  const { grant, verified } = await (await post(callback)).json();
  expect(verified).toBe(true);
  expect(await verifyGrant(grant, purchase.trip, config.grantSecret)).toBe(true);
  expect(await verifyGrant(grant, purchase.trip, config.keySecret)).toBe(false);
  api.orders.create.mockResolvedValueOnce({ ...order, amount: 5000 });
  expect((await post({ ...purchase, amount: 5000, plan: "vip", upgrade: true,
    starterSignature: grant.signature }, "create-order")).status).toBe(200);
});
