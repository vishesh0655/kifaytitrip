import type { Pricing } from "../../supabase/functions/_shared/trip-pricing";
import type { Stop } from "../../supabase/functions/_shared/schedule";
// Instant, offline trip plan built from structured templates — never calls an API,
// so the result view can always render.
export const TRAVEL_STYLES = ["Very Tight Budget", "Budget", "Comfort", "Luxury", "Adventure", "Family", "Spiritual"] as const;
export type TravelStyle = (typeof TRAVEL_STYLES)[number];
export type Scope = "place" | "state" | "country";

export type TripInput = {
  scope: Scope;
  destination: string;
  origin: string;
  stopover: string;
  days: number;
  travellers: number;
  budget: number;
  style: TravelStyle;
};

export const CONTINGENCY_RATE = 0.12;

// Per person per day, INR: stays, local transport, food, activities.
const RATES: Record<TravelStyle, [number, number, number, number]> = {
  "Very Tight Budget": [350, 200, 300, 50],
  Budget: [600, 300, 400, 200],
  Comfort: [1500, 600, 800, 500],
  Luxury: [5000, 1800, 2000, 1500],
  Adventure: [1000, 800, 600, 1200],
  Family: [1300, 600, 700, 500],
  Spiritual: [700, 400, 400, 200],
};

const TIPS: Record<TravelStyle, string> = {
  "Very Tight Budget": "Choose nearby free attractions and shared transport.",
  Budget: "Best local transport: Shared Auto / State Bus",
  Comfort: "Best local transport: App cab / Metro",
  Luxury: "Best local transport: Private chauffeur car",
  Adventure: "Best local transport: Rented bike / Jeep",
  Family: "Best local transport: Full-day hired taxi",
  Spiritual: "Best local transport: Shared Auto / Walk to ghats",
};

const SLOTS: [string, string, string][] = [
  ["Sunrise viewpoint & chai at a local stall", "Old market walk and street-food lunch", "Sunset at the main promenade"],
  ["Heritage fort / temple visit", "Museum and local handicraft bazaar", "Dinner at a famous family-run dhaba"],
  ["Day trip to a nearby lake or waterfall", "Picnic lunch with regional thali", "Evening cultural show or aarti"],
  ["Nature trail or botanical garden", "Café hopping in the old quarter", "Night market & souvenir shopping"],
  ["Village / countryside excursion", "Cooking class or farm lunch", "Bonfire or rooftop dinner"],
];

export type TravelChecks = { locations: string; access: string; permits: string; seasonal: string };
export type MockPlan = {
  customFare?: number;
  pricing?: Pricing;
  checks?: TravelChecks;
  routes?: Partial<Record<"train" | "bus" | "flight" | "car" | "bike" | "route" | "custom", string>>;
  options?: { bus: number; flight: number; car: number; bike: number; tent: number; friends: number; hostel: number; homestay: number; resort: number };
  summary?: string;
  food?: string[];
  route: string[];
  expenses: { key: string; label: string; amount: number }[];
  base: number;
  buffer: number;
  total: number;
  perDay: number;
  dayList: { day: number; title: string; morning: string; afternoon: string; evening: string; spend: number; tip: string;
    stops?: Stop[]; meal?: string; stay?: string }[];
};

export function buildMockPlan(i: TripInput): MockPlan {
  const [s, t, f, a] = RATES[i.style];
  const pd = i.days * i.travellers;
  const stays = s * pd, transport = t * pd, food = f * pd, activities = a * pd;
  const base = stays + transport + food + activities;
  const buffer = Math.round(base * CONTINGENCY_RATE);
  const total = base + buffer;
  const perDay = Math.round(total / i.days);
  const where = i.destination.trim();
  const dayList = Array.from({ length: i.days }, (_, k) => {
    const slot = SLOTS[k % SLOTS.length]!;
    const first = k === 0, last = k === i.days - 1 && i.days > 1;
    const stopDay = i.stopover && k === 0;
    return {
      day: k + 1,
      title: first ? (stopDay ? `${i.origin || "Start"} → ${i.stopover} → ${where}` : `Arrive in ${where}`) : last ? `Last day in ${where} & return` : `Explore ${where}`,
      morning: stopDay ? `Halt at ${i.stopover} for breakfast & a quick look around` : `${slot[0]}, ${where}`,
      afternoon: first ? "Check in, rest and an easy local lunch" : slot[1],
      evening: last ? "Pack up, last-minute shopping and depart" : slot[2],
      spend: perDay,
      tip: TIPS[i.style],
    };
  });
  return {
    route: [i.origin.trim(), i.stopover.trim(), where].filter(Boolean),
    expenses: [
      { key: "stays", label: "Stays / Accommodation", amount: stays },
      { key: "transport", label: "Local Transport & Fuel/Fares", amount: transport },
      { key: "food", label: "Food & Dining", amount: food },
      { key: "activities", label: "Activities & Entry Tickets", amount: activities },
      { key: "buffer", label: "Emergency Buffer", amount: buffer },
    ],
    base, buffer, total, perDay, dayList,
  };
}

const inr = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN");

export function whatsappSummary(i: TripInput, p: MockPlan): string {
  return [
    `🧳 *Kifayati Trip: ${p.route.join(" → ")}*`,
    `${i.days} Days • ${i.travellers} Travellers • ${i.style}`,
    "",
    "*Budget*",
    ...p.expenses.map((e) => `• ${e.label}: ${inr(e.amount)}`),
    `*Total: ${inr(p.total)}* (your budget ${inr(i.budget)})`,
    "",
    "*Itinerary*",
    ...p.dayList.flatMap(d => [
      `• Day ${d.day} · ${d.title}`,
      ...(d.stops?.map(s => `${s.time} · ${s.place} — ${s.activity}`) ?? [d.morning, d.afternoon, d.evening]),
      ...(d.meal ? ["🍽 " + d.meal] : []),
      ...(d.stay ? [(d.day === i.days ? "🏁 " : "🛏 ") + d.stay] : []),
      "💡 " + d.tip, "",
    ]),
    ...(p.food?.length ? ["", "*Local food*", ...p.food] : []),
  ].join("\n");
}
