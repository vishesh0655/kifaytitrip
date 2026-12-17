import { beforeEach, describe, expect, it } from "vitest";
import { PDF_UPGRADE_PRICE, readUnlock, resolveUnlockAmount, saveUnlock, UNLOCK_PRICES } from "./trip-unlock";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, "localStorage", {
    value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } },
    configurable: true,
  });
});

describe("trip unlock rules", () => {
  it("prices starter web view at 49 rupees", () => { expect(UNLOCK_PRICES.starter).toBe(49); });
  it("prices VIP web + PDF at 99 rupees", () => { expect(UNLOCK_PRICES.vip).toBe(99); });
  it("upgrades starter to VIP for 50 rupees", () => { expect(PDF_UPGRADE_PRICE).toBe(50); });
  it("resolves server-side unlock amounts for new purchases and upgrades", () => {
    expect(resolveUnlockAmount("starter", false)).toBe(49);
    expect(resolveUnlockAmount("vip", false)).toBe(99);
    expect(resolveUnlockAmount("vip", true)).toBe(50);
  });
  it("persists unlock tier per destination", () => {
    saveUnlock("Manali", "starter");
    expect(readUnlock("manali ")).toBe("starter");
    expect(readUnlock("Goa")).toBeNull();
  });
});
