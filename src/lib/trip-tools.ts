import { CONTINGENCY_RATE, type MockPlan, type TripInput } from "./mock-plan";

export type TransportMode = "train" | "bus" | "flight" | "car" | "bike" | "route" | "custom";
export type StayTier = "hostel" | "homestay" | "hotel" | "resort" | "tent" | "friends";

export const TRANSPORT_LABELS: Record<TransportMode, string> = {
  custom: "My transport",
  train: "Train",
  route: "Connecting transport",
  bus: "Bus",
  flight: "Flight",
  car: "Personal car",
  bike: "Personal motorbike",
};

export const STAY_LABELS: Record<StayTier, string> = {
  hostel: "Hostel",
  homestay: "Homestay",
  hotel: "3★ Hotel",
  resort: "Boutique Stay",
  tent: "Tent",
  friends: "Friend’s home",
};

const TRANSPORT_MULTIPLIER: Record<Exclude<TransportMode, "car" | "bike" | "route" | "custom">, number> = {
  train: 1,
  bus: 1.25,
  flight: 2.35,
};

const STAY_MULTIPLIER: Record<Exclude<StayTier, "tent" | "friends">, number> = {
  hostel: 0.55,
  homestay: 0.78,
  hotel: 1,
  resort: 1.55,
};

export function adjustPlanBudget(
  plan: MockPlan,
  transport: TransportMode,
  stay: StayTier,
) {
  const expenses = plan.expenses.map((item) => {
    if (item.key === "transport") {
      if (transport === "custom") return { ...item, label: TRANSPORT_LABELS.custom, amount: plan.customFare ?? item.amount };
      const quote = transport === "train" || transport === "route" ? item.amount : plan.options?.[transport];
      return { ...item, label: TRANSPORT_LABELS[transport], amount: quote ?? (transport === "car" || transport === "bike" || transport === "route" ? item.amount : Math.round(item.amount * TRANSPORT_MULTIPLIER[transport])) };
    }
    if (item.key === "stays") {
      const quote = stay === "hotel" ? item.amount : plan.options?.[stay];
      return { ...item, label: STAY_LABELS[stay], amount: stay === "friends" ? 0 : quote ?? (stay === "tent" ? item.amount : Math.round(item.amount * STAY_MULTIPLIER[stay])) };
    }
    return { ...item };
  });
  const base = expenses.reduce((sum, e) => sum + (e.key === "buffer" ? 0 : e.amount), 0);
  const buffer = expenses.find(e => e.key === "buffer");
  if (buffer) buffer.amount = Math.round(base * CONTINGENCY_RATE);
  const total = base + (buffer?.amount ?? 0);
  return { expenses, total, base, buffer: buffer?.amount ?? 0 };
}

export function stayAvailable(plan: MockPlan, tier: StayTier) {
  // Only explicit hosted lodging may be treated as free. No overnight cost on day trips.
  return tier === "friends" || !plan.pricing || plan.pricing[tier] >= 1;
}

export function defaultTripOptions(plan: MockPlan, style: TripInput["style"]) {
  const modes = (["train", "bus", "flight", "route"] as const).filter(mode =>
    plan.routes ? Boolean(plan.routes[mode]) : mode !== "route");
  const first = modes[0] ?? "route";
  const stays = (["hotel", "hostel", "homestay", "resort"] as const).filter(tier => stayAvailable(plan, tier));
  const firstStay = stays[0] ?? "hotel";
  if (style !== "Budget" && style !== "Very Tight Budget") return { transport: first, stay: firstStay };

  // Compare group totals, including a priced campsite. A vehicle or a host requires explicit opt-in.
  const paid: StayTier[] = [...stays];
  if (stayAvailable(plan, "tent") && (plan.options?.tent ?? 0) > 0) paid.push("tent");
  const transport = modes.reduce((best, mode) =>
    adjustPlanBudget(plan, mode, firstStay).total < adjustPlanBudget(plan, best, firstStay).total ? mode : best, first);
  const stay = paid.reduce<StayTier>((best, tier) =>
    adjustPlanBudget(plan, transport, tier).total < adjustPlanBudget(plan, transport, best).total ? tier : best, firstStay);
  return { transport, stay };
}

