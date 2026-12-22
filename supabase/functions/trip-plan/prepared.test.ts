import { expect, it } from "vitest";
import { openPlan, sealPlan } from "./prepared";
import { dayPeriods, validSchedule } from "../_shared/schedule";

const day = {
  day: 1, title: "Jaipur old city", meal: "Kachori in the old city", stay: "Bani Park", tip: "Carry water",
  stops: [
    { time: "08:30", place: "Hawa Mahal, Jaipur", activity: "Walk to the eastern façade." },
    { time: "13:00", place: "City Palace, Jaipur", activity: "Walk across to the palace courtyard." },
    { time: "18:00", place: "Bapu Bazaar, Jaipur", activity: "Browse textiles on the way back." },
  ],
};

it("delivers the same prepared trip and refuses the wrong trip or environment", async () => {
  const value = { summary: "Private itinerary", days: [day] };
  const packed = await sealPlan(value, "trip-one", "isolated fixture");
  expect(packed).not.toContain(value.summary);
  expect(await openPlan(packed, "trip-one", "isolated fixture")).toEqual(value);
  await expect(openPlan(packed, "trip-two", "isolated fixture")).rejects.toThrow();
  await expect(openPlan(packed, "trip-one", "other fixture")).rejects.toThrow();
});

it("requires every day, safe chronological times, distinct activities and a local meal", () => {
  expect(validSchedule([day], 1)).toBe(true);
  expect(dayPeriods(day).afternoon).toContain("City Palace");
  expect(validSchedule([day], 2)).toBe(false);
  expect(validSchedule([day, { ...day, day: 2 }], 2)).toBe(false);
  expect(validSchedule([{ ...day, meal: "" }], 1)).toBe(false);
  expect(validSchedule([{ ...day, day: 0 }], 1)).toBe(false);
  for (const patch of [{ time: "12:00" }, { time: "25:00" }, { activity: "Explore" }, { place: "Hotel" }]) {
    const stops = day.stops.map((s, i) => i === 2 ? { ...s, ...patch } : s);
    expect(validSchedule([{ ...day, stops }], 1)).toBe(false);
  }
});

it("allows shorter first and final days but requires full days between them", () => {
  const transfer = (n: number) => ({
    ...day, day: n, stops: day.stops.map((s, i) => ({
      ...s, activity: s.activity + " Transfer " + n, time: ["06:00", "08:30", "11:00"][i]!,
    })),
  });
  expect(validSchedule([transfer(1), { ...day, day: 2 }, transfer(3)], 3)).toBe(true);
  expect(validSchedule([transfer(1), transfer(2), transfer(3)], 3)).toBe(false);
  expect(validSchedule([transfer(1)], 1)).toBe(false);
});
