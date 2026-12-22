export type Stop = { time: string; place: string; activity: string };
export type ScheduledDay = {
  day: number; title: string; stops: Stop[]; meal: string; stay: string; tip: string;
};

export const clockTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const generic = /^(?:(?:local |city )?(?:sightseeing|market|hotel|restaurant|attractions?|tour)|explore(?: the city| nearby)?|free time|breakfast|lunch|dinner|rest|day\s*\d+|location|destination|home|tbd|n\/?a|none|unknown|placeholder|स्थानीय बाज़ार|दर्शनीय स्थल)[.!]?$/iu;
const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/gu, " ");

// Check the actual sequence before displaying it, including when reading a cached plan.
export function scheduleIssue(days: ScheduledDay[], count: number) {
  if (!Array.isArray(days) || days.length !== count) return "day-count";
  const seen = new Set<string>();
  const specific = (text: string) => typeof text === "string" && text.trim().length > 2 && !generic.test(normalize(text));
  for (const [index, day] of days.entries()) {
    if (day?.day !== index + 1) return "day-number";
    if (!specific(day.title) || !specific(day.meal)) return "title-or-meal";
    if (!Array.isArray(day.stops) || day.stops.length < 3 || day.stops.length > 6) return "stop-count";
    let previous = "";
    const activities = new Set<string>();
    const periods = new Set<number>();
    for (const stop of day.stops) {
      if (!stop || typeof stop.time !== "string" || !clockTime.test(stop.time) || stop.time <= previous) return "stop-times";
      if (!specific(stop.place)) return "place";
      if (!specific(stop.activity) || stop.activity.trim().length < 12) return "activity";
      previous = stop.time;
      periods.add(stop.time < "12:00" ? 0 : stop.time < "17:00" ? 1 : 2);
      activities.add(normalize(stop.activity));
    }
    const key = Array.from(activities).join("|");
    // An overnight departure or a morning arrival can legitimately take only part of a day.
    if (periods.size !== 3 && (count === 1 || (index > 0 && index < count - 1))) return "missing-period";
    if (activities.size !== day.stops.length || seen.has(key)) return "repeated-stops";
    seen.add(key);
  }
  return "";
}

export function validSchedule(days: ScheduledDay[], count: number) {
  return !scheduleIssue(days, count);
}

// Older clients still expect these strings. Keep them in sync with the timed stops.
export function dayPeriods(day: ScheduledDay) {
  const describe = (start: string, end: string) => day.stops
    .filter(s => s.time >= start && s.time < end)
    .map(s => s.time + " · " + s.place + " — " + s.activity).join(" ");
  return { morning: describe("00:00", "12:00"), afternoon: describe("12:00", "17:00"), evening: describe("17:00", "24:00") };
}
