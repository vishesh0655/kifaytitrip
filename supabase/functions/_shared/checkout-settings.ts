// Server-only. Staging live credentials must never switch a test site to real charges.
type ReadEnv = (name: string) => string | undefined;

export function grantSecretForMode(read: ReadEnv) {
  const mode = read("RAZORPAY_MODE") ?? "test";
  const test = read("TRIP_GRANT_SECRET") ?? "";
  if (mode === "test") return test;
  const live = read("TRIP_LIVE_GRANT_SECRET") ?? "";
  return mode === "live" && /^[0-9a-f]{64}$/.test(live) && live !== test ? live : "";
}

export function checkoutSettings(read: ReadEnv) {
  const mode = read("RAZORPAY_MODE") ?? "test";
  const prefix = mode === "live" ? "RAZORPAY_LIVE_" : "RAZORPAY_";
  return {
    mode,
    keyId: read(prefix + "KEY_ID") ?? "",
    keySecret: read(prefix + "KEY_SECRET") ?? "",
    grantSecret: grantSecretForMode(read),
    liveOrigins: (read("RAZORPAY_LIVE_ORIGINS") ?? "").split(",").map(origin => origin.trim()),
  };
}
