import { acceptableRoute } from "./review.ts";
import rail from "./rail.json" with { type: "json" };

// Only the endpoints printed in Trains at a Glance are evidence of a through train.
const cities: Record<string, string> = {
  "new delhi": "delhi", "delhi cantt": "delhi", "delhi sarai rohilla": "delhi",
  "anand vihar (t)": "delhi", "h nizamuddin": "delhi", "hazrat nizamuddin": "delhi",
  "mumbai central": "mumbai", "bandra (t)": "mumbai", "lokmanya tilak (t)": "mumbai",
  "csmt mumbai": "mumbai", "mumbai csmt": "mumbai", "agra cantt": "agra",
  "ksr bengaluru": "bengaluru", "smvt bengaluru": "bengaluru", "yesvantpur": "bengaluru",
  "mgr chennai central": "chennai", "chennai egmore": "chennai", "chennai central": "chennai",
  "howrah": "kolkata", "sealdah": "kolkata", "secunderabad": "hyderabad",
};
function station(name: string) {
  const key = name.toLowerCase().replaceAll(".", "").replace(/ jn$/, "").trim();
  return cities[key] ?? key;
}

export function railLink(origin: string, destination: string, stopover: string, scope: string) {
  if (!origin || stopover || scope !== "place") return "";
  const [from, to] = [origin, destination].map(name => station(name.split(",")[0]));
  if (from === to) return "";
  for (const [a, b, number] of rail) {
    if (station(a) === from && station(b) === to) return a + " → " + b + " · " + number;
    if (station(b) === from && station(a) === to) return b + " → " + a + " · " + number;
  }
  return "";
}

export function routeDetails(train: string, routes: Record<string, string>, options: Record<string, number>, restrictRoad = false) {
  const result: Record<string, string> = {};
  if (train) result.train = train;
  for (const key of ["bus", "flight", "car", "bike"]) {
    if (restrictRoad && key !== "flight") continue;
    const detail = routes[key]?.trim();
    if (options[key] > 0 && acceptableRoute(detail)) result[key] = detail;
  }
  if (!result.train && !result.bus && !result.flight && acceptableRoute(routes.route)) result.route = routes.route;
  return result;
}
