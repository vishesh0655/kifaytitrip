import { beforeEach, describe, expect, it } from "vitest";
import { buildMockPlan, type TripInput } from "./mock-plan";
import {
  adjustPlanBudget,
  buildGroupSplitMessage,
  getPackingItems,
  readPackedSet,
  readRecentTrips,
  savePackedSet,
  saveRecentTrip,
} from "./trip-tools";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, "localStorage", {
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
    configurable: true,
  });
});

const sampleInput: TripInput = {
  scope: "place",
  destination: "Manali",
  origin: "Delhi",
  stopover: "Chandigarh",
  days: 5,
  travellers: 4,
  budget: 25000,
  style: "Comfort",
};

describe("trip tools", () => {
  it("adjusts transport and stay budgets cleanly", () => {
    const plan = buildMockPlan(sampleInput);
    const base = adjustPlanBudget(plan, "train", "hotel");
    const upgraded = adjustPlanBudget(plan, "flight", "resort");
    expect(upgraded.total).toBeGreaterThan(base.total);
  });

  it("formats a WhatsApp group split summary with per-person cost", () => {
    const msg = buildGroupSplitMessage(sampleInput, 20000, "bus", "hostel");
    expect(msg).toContain("Delhi → Chandigarh → Manali");
    expect(msg).toContain("Per Person Split: ₹5,000");
  });

  it("returns mountain-specific packing items for Manali and beach items for Goa", () => {
    expect(getPackingItems("Manali").some((i) => i.toLowerCase().includes("thermal"))).toBe(true);
    expect(getPackingItems("Goa").some((i) => i.toLowerCase().includes("swimwear"))).toBe(true);
  });

  it("persists packed checklist items per destination", () => {
    savePackedSet("Manali", ["Power bank & charging cables"]);
    expect(readPackedSet("manali ")).toEqual(["Power bank & charging cables"]);
  });

  it("deduplicates and caps recent trips at 5", () => {
    for (let i = 1; i <= 7; i++) {
      saveRecentTrip({ ...sampleInput, destination: `Spot ${i}` });
    }
    const recent = readRecentTrips();
    expect(recent).toHaveLength(5);
    expect(recent[0]?.destination).toBe("Spot 7");
  });
});
