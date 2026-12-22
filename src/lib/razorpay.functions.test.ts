import { createHmac } from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";
import { checkout } from "./razorpay.functions";
import { verifyGrant } from "../../supabase/functions/_shared/access";
import { checkoutSettings, grantSecretForMode } from "../../supabase/functions/_shared/checkout-settings";

const api = vi.hoisted(() => ({
  orders: { create: vi.fn(), fetch: vi.fn(), fetchPayments: vi.fn() }, payments: { fetch: vi.fn() },
}));
vi.mock("razorpay", () => ({ default: class { orders = api.orders; payments = api.payments; } }));

const config = { mode: "test", liveOrigins: [] as string[], keyId: "rzp_test_fixture", keySecret: "gateway fixture", grantSecret: "grant fixture" };
const site = "https://kifaytitrip.pages.dev";
const other = "https://vishesh0655.github.io";
const env: Record<string, string> = {
  RAZORPAY_KEY_ID: config.keyId, RAZORPAY_KEY_SECRET: config.keySecret, TRIP_GRANT_SECRET: config.grantSecret,
  RAZORPAY_LIVE_KEY_ID: "rzp_live_fixture", RAZORPAY_LIVE_KEY_SECRET: "live fixture",
  TRIP_LIVE_GRANT_SECRET: "b".repeat(64), RAZORPAY_LIVE_ORIGINS: site,
};
const live = checkoutSettings(name => name === "RAZORPAY_MODE" ? "live" : env[name]);
const purchase = { plan: "starter", trip: "a".repeat(64), amount: 4900 };
const order = { id: "order_example", status: "paid", amount: 4900, currency: "INR",
  notes: { tier: "starter", trip: purchase.trip, upgrade: "false" } };
const paid = { id: "pay_example", order_id: order.id, amount: 4900, currency: "INR", status: "captured", amount_refunded: 0 };
const callback = { ...purchase, razorpay_payment_id: paid.id, razorpay_order_id: order.id,
  razorpay_signature: createHmac("sha256", config.keySecret).update(order.id + "|" + paid.id).digest("hex") };
function post(data: object, path = "verify-payment", settings = config, origin = "") {
  return checkout(new Request("https://example.org/api/" + path, {
    method: "POST", headers: { "Content-Type": "application/json", ...(origin && { origin }) }, body: JSON.stringify(data),
  }), settings);
}
beforeEach(() => {
  vi.resetAllMocks();
  api.orders.create.mockResolvedValue(order);
  api.orders.fetch.mockResolvedValue(order);
  api.orders.fetchPayments.mockResolvedValue({ items: [paid] });
  api.payments.fetch.mockResolvedValue(paid);
});
it("restores a paid trip only after checking the bound order and current payment with Razorpay", async () => {
  const created = await (await post(purchase, "create-order", live, site)).json();
  const reference = { ...purchase, razorpay_order_id: created.order_id, order_proof: created.order_proof };
  const restore = (patch = {}) => post({ ...reference, ...patch }, "restore-order", live, site);
  for (const patch of [{ trip: "f".repeat(64) }, { order_proof: undefined }, { order_proof: "0".repeat(64) },
    { plan: "vip", amount: 9900 }, { razorpay_order_id: "order_wrong" }, { upgrade: true }])
    expect((await restore(patch)).status).toBe(400);
  expect(api.orders.fetchPayments).not.toHaveBeenCalled();
  for (const patch of [{ amount_refunded: 1 }, { status: "authorized" }, { order_id: "order_other" },
    { amount: 5000 }, { currency: "USD" }]) {
    api.orders.fetchPayments.mockResolvedValueOnce({ items: [{ ...paid, ...patch }] });
    expect((await restore()).status).toBe(400);
  }
  api.orders.fetch.mockResolvedValueOnce({ ...order, status: "created" });
  api.orders.fetchPayments.mockResolvedValueOnce({ items: [] });
  expect(await (await restore()).json()).toEqual({ ok: true, verified: false });
  api.orders.fetchPayments.mockResolvedValueOnce({ items: [{ ...paid, status: "failed" }, paid] });
  const result = await (await restore()).json();
  expect(await verifyGrant(result.grant, purchase.trip, live.grantSecret)).toBe(true);
  expect(api.orders.create).toHaveBeenCalledTimes(1);
});

it("creates a server-priced order without leaking either secret", async () => {
  const result = await post(purchase, "create-order");
  expect(await result.json()).toEqual({ ok: true, key_id: config.keyId, order_id: order.id,
    order_proof: expect.stringMatching(/^[0-9a-f]{64}$/), amount: 4900, currency: "INR" });
  expect(api.orders.create).toHaveBeenCalledWith(expect.objectContaining({ amount: 4900, currency: "INR", notes: order.notes }));
});
it("stages live secrets without changing test checkout and discloses only the public key ID", async () => {
  const staged = checkoutSettings(name => env[name]);
  expect(staged.mode).toBe("test");
  expect(staged.grantSecret).toBe(config.grantSecret);
  for (const settings of [staged, live]) {
    const result = await post({}, "checkout-config", settings, site);
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(await result.json()).toEqual({ ok: true, key_id: settings.keyId });
  }
  expect(api.orders.create).not.toHaveBeenCalled();
});
it("blocks unapproved origins and refuses malformed or mixed-mode settings", async () => {
  for (const origin of ["", "http://localhost:5173", other, site + ".invalid"])
    expect((await post(purchase, "create-order", live, origin)).status).toBe(403);
  for (const patch of [{ keyId: config.keyId }, { keyId: live.keySecret }, { keySecret: "" },
    { mode: "typo" }, { grantSecret: "" }, { grantSecret: live.keySecret }])
    expect((await post(purchase, "create-order", { ...live, ...patch }, site)).status).toBe(503);
  for (const secret of [undefined, config.grantSecret, "short"])
    expect(grantSecretForMode(name => name === "RAZORPAY_MODE" ? "live" :
      name === "TRIP_LIVE_GRANT_SECRET" ? secret : env[name])).toBe("");
  expect(api.orders.create).not.toHaveBeenCalled();
});
it("binds live orders to the site and trip and keeps test grants out of paid upgrades", async () => {
  const settings = { ...live, liveOrigins: [site, other] };
  const { order_proof } = await (await post(purchase, "create-order", settings, site)).json();
  const receipt = { ...callback, order_proof,
    razorpay_signature: createHmac("sha256", live.keySecret).update(order.id + "|" + paid.id).digest("hex") };
  for (const patch of [{ order_proof: undefined }, { order_proof: "0".repeat(64) }, { trip: "b".repeat(64) },
    { razorpay_order_id: "order_other" }, { razorpay_signature: callback.razorpay_signature }])
    expect((await post({ ...receipt, ...patch }, "verify-payment", settings, site)).status).toBe(400);
  expect((await post(receipt, "verify-payment", settings, other)).status).toBe(400);
  expect(api.orders.fetch).not.toHaveBeenCalled();
  const { grant } = await (await post(receipt, "verify-payment", settings, site)).json();
  expect(await verifyGrant(grant, purchase.trip, live.grantSecret)).toBe(true);
  expect(await verifyGrant(grant, purchase.trip, config.grantSecret)).toBe(false);
  const test = await (await post(callback)).json();
  expect((await post({ ...purchase, plan: "vip", amount: 5000, upgrade: true, starterSignature: test.grant.signature },
    "create-order", settings, site)).status).toBe(400);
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
