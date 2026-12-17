export type Grant = { tier: "starter" | "vip"; trip: string; signature: string };

export async function tripKey(input: {
  scope: string; destination: string; origin: string; stopover: string;
  days: number; travellers: number; budget: number; style: string;
}) {
  const data = JSON.stringify([input.scope, input.destination, input.origin, input.stopover,
    input.days, input.travellers, input.budget, input.style]);
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function grantMessage(tier: "starter" | "vip", trip: string) {
  return "kifayati:grant:v1:" + tier + ":" + trip;
}

export async function verifyGrant(grant: Grant, trip: string, secret: string) {
  if (!secret || grant.trip !== trip || !/^[0-9a-f]{64}$/.test(grant.signature)) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const signature = Uint8Array.from(grant.signature.match(/../g)!, hex => parseInt(hex, 16));
  return crypto.subtle.verify("HMAC", key, signature, encoder.encode(grantMessage(grant.tier, trip)));
}
