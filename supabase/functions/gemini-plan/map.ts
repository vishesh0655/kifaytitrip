import { component, matchesParents } from "./places.ts";

// Only send a single missing place to Photon, never a trip or a user's keystrokes.
const cache = new Map<string, { until: number; match: string }>();
type Properties = Record<string, string>;

export function matchFeature(parts: string[], props: Properties) {
  if (!props.name || component(props.name, 0) !== parts[0]) return null;
  if (!["place", "boundary", "natural", "tourism", "historic", "leisure"].includes(props.osm_key)) return null;
  const parents = ["locality", "district", "city", "county", "state", "country"]
    .map(key => props[key]).filter(Boolean).map(value => component(value, 1));
  if (!matchesParents(parts.slice(1), parents)) return null;
  return [...new Set([parts[0], ...parents])].join(", ");
}

export async function mapLookup(parts: string[], endpoint: string) {
  const query = parts.join(", ");
  const cached = cache.get(query);
  if (cached && cached.until > Date.now()) return cached.match;
  const url = new URL(endpoint);
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "8");
  if (/^[\x00-\x7f]+$/.test(query)) url.searchParams.set("lang", "en");
  const response = await fetch(url, {
    headers: { "User-Agent": "KifayatiTrip/1.0 (+https://kifaytitrip.pages.dev)" },
    signal: AbortSignal.timeout(3800),
  });
  if (!response.ok) throw new Error("Photon HTTP " + response.status);
  const { features } = await response.json();
  if (!Array.isArray(features)) throw new Error("Invalid map response");
  const candidates = new Set<string>();
  for (const feature of features) {
    const match = matchFeature(parts, feature.properties);
    if (match) candidates.add(match);
  }
  const match = candidates.size === 1 ? [...candidates][0] : "";
  if (cache.size >= 500) cache.clear();
  cache.set(query, { until: Date.now() + 3600000, match });
  return match;
}
