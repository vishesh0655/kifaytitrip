import { beforeEach, describe, expect, it } from "vitest";
import { buildMockPlan, type TripInput } from "./mock-plan";
import {
  adjustPlanBudget,
  defaultTripOptions,
  buildGroupSplitMessage,
  getPackingItems,
  readPackedSet,
  readRecentTrips,
  readPurchasedTrips,
  savePurchasedTrip,
  clearRecentTrips,
  savePackedSet,
  saveRecentTrip,
} from "./trip-tools";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, "localStorage", {
    value: {
      removeItem: (k: string) => store.delete(k),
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
  it("never defaults to unavailable trains or zero-priced unavailable modes", () => {
    const plan = buildMockPlan(sampleInput);
    plan.options = { bus: 0, flight: 16000, car: 0, bike: 0, hostel: 700, homestay: 800, resort: 900, tent: 0, friends: 0 };
    plan.routes = { flight: "Flight and ferry" };
    for (const style of ["Budget", "Comfort"] as const) expect(defaultTripOptions(plan, style).transport).toBe("flight");
    plan.routes = { route: "Ferry" };
    expect(defaultTripOptions(plan, "Budget").transport).toBe("route");
  });

  it("uses the cheapest quoted combination only for Budget trips", () => {
    const plan = buildMockPlan(sampleInput);
    plan.options = { car: 100, bike: 50, tent: 0, friends: 0, bus: 500, flight: 9000, hostel: 2000, homestay: 800, resort: 10000 };
    expect(defaultTripOptions(plan, "Budget")).toEqual({ transport: "bus", stay: "homestay" });
    expect(defaultTripOptions(plan, "Very Tight Budget")).toEqual({ transport: "bus", stay: "homestay" });
    expect(defaultTripOptions(plan, "Comfort")).toEqual({ transport: "train", stay: "hotel" });
    plan.options.flight = 400;
    plan.options.hostel = 700;
    expect(defaultTripOptions(plan, "Budget")).toEqual({ transport: "flight", stay: "hostel" });
  });

  it("uses vehicle and campsite quotes and charges no rent at a friend's home", () => {
    const plan = buildMockPlan(sampleInput);
    plan.options = { car: 4500, bike: 2100, tent: 1800, friends: 0, bus: 5000, flight: 10000, hostel: 3000, homestay: 6000, resort: 12000 };
    const camp = adjustPlanBudget(plan, "car", "tent");
    const hosted = adjustPlanBudget(plan, "bike", "friends");
    expect(camp.total - hosted.total).toBe(4704);
    expect(hosted.expenses.find(e => e.key === "stays")?.amount).toBe(0);
  });

  it("keeps the usual choices when all estimates are tied", () => {
    const plan = buildMockPlan(sampleInput);
    plan.expenses.forEach(item => { item.amount = 0; });
    plan.options = { car: 100, bike: 50, tent: 25, friends: 0, bus: 0, flight: 0, hostel: 0, homestay: 0, resort: 0 };
    expect(defaultTripOptions(plan, "Budget")).toEqual({ transport: "train", stay: "hotel" });
    plan.expenses.find(item => item.key === "transport")!.amount = 1000;
    plan.options.flight = 2000;
    expect(defaultTripOptions(plan, "Budget")).toEqual({ transport: "bus", stay: "hotel" });
  });

  it("uses group quotes and recalculates the buffer without changing the original", () => {
    const plan = buildMockPlan(sampleInput);
    plan.options = { car: 100, bike: 50, tent: 25, friends: 0, bus: 5000, flight: 22000, hostel: 6000, homestay: 9000, resort: 25000 };
    const original = structuredClone(plan);
    const bus = adjustPlanBudget(plan, "bus", "hostel");
    const flight = adjustPlanBudget(plan, "flight", "homestay");
    expect(flight.total - bus.total).toBe(22400);
    expect(plan).toEqual(original);
    expect(adjustPlanBudget(plan, "train", "hotel").total).toBe(plan.total);
  });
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

  it("retains the paid inputs when later quotes change or displace a recent trip", () => {
    saveRecentTrip(sampleInput);
    savePurchasedTrip(sampleInput);
    const changed = { ...sampleInput, travellers: 2 };
    saveRecentTrip(changed);
    saveRecentTrip(changed);
    expect(readRecentTrips()).toEqual([changed, sampleInput]);
    for (let budget = 1; budget <= 6; budget++) saveRecentTrip({ ...sampleInput, budget });
    expect(readRecentTrips()).not.toContainEqual(sampleInput);
    expect(readPurchasedTrips()).toEqual([sampleInput]);
    clearRecentTrips();
    expect(readPurchasedTrips()).toEqual([]);
  });

  it("deduplicates and caps recent trips at 5", () => {
    for (let i = 1; i <= 7; i++) {
      saveRecentTrip({ ...sampleInput, destination: `Spot ${i}` });
    }
    const recent = readRecentTrips();
    expect(recent).toHaveLength(5);
    expect(recent[0]?.destination).toBe("Spot 7");
    clearRecentTrips();
    expect(readRecentTrips()).toEqual([]);
  });
});
