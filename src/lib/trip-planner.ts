import { initialPricing, rateKeys, type Rates } from "../../supabase/functions/_shared/trip-pricing";
import { validSchedule } from "../../supabase/functions/_shared/schedule";
import type { TransportMode, StayTier } from "./trip-tools";
import { tripKey, type Grant } from "./trip-unlock";
import { z } from "zod";
import type { Language } from "./language";
import { CONTINGENCY_RATE, type TripInput, type TravelChecks } from "./mock-plan";

const endpoint = "https://oqpwchnxndvyqiksweip.supabase.co/functions/v1/trip-plan";
export class PlanWithheld extends Error {
  constructor(readonly reason: string) {
    super("Plan withheld");
  }
}
export class UnknownPlace extends Error {
  constructor(readonly fields: ("origin" | "destination" | "stopover")[], readonly suggestions: Record<string, string[]> = {}) {
    super("Unrecognized place");
  }
}
const text = z.string().trim().min(1).max(2000);
const cost = z.number().int().min(0).max(100000000);
const guidance = {
  rates: z.record(z.string(), cost).refine(r => rateKeys.every(key => key in r)).transform(r => r as Rates),
  routes: z.record(z.string(), text),
  checks: z.object({ locations: text, access: text, permits: text, seasonal: text }),
};
const responseSchema = z.object({
  ...guidance,
  options: z.object({ bus: cost, flight: cost, car: cost, bike: cost, tent: cost, friends: z.literal(0), hostel: cost, homestay: cost, resort: cost }),
  summary: text,
  costs: z.object({ stays: cost, transport: cost, food: cost, activities: cost, permits: cost }),
  spots: z.array(z.object({ name: text, why: text, bestTime: text })).length(3),
  food: z.array(text).min(3).max(4),
  days: z.array(z.object({
    title: text, morning: z.string(), afternoon: z.string(), evening: z.string(), stay: text, tip: text,
    day: z.number().int().positive(), meal: text,
    stops: z.array(z.object({ time: text, place: text, activity: text })).min(3).max(6),
  })),
});

export type TripPreferences = {
  transport?: TransportMode; customFare?: number; stay?: StayTier; passportCountry?: string; month?: string; notes: string;
};

const preparedKey = (trip: string) => "kt.prepared.v1." + trip;

export async function prepareItinerary(input: TripInput, language: Language, preferences: TripPreferences) {
  const response = await fetch(endpoint, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, language, preferences, prepare: true }),
    signal: AbortSignal.timeout(108000),
  });
  if (response.status === 409) throw new PlanWithheld((await response.json()).reason);
  if (!response.ok) throw new Error("Preparation failed");
  const { prepared } = z.object({ prepared: z.string().min(64).max(250000) }).parse(await response.json());
  const key = preparedKey(await tripKey(input));
  localStorage.setItem(key, prepared);
  if (localStorage.getItem(key) !== prepared) throw new Error("Unable to save itinerary");
}

