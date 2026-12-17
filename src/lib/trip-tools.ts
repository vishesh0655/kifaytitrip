import type { MockPlan, TripInput } from "./mock-plan";

export type TransportMode = "train" | "bus" | "flight";
export type StayTier = "hostel" | "hotel" | "resort";

export const TRANSPORT_LABELS: Record<TransportMode, string> = {
  train: "Train / Sleeper",
  bus: "AC Volvo Bus",
  flight: "Flight",
};

export const STAY_LABELS: Record<StayTier, string> = {
  hostel: "Hostel / Homestay",
  hotel: "3★ Hotel",
  resort: "Boutique Stay",
};

const TRANSPORT_MULTIPLIER: Record<TransportMode, number> = {
  train: 1,
  bus: 1.25,
  flight: 2.35,
};

const STAY_MULTIPLIER: Record<StayTier, number> = {
  hostel: 0.78,
  hotel: 1,
  resort: 1.55,
};

export function adjustPlanBudget(
  plan: MockPlan,
  transport: TransportMode,
  stay: StayTier,
): { expenses: MockPlan["expenses"]; total: number } {
  const expenses = plan.expenses.map((item) => {
    if (item.key === "transport") {
      return { ...item, amount: Math.round(item.amount * TRANSPORT_MULTIPLIER[transport]) };
    }
    if (item.key === "stays") {
      return { ...item, amount: Math.round(item.amount * STAY_MULTIPLIER[stay]) };
    }
    return item;
  });
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  return { expenses, total };
}

export function buildGroupSplitMessage(
  input: TripInput,
  total: number,
  transport: TransportMode,
  stay: StayTier,
): string {
  const perPerson = Math.round(total / Math.max(1, input.travellers));
  const route = [input.origin, input.stopover, input.destination].filter(Boolean).join(" → ");
  return [
    `🧳 *${route}* (${input.days} days · ${input.travellers} travellers)`,
    `🚆 Transport: ${TRANSPORT_LABELS[transport]}`,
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

export function readRecentTrips(): TripInput[] {
  try {
    const raw = localStorage.getItem(RECENT_TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TripInput[]).slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function saveRecentTrip(input: TripInput): TripInput[] {
  const existing = readRecentTrips().filter(
    (t) =>
      !(
        t.destination.trim().toLowerCase() === input.destination.trim().toLowerCase() &&
        t.origin.trim().toLowerCase() === input.origin.trim().toLowerCase() &&
        t.days === input.days
      ),
  );
  const next = [input, ...existing].slice(0, 5);
  try {
    localStorage.setItem(RECENT_TRIPS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
