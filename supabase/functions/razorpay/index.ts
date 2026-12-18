import { checkout } from "../../../src/lib/razorpay.functions.ts";

Deno.serve(request => checkout(request, {
  keyId: Deno.env.get("RAZORPAY_KEY_ID") ?? "",
  keySecret: Deno.env.get("RAZORPAY_KEY_SECRET") ?? "",
  grantSecret: Deno.env.get("TRIP_GRANT_SECRET") ?? "",
}));
