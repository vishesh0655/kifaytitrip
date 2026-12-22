import { acceptableRoute } from "./review.ts";
import rail from "./rail.json" with { type: "json" };

// Only the endpoints printed in Trains at a Glance are evidence of a through train.
const cities: Record<string, string> = {
  "udaipur city": "udaipur", "udz": "udaipur", "cdg": "chandigarh",
  "margao": "madgaon", "goa": "madgaon",
  "new delhi": "delhi", "delhi cantt": "delhi", "delhi sarai rohilla": "delhi",
  "anand vihar (t)": "delhi", "h nizamuddin": "delhi", "hazrat nizamuddin": "delhi",
  "mumbai central": "mumbai", "bandra (t)": "mumbai", "lokmanya tilak (t)": "mumbai",
  "csmt mumbai": "mumbai", "mumbai csmt": "mumbai", "agra cantt": "agra",
  "ksr bengaluru": "bengaluru", "smvt bengaluru": "bengaluru", "yesvantpur": "bengaluru",
  "mgr chennai central": "chennai", "chennai egmore": "chennai", "chennai central": "chennai",
  "howrah": "kolkata", "sealdah": "kolkata", "secunderabad": "hyderabad",
};
function station(name: string) {
  const [city, ...area] = name.toLowerCase().split(",").map(s => s.trim());
  const key = city.replaceAll(".", "").replace(/ (?:jn|junction)$/, "");
  if ((cities[key] ?? key) === "udaipur" && area.some(q => !["rajasthan", "udaipur", "india"].includes(q))) return "";
  return cities[key] ?? key;
}

export function railLink(origin: string, destination: string, stopover: string, scope: string) {
  if (!origin || stopover || scope !== "place") return "";
  const [from, to] = [origin, destination].map(station);
  if (!from || !to || from === to) return "";
  for (const [a, b, number] of rail) {
    if (number === "20989/20990") {
      if (from === "chandigarh" && to === "udaipur") return "Chandigarh (CDG) → Udaipur City (UDZ) · 20990";
      if (from === "udaipur" && to === "chandigarh") return "Udaipur City (UDZ) → Chandigarh (CDG) · 20989";
    }
    if (station(a) === from && station(b) === to) return a + " → " + b + " · " + number;
    if (station(b) === from && station(a) === to) return b + " → " + a + " · " + number;
  }
  return "";
}

// Curated road feeders. Only connect to stations with an indexed rail leg.
const gateways = new Map<string, string[]>([
  // https://himachaltourism.gov.in/destination/manali/
  ["manali", ["Chandigarh", "Delhi", "Dehradun"]],
  // https://himachaltourism.gov.in/destination/dharamshala/
  ["dharamshala", ["Pathankot", "Chandigarh", "Delhi"]],
  // https://dehradun.nic.in/how-to-reach/
  ["mussoorie", ["Dehradun"]],
  // https://darjeeling.gov.in/how-to-reach/
  ["darjeeling", ["Siliguri"]],
]);

export function railJourney(origin: string, destination: string, stopover: string, scope: string) {
  if (!origin || scope !== "place") return "";
  const direct = railLink(origin, destination, stopover, scope);
  if (direct) return direct;
  const from = station(origin);
  const to = station(destination);
  const via = station(stopover);
  if (!from || !to || (stopover && !via) || from === to) return "";
  for (const reverse of [false, true]) {
    const town = reverse ? from : to;
    const start = reverse ? to : from;
    const hubs = gateways.get(town) ?? [];
    // Don't send visitors away from their own bus hub just to add a train.
    if (!via && hubs.some(hub => station(hub) === start)) continue;
    for (const hub of hubs) {
      if (via && via !== station(hub)) continue;
      const leg = reverse ? railLink(hub, start, "", "place") : railLink(start, hub, "", "place");
      if (!leg) continue;
      const label = town[0].toUpperCase() + town.slice(1);
      return reverse ? "🚌 " + label + " → " + hub + " · 🚆 " + leg :
        "🚆 " + leg + " · 🚌 " + hub + " → " + label;
    }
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