export async function generateTripPlan(input: TripInput, language: Language, grant?: Grant,
  preferences?: TripPreferences, restoring = false, usePrepared = false) {
  // Reuse the exact itinerary in this tab only after the server rechecked the order.
  const cacheKey = "kt.plan.v2." + grant?.trip + "." + language;
  if (restoring && grant) {
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) return fullPlan(input, responseSchema.parse(JSON.parse(cached)));
    } catch { /* Regenerate if storage is unavailable or corrupt. */ }
  }
  let prepared: string | null = null;
  if (grant && (restoring || usePrepared)) {
    try { prepared = localStorage.getItem(preparedKey(grant.trip)); } catch { /* Generate with the verified grant. */ }
  }
  const request = () => fetch(prepared ? endpoint + "/deliver" : endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, language, grant, preferences, ...(prepared ? { prepared } : {}) }),
    signal: AbortSignal.timeout(108000),
  });
  let response = await request();
  if (prepared && grant && response.status === 400) {
    // A damaged local copy cannot authorize a plan. The grant is still checked on regeneration.
    prepared = null;
    response = await request();
  }
  if (response.status === 422) {
    const fields = z.array(z.enum(["origin", "destination", "stopover"])).nonempty();
    const payload = await response.json();
    throw new UnknownPlace(fields.parse(payload.invalid), z.record(z.string(), z.array(text)).parse(payload.suggestions ?? {}));
  }
  if (response.status === 409) throw new PlanWithheld((await response.json()).reason);
  if (!response.ok) throw new Error("Trip planner unavailable");
  const payload = await response.json();
  if (!grant) {
    const { base, spots, costs, days, options, routes, checks, rates } = z.object({
      ...guidance,
      preview: z.literal(true), base: z.number().int().positive(),
      options: responseSchema.shape.options,
      costs: z.object({ transport: cost, stays: cost, food: cost, activities: cost, permits: cost }),
      days: z.array(z.object({ title: text, morning: text, afternoon: text,
        evening: text.optional(), tip: text.optional() })).length(Math.ceil(input.days / 2)),
      spots: responseSchema.shape.spots.or(z.tuple([])),
    }).parse(payload);
    const buffer = Math.round(base * CONTINGENCY_RATE);
    const total = base + buffer;
    return {
      summary: "", pricing: initialPricing(rates, input.travellers), routes, checks, spots, food: [], base, buffer, total, options,
      expenses: [
        { key: "stays", label: "Stays", amount: costs.stays },
        { key: "transport", label: "Transport", amount: costs.transport },
        { key: "food", label: "Food & Dining", amount: costs.food },
        { key: "activities", label: "Activities & Entry Tickets", amount: costs.activities },
        { key: "permits", label: "Permit allowance", amount: costs.permits },
        { key: "buffer", label: "Emergency Buffer", amount: buffer },
      ],
      dayList: days.map((day, index) => ({ ...day, day: index + 1, stay: "",
        evening: day.evening ?? "", tip: day.tip ?? "", spend: Math.round(total / input.days) })),
      perDay: Math.round(total / input.days),
      route: [input.origin, input.stopover, input.destination].filter(Boolean),
    };
  }
  const result = responseSchema.parse(payload);
  const plan = fullPlan(input, result);
  try { sessionStorage.setItem(cacheKey, JSON.stringify(result)); } catch { /* Rebuild from the verified order. */ }
  if (!prepared) {
    try { localStorage.removeItem(preparedKey(grant.trip)); } catch { /* Storage unavailable */ }
  }
  return plan;
}

function fullPlan(input: TripInput, result: z.infer<typeof responseSchema>) {
  const { stays, transport, food, activities, permits } = result.costs;
  const base = stays + transport + food + activities + permits;
  if (!base || !validSchedule(result.days, input.days)) throw new Error("Incomplete trip plan");
  const buffer = Math.round(base * CONTINGENCY_RATE);
  const total = base + buffer;
  const perDay = Math.round(total / input.days);
  return {
    summary: result.summary, pricing: initialPricing(result.rates, input.travellers), routes: result.routes, checks: result.checks,
    options: result.options,
    spots: result.spots,
    food: result.food,
    route: [input.origin, input.stopover, input.destination].filter(Boolean),
    expenses: [
      { key: "stays", label: "Stays / Accommodation", amount: stays },
      { key: "transport", label: "Travel & local transport", amount: transport },
      { key: "food", label: "Food & Dining", amount: food },
      { key: "activities", label: "Activities & Entry Tickets", amount: activities },
      { key: "permits", label: "Permit allowance", amount: permits },
      { key: "buffer", label: "Emergency Buffer", amount: buffer },
    ],
    base, buffer, total, perDay,
    dayList: result.days.map((day, index) => ({ ...day, day: index + 1, spend: perDay })),
  };
}

export type Plan = {
  checks: TravelChecks;
  summary: string;
  bestDestinations: { name: string; why: string; bestTime: string }[];
  itinerary: { day: number; title: string; activities: string[]; stay: string }[];
  expenses: { category: string; amount: number; note: string }[];
  total: number;
  tips: string[];
};
