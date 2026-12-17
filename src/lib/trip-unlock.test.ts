import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { PDF_UPGRADE_PRICE, resolveUnlockAmount, UNLOCK_PRICES, grantMessage, tripKey } from "./trip-unlock";
import { verifyGrant } from "../../supabase/functions/_shared/access";

describe("trip unlock rules", () => {
  it("prices starter web view at 49 rupees", () => { expect(UNLOCK_PRICES.starter).toBe(49); });
  it("prices VIP web + PDF at 99 rupees", () => { expect(UNLOCK_PRICES.vip).toBe(99); });
  it("upgrades starter to VIP for 50 rupees", () => { expect(PDF_UPGRADE_PRICE).toBe(50); });
  it("resolves server-side unlock amounts for new purchases and upgrades", () => {
    expect(resolveUnlockAmount("starter", false)).toBe(49);
    expect(resolveUnlockAmount("vip", false)).toBe(99);
    expect(resolveUnlockAmount("vip", true)).toBe(50);
  });
  it("requires a valid server signature for this exact trip and tier", async () => {
    const input = { scope: "place", origin: "Delhi", destination: "Goa", stopover: "",
      days: 2, travellers: 2, budget: 40000, style: "Comfort" };
    const trip = await tripKey(input);
    const signature = createHmac("sha256", "fixture").update(grantMessage("starter", trip)).digest("hex");
    const proof = { tier: "starter", trip, signature } as const;
    expect(await verifyGrant(proof, trip, "fixture")).toBe(true);
    expect(await verifyGrant(proof, trip, "")).toBe(false);
    expect(await verifyGrant({ ...proof, signature: "0".repeat(64) }, trip, "fixture")).toBe(false);
    expect(await verifyGrant({ ...proof, tier: "vip" }, trip, "fixture")).toBe(false);
    expect(await verifyGrant(proof, await tripKey({ ...input, days: 3 }), "fixture")).toBe(false);
  });
});
