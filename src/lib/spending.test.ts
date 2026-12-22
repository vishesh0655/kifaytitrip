import { it, expect } from "vitest";
import { initialPricing, vehicleCost, priceTrip, type Rates } from "../../supabase/functions/_shared/trip-pricing";
import { buildMockPlan, type TripInput } from "./mock-plan";
import { defaultTripOptions, stayAvailable, adjustPlanBudget, STAY_LABELS, TRANSPORT_LABELS, type StayTier, type TransportMode } from "./trip-tools";
import { spendingRows, withRates } from "./spending";
import { sleeperRates } from "../../supabase/functions/trip-plan/udaipur";

const rates: Rates = {
  outboundKm: 550, returnKm: 530, localKm: 120, fuelPrice: 100, carTolls: 1200, carParking: 600,
  bikeTolls: 0, bikeParking: 250, transfers: 400, bus: 2200, flight: 9000, transport: 1900,
  hotel: 2000, resort: 4000, homestay: 1300, hostel: 450, tent: 500,
  breakfast: 100, lunch: 150, dinner: 200, snacks: 50, activities: 700, permits: 300,
};
const input: TripInput = { origin: "Delhi", destination: "Manali", stopover: "", scope: "place", style: "Comfort",
  days: 5, travellers: 5, budget: 50000 };
const p = initialPricing(rates, 5);

it("charges only two room nights and reconciles the round trip, local travel, food and buffer", () => {
  const trip = { ...input, origin: "Chandigarh", destination: "Udaipur", travellers: 2, budget: 10000 };
  const raw = { ...buildMockPlan(trip), pricing: initialPricing(sleeperRates, trip.travellers), routes: { train: "20990" } };
  const plan = withRates(raw, trip, {});
  const totals = adjustPlanBudget(plan, "train", "hotel");
  const rows = spendingRows(plan.pricing!, trip, "train", "hotel", {}, {});
  expect(rows.map(row => row.amount)).toEqual([2200, 800, 2200, 600, 1000, 1000, 400, 400, 0]);
  expect(rows.reduce((sum, r) => sum + r.amount, 0)).toBe(totals.base);
  expect(totals).toMatchObject({ base: 8600, buffer: 1032, total: 9632 });
  const changed = withRates(raw, trip, { hotel: 900, transport: 1200 });
  expect(adjustPlanBudget(changed, "train", "hotel").base).toBe(7600);
  expect(spendingRows(changed.pricing!, trip, "train", "hotel", {}, {}).some(r => r.key === "localTransit")).toBe(false);
});

it("charges for return and local driving, counts each vehicle and charges group transfers once", () => {
  expect(vehicleCost(p, "car")).toEqual({ count: 2, distance: 1200, litres: 200, fuel: 20000,
    tolls: 2400, parking: 1200, transfers: 400, total: 24000 });
  expect(vehicleCost({ ...p, cars: 1, carMileage: 10 }, "car").total).toBe(14200);
  expect(vehicleCost({ ...p, bikeMileage: 40 }, "bike").total).toBe(10150);
});
it("uses room nights, per-bed nights and meal days independently", () => {
  const { costs, options } = priceTrip(p, 5, 5);
  expect(costs.stays).toBe(24000);
  expect(options.hostel).toBe(9000);
  expect(costs.food).toBe(12500);
  expect(costs.other).toBe(17500);
  expect(priceTrip(p, 1, 5).costs.stays).toBe(0);
});
it("reconciles every transport and stay with the shown lines and a single buffer", () => {
  const raw = buildMockPlan(input);
  raw.pricing = p;
  raw.expenses.push({ key: "permits", label: "Permits", amount: 0 });
  const plan = withRates(raw, input, { fuelPrice: 103.5, breakfast: 110 });
  for (const mode of Object.keys(TRANSPORT_LABELS) as TransportMode[]) {
    for (const stay of Object.keys(STAY_LABELS) as StayTier[]) {
      const result = adjustPlanBudget(plan, mode, stay);
      const rows = spendingRows(plan.pricing!, input, mode, stay, {}, {});
      const base = rows.reduce((sum, r) => sum + r.amount, 0);
      expect(result.base).toBe(base);
      expect(result.total).toBe(base + Math.round(base * 0.12));
    }
  }
});

it("counts a custom group fare once and permits a prepaid trip", () => {
  const plan = buildMockPlan(input);
  for (const customFare of [0, 765]) {
    const adjusted = adjustPlanBudget({ ...plan, customFare }, "custom", "hotel");
    expect(adjusted.expenses.find(e => e.key === "transport")?.amount).toBe(customFare);
    expect(spendingRows(p, input, "custom", "hotel", {}, {}, customFare)[0]?.amount).toBe(customFare);
  }
});

it("does not interpret missing accommodation quotes as a free stay", () => {
  const plan = withRates({ ...buildMockPlan(input), pricing: { ...p, hostel: 0, homestay: 0, tent: 0 } }, input, {});
  expect(defaultTripOptions(plan, "Very Tight Budget").stay).toBe("hotel");
  expect(stayAvailable(plan, "tent")).toBe(false);
  expect(stayAvailable(plan, "friends")).toBe(true);
});

it("keeps paid nights in very tight budgets even without a hotel quote", () => {
  const trip: TripInput = { ...input, origin: "Chandigarh", stopover: "Shimla", destination: "Narkanda, Himachal Pradesh",
    days: 3, travellers: 2, style: "Very Tight Budget", budget: 5000 };
  const plan = withRates({ ...buildMockPlan(trip), pricing: { ...p, hotel: 0 } }, trip, { hostel: 0, homestay: 0.01 });
  expect(defaultTripOptions(plan, trip.style).stay).toBe("hostel");
  expect(plan.options?.hostel).toBe(1800);
  expect(plan.options?.homestay).toBe(2600);
  expect(plan.options?.friends).toBe(0);
});

it.each(["Budget", "Very Tight Budget"] as const)("compares paid group totals for %s, including campsites", style => {
  const trip = { ...input, travellers: 2, days: 3, style };
  const plan = withRates({ ...buildMockPlan(trip), pricing: p, routes: { train: "Rail", bus: "Bus" } },
    trip, { tent: 300, bus: 700, flight: 100 });
  expect(defaultTripOptions(plan, style)).toEqual({ transport: "bus", stay: "tent" });
  // One double room is cheaper than two tent places, even at a higher unit rate.
  const room = withRates(plan, trip, { homestay: 550 });
  expect(defaultTripOptions(room, style)).toEqual({ transport: "bus", stay: "homestay" });
  expect(defaultTripOptions(plan, "Comfort").stay).toBe("hotel");
});
