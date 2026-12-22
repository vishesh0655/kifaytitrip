import { Buffer } from "node:buffer";

// A prepared itinerary can be saved before checkout. Only the edge function can
// open it, after verifying the signed purchase for this exact trip.
const encoder = new TextEncoder();
async function itineraryKey(secret: string) {
  if (!secret) throw new Error("Missing checkout settings");
  const material = await crypto.subtle.importKey("raw", encoder.encode(secret), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({
    name: "HKDF", hash: "SHA-256", salt: encoder.encode("kifayati:v1"), info: encoder.encode("prepared-itinerary"),
  }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function sealPlan(plan: unknown, trip: string, secret: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: encoder.encode(trip) },
    await itineraryKey(secret), encoder.encode(JSON.stringify(plan)));
  const prepared = Buffer.concat([iv, Buffer.from(data)]).toString("base64");
  if (prepared.length > 250000) throw new Error("Plan too large");
  return prepared;
}

export async function openPlan(prepared: string, trip: string, secret: string) {
  const bytes = Uint8Array.from(Buffer.from(prepared, "base64"));
  const data = await crypto.subtle.decrypt({
    name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: encoder.encode(trip),
  }, await itineraryKey(secret), bytes.slice(12));
  return JSON.parse(new TextDecoder().decode(data));
}