export function buildGroupSplitMessage(
  input: TripInput,
  total: number,
  transport: TransportMode,
  stay: StayTier,
  transportLabel = TRANSPORT_LABELS[transport],
): string {
  const perPerson = Math.round(total / Math.max(1, input.travellers));
  const route = [input.origin, input.stopover, input.destination].filter(Boolean).join(" → ");
  return [
    `🧳 *${route}* (${input.days} days · ${input.travellers} travellers)`,
    `🧭 Transport: ${transportLabel}`,
    `🏨 Stay: ${STAY_LABELS[stay]}`,
    `💰 Total Estimate: ₹${total.toLocaleString("en-IN")}`,
    `👥 *Per Person Split: ₹${perPerson.toLocaleString("en-IN")}*`,
    `Planned on Kifayati Trip`,
  ].join("\n");
}

const MOUNTAIN_KEYWORDS = ["manali", "shimla", "ladakh", "leh", "kedarnath", "kasol", "mussoorie", "darjeeling", "gangtok", "spiti", "kashmir", "rishikesh", "nainital"];
const BEACH_KEYWORDS = ["goa", "kerala", "andaman", "pondicherry", "varkala", "gokarna", "lakshadweep", "kochi", "alleppey"];

export function getPackingItems(destination: string): string[] {
  const d = destination.trim().toLowerCase();
  const base = [
    "ID proof & digital ticket copies",
    "Power bank & charging cables",
    "Personal medicines & mini first-aid",
    "Reusable water bottle",
  ];
  if (MOUNTAIN_KEYWORDS.some((k) => d.includes(k))) {
    return [
      ...base,
      "Thermal layer & windproof jacket",
      "Good grip trekking / walking shoes",
      "Lip balm, sunscreen & sunglasses",
      "Warm socks & woollen cap",
    ];
  }
  if (BEACH_KEYWORDS.some((k) => d.includes(k))) {
    return [
      ...base,
      "Breathable cottons & swimwear",
      "SPF 50+ sunscreen & sunglasses",
      "Flip-flops & waterproof phone pouch",
      "Mosquito repellent",
    ];
  }
  return [
    ...base,
    "Comfortable walking sneakers",
    "Light jacket / shrug for AC transit",
    "Sunscreen & sunglasses",
    "Small daypack for sightseeing",
  ];
}

const PACKING_PREFIX = "kifayti_pack:";

export function readPackedSet(destination: string): string[] {
  try {
    const raw = localStorage.getItem(`${PACKING_PREFIX}${destination.trim().toLowerCase()}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function savePackedSet(destination: string, items: string[]): void {
  try {
    localStorage.setItem(`${PACKING_PREFIX}${destination.trim().toLowerCase()}`, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

const RECENT_TRIPS_KEY = "kifayti_recent_trips_v1";
const PURCHASED_TRIPS_KEY = "kt.purchased-trips.v1";

export function clearRecentTrips() {
  try {
    localStorage.removeItem(RECENT_TRIPS_KEY);
    localStorage.removeItem(PURCHASED_TRIPS_KEY);
  } catch { /* Storage is unavailable. */ }
}

function readTrips(key: string): TripInput[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(t => t && typeof t.origin === "string" &&
      typeof t.destination === "string" && typeof t.stopover === "string" && typeof t.style === "string" &&
      typeof t.scope === "string" && Number.isInteger(t.days) && Number.isInteger(t.travellers) &&
      Number.isFinite(t.budget)).slice(0, 5) : [];
  } catch {
    return [];
  }
}

// Keep the exact inputs used by tripKey. Even a change of budget makes a different trip.
function saveTrip(key: string, input: TripInput): TripInput[] {
  const existing = readTrips(key).filter(t =>
    t.scope !== input.scope || t.destination !== input.destination || t.origin !== input.origin ||
    t.stopover !== input.stopover || t.days !== input.days || t.travellers !== input.travellers ||
    t.budget !== input.budget || t.style !== input.style);
  const next = [input, ...existing].slice(0, 5);
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export const readRecentTrips = () => readTrips(RECENT_TRIPS_KEY);
export const saveRecentTrip = (trip: TripInput) => saveTrip(RECENT_TRIPS_KEY, trip);
// This is just an index for finding a receipt. Access still needs server verification.
export const readPurchasedTrips = () => readTrips(PURCHASED_TRIPS_KEY);
export const savePurchasedTrip = (trip: TripInput) => saveTrip(PURCHASED_TRIPS_KEY, trip);
