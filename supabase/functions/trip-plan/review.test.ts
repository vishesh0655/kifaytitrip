import { it, expect, vi } from "vitest";
import { matchesTransport, correction, validDraft, applyReview, acceptableRoute, reviewDraft, requestDraft } from "./review";

function draft() {
  const day = { title: "Old town", morning: "Walk through the market", afternoon: "Museum visit", evening: "Evening walk", tip: "Check opening hours" };
  return {
    days: [day, { ...day, title: "Gardens", morning: "Explore the park" }],
    routes: { bus: "Bus to town", flight: "Airport and transfer" },
    costs: { food: 1000, stays: 1200, transport: 500 },
    options: { hostel: 0, hotel: 1200 },
    checks: { access: "Arrive by road", seasonal: "Check for closures" },
  };
}

it("blocks duplicate, missing and unsafe days and missing accommodation", () => {
  const plan = draft();
  expect(validDraft(plan, 4, false)).toBe(true);
  expect(validDraft(plan, 5, false)).toBe(false);
  expect(validDraft(plan, 4, true)).toBe(false);
  expect(validDraft({ ...plan, days: [plan.days[0]!, plan.days[0]!] }, 4, false)).toBe(false);
  for (const value of ["TBD", "", "No visa required", "Visit https://example.com"]) {
    plan.days[0]!.morning = value;
    expect(validDraft(plan, 4, false)).toBe(false);
  }
  const noStay = draft();
  noStay.costs.stays = 0;
  expect(validDraft(noStay, 4, false)).toBe(false);
});

it("never silently substitutes an unsupported selected mode or stay", () => {
  const verdict = { decision: "pass", issue: "none", unsupported: ["flight"] };
  const plan = draft();
  expect(applyReview(plan, verdict, "bus")).toBe(true);
  expect(plan.routes).toEqual({ bus: "Bus to town" });
  expect(applyReview(draft(), verdict, "flight")).toBe(false);
  expect(applyReview(draft(), verdict, "bus", "hostel")).toBe(false);
  expect(applyReview(draft(), verdict, "custom", "friends")).toBe(true);
  for (const bad of [null, {}, { decision: "pass" }, { decision: "reject", unsupported: [] },
    { decision: "pass", issue: "none", unsupported: ["bus","flight"] }]) expect(applyReview(draft(), bad)).toBe(false);
  for (const value of ["No direct bus available", "Not feasible due to snow", "N/A", "उपलब्ध नहीं"]) {
    expect(acceptableRoute(value)).toBe(false);
  }
});

it("retries temporary outages within the deadline and respects rate limits", async () => {
  vi.useFakeTimers();
  try {
    const generate = vi.fn().mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 502 })).mockResolvedValue(new Response());
    const pending = requestDraft(generate, Date.now() + 60000);
    await vi.runAllTimersAsync();
    expect((await pending).ok).toBe(true);
    expect(generate).toHaveBeenCalledTimes(3);
    generate.mockResolvedValueOnce(new Response(null, { status: 503 }));
    expect((await requestDraft(generate, Date.now() + 500)).status).toBe(503);
    generate.mockResolvedValueOnce(new Response(null, { status: 429 }));
    expect((await requestDraft(generate, Date.now() + 60000)).status).toBe(429);
    expect(generate).toHaveBeenCalledTimes(5);
  } finally { vi.useRealTimers(); }
});

it("does not accept an interrupted review", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ candidates: [{ finishReason: "MAX_TOKENS" }] })));
  try {
    await expect(reviewDraft("https://example.invalid", "test", {})).rejects.toThrow("Incomplete review");
  } finally {
    vi.unstubAllGlobals();
  }
});

it("only retries fixable drafts with a known issue and never passes them directly", () => {
  const review = { decision: "revise", issue: "geography", unsupported: [] };
  expect(correction(review)).toContain("geography");
  expect(applyReview(draft(), review)).toBe(false);
  expect(correction({ ...review, issue: "untrusted text" })).toBe("");
  expect(correction({ ...review, decision: "reject" })).toBe("");
  expect(applyReview(draft(), { ...review, decision: "pass" })).toBe(false);
});

it("requires complete paid days and allows an explicitly chosen vehicle without a bus", () => {
  const sample = draft();
  const paid = {
    ...sample, summary: "Two days in town", food: ["Thali", "Steamed momos", "Local sweets"],
    spots: ["Museum", "Garden", "Old market"].map(name => ({ name, why: "Explore on foot", bestTime: "Morning" })),
    days: sample.days.map((day, i) => ({ ...day, day: i + 1, stay: "Town centre", meal: "Thali near the market",
      stops: [
        { time: "08:30", place: "Old town", activity: day.morning },
        { time: "13:00", place: "Central park", activity: "Stop for lunch by the fountain" },
        { time: "17:30", place: "City centre", activity: "Cross the bridge on foot" },
      ] })),
    routes: { car: "Drive by road" },
  };
  expect(validDraft(paid, 2, true)).toBe(true);
  expect(validDraft({ ...paid, food: [] }, 2, true)).toBe(false);
  const verdict = { decision: "pass", unsupported: [], issue: "none" };
  expect(applyReview(paid, verdict, "car")).toBe(true);
  expect(applyReview(paid, verdict)).toBe(false);
});

it("blocks substituted flights and trains on bus trips including access notes", () => {
  const plan = draft();
  expect(matchesTransport(plan, "bus")).toBe(true);
  for (const wrong of ["Take a flight", "Fly to Delhi", "Flight se jao", "हवाई अड्डे जाएँ", "Take the train"]) {
    plan.checks.access = wrong;
    expect(matchesTransport(plan, "bus")).toBe(false);
  }
  const mixed = { ...draft(), routes: { train: "🚆 Madgaon → Chandigarh · 🚌 Chandigarh → Manali" } };
  mixed.checks.access = "Train to Chandigarh";
  expect(matchesTransport(mixed, "train")).toBe(false);
  mixed.checks.access += " then bus to Manali";
  expect(matchesTransport(mixed, "train")).toBe(true);
  mixed.days[1]!.morning = "Fly to Delhi";
  expect(matchesTransport(mixed, "train")).toBe(false);
});
