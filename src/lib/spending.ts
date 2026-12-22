import { lodgingNights, priceTrip, vehicleCost, type Pricing } from "../../supabase/functions/_shared/trip-pricing";
import type { MockPlan, TripInput } from "./mock-plan";
import type { StayTier, TransportMode } from "./trip-tools";

export const paidStays = ["hostel", "homestay", "hotel", "resort", "tent"] as const;

export function withRates(plan: MockPlan, input: TripInput, edits: Partial<Pricing>): MockPlan {
  if (!plan.pricing) return plan;
  const pricing = { ...plan.pricing, ...edits };
  if (edits.transport !== undefined) delete pricing.localTransit;
  for (const key of paidStays) {
    if (!Number.isFinite(pricing[key]) || pricing[key] < 1) pricing[key] = plan.pricing[key];
  }
  const { costs, options } = priceTrip(pricing, input.days, input.travellers);
  const amounts: Record<string, number> = costs;
  return { ...plan, pricing, options, expenses: plan.expenses.map(item => ({
    ...item, amount: amounts[item.key] ?? item.amount,
  })) };
}

export function spendingRows(
  p: Pricing, input: TripInput, mode: TransportMode, stay: StayTier,
  labels: Record<string, string>, choices: Record<string, string>, customFare?: number,
) {
  const { days, travellers } = input;
  const { meals, costs, options } = priceTrip(p, days, travellers);
  const rows: { key: string; amount: number; label: string; detail: string }[] = [];
  const add = (key: string, amount: number, detail = "") =>
    rows.push({ key, amount, detail, label: labels[key] ?? choices[key] ?? key });
  const money = (n: number) => "₹" + n.toLocaleString("en-IN");
  if (mode === "custom") add("custom", customFare ?? Math.round(p.transport * travellers));
  else if (mode === "car" || mode === "bike") {
    const v = vehicleCost(p, mode);
    const mileage = mode === "car" ? p.carMileage : p.bikeMileage;
    add("fuel", v.fuel, v.distance + " km × " + v.count + " ÷ " + mileage + " km/L × " + money(p.fuelPrice) + "/L");
    add("tolls", v.tolls, v.count + " × " + money(mode === "car" ? p.carTolls : p.bikeTolls));
    add("parking", v.parking, v.count + " × " + money(mode === "car" ? p.carParking : p.bikeParking));
    add("transfers", v.transfers);
  } else if (mode === "train" && p.localTransit && p.transport >= p.localTransit) {
    const fare = (p.transport - p.localTransit) / 2;
    add("train", Math.round(fare * travellers * 2), travellers + " × 2 × " + money(fare));
    add("localTransit", Math.round(p.localTransit * travellers), travellers + " × " + money(p.localTransit));
  } else {
    const fare = mode === "bus" || mode === "flight" ? p[mode] : p.transport;
    add(mode, Math.round(fare * travellers), travellers + " × " + money(fare));
  }
  if (days > 1) {
    const units = stay === "hostel" || stay === "tent" ? travellers : Math.ceil(travellers / 2);
    add(stay, stay === "hotel" ? costs.stays : options[stay], stay === "friends" ? "" :
      units + " " + (stay === "hostel" || stay === "tent" ? labels["people"] : labels["rooms"]) +
      " × " + lodgingNights(p, days) + " " + labels["nights"] + " × " + money(p[stay]));
  }
  for (const key of ["breakfast", "lunch", "dinner", "snacks"] as const) {
    add(key, meals[key], travellers + " × " + days + " " + labels["days"] + " × " + money(p[key]));
  }
  for (const key of ["activities", "permits"] as const) add(key, costs[key], travellers + " × " + money(p[key]));
  return rows;
}
