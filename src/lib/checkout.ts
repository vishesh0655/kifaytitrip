import { z } from "zod";
import { tripKey, type Grant } from "./trip-unlock";
import type { TripInput } from "./mock-plan";
import { readPurchasedTrips, savePurchasedTrip } from "./trip-tools";

export const api = import.meta.env.MODE === "pages" || import.meta.env["VITE_USE_HOSTED_CHECKOUT"] === "true"
  ? "https://oqpwchnxndvyqiksweip.supabase.co/functions/v1/razorpay"
  : "/api";

export async function post(action: "checkout-config" | "create-order" | "verify-payment" | "restore-order", data: unknown) {
  const response = await fetch(api + "/" + action, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data), signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(action);
  return response.json();
}

const hex = z.string().regex(/^[a-f0-9]{64}$/);
export const verifiedSchema = z.object({
  ok: z.literal(true), verified: z.literal(true),
  grant: z.object({ tier: z.enum(["starter", "vip"]), trip: hex, signature: hex }),
});
const reference = z.object({
  plan: z.enum(["starter", "vip"]), trip: hex, upgrade: z.boolean(),
  razorpay_order_id: z.string().regex(/^order_[a-zA-Z0-9]{1,80}$/), order_proof: hex,
});
const key = (trip: string, tier: string) => "kt.order.v1." + trip + "." + tier;
const current = "kt.open-trip.v1";

// Persist only the signed order reference. A browser value never authorizes a plan.
export function rememberOrder(value: z.infer<typeof reference>) {
  const order = reference.parse(value);
  localStorage.setItem(key(order.trip, order.plan), JSON.stringify(order));
  sessionStorage.setItem(current, order.trip);
}

export function forgetOpenTrip() {
  try { sessionStorage.removeItem(current); } catch { /* Storage disabled */ }
}

export async function tripsWithOrders(trips: TripInput[]) {
  const saved = new Map<string, TripInput>();
  for (const input of [...readPurchasedTrips(), ...trips]) {
    try {
      const trip = await tripKey(input);
      if (localStorage.getItem(key(trip, "starter")) || localStorage.getItem(key(trip, "vip"))) saved.set(trip, input);
    } catch { /* Allow the normal planner when storage is blocked. */ }
  }
  return [...saved.values()];
}

export async function openTripOnReload(trips: TripInput[]) {
  try {
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type !== "reload") return;
    const active = sessionStorage.getItem(current);
    if (active) for (const trip of trips) if (await tripKey(trip) === active) return trip;
  } catch { /* Recent trips are optional. */ }
  return undefined;
}

export async function restorePurchase(input: TripInput): Promise<Grant | undefined> {
  const trip = await tripKey(input);
  for (const tier of ["vip", "starter"] as const) {
    let raw: string | null;
    try { raw = localStorage.getItem(key(trip, tier)); } catch { return; }
    if (!raw) continue;
    const order = reference.parse(JSON.parse(raw));
    if (order.trip !== trip || order.plan !== tier) throw new Error("Order mismatch");
    const result = await post("restore-order", order);
    if (result.ok === true && result.verified === false) continue;
    const { grant } = verifiedSchema.parse(result);
    if (grant.trip !== trip || grant.tier !== tier) throw new Error("Grant mismatch");
    savePurchasedTrip(input);
    try { sessionStorage.setItem(current, trip); } catch { /* Reopen via recent trips. */ }
    return grant;
  }
  return undefined;
}
