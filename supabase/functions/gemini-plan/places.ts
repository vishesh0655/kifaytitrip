// GeoNames via cities.json 1.1.67 (CC BY 4.0), grouped by administrative region.
import regions from "./regions.json" with { type: "json" };

function normalize(name: string) {
  return name.trim().toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
}

const aliases = new Map(Object.entries({
  bangalore: "bengaluru", gurgaon: "gurugram", bombay: "mumbai", calcutta: "kolkata",
  madras: "chennai", banaras: "varanasi", kashi: "varanasi", usa: "united states",
  uk: "united kingdom", uae: "united arab emirates", "दिल्ली": "delhi",
  "वाराणसी": "varanasi", "आगरा": "agra", "जयपुर": "jaipur", "मुंबई": "mumbai",
}));

const countries = new Set<string>();
const states = new Set<string>();
const places = new Set<string>();
const byRegion = regions.map(([country, state, names]) => {
  const nation = normalize(country);
  const region = normalize(state);
  countries.add(nation);
  if (region) states.add(region);
  const cities = names.split("|").map(normalize);
  for (const city of cities) places.add(city);
  return { nation, region, cities };
});

// Small destinations and common spellings absent from the city dataset.
const additions: [string, string[]][] = [
  ["uttarakhand", ["kedarnath", "badrinath", "gangotri", "yamunotri"]],
  ["west bengal", ["darjeeling"]], ["himachal pradesh", ["kasol", "spiti valley"]],
  ["kerala", ["alleppey", "munnar"]], ["haryana", ["gurugram"]],
];
for (const [state, names] of additions) {
  const row = byRegion.find(r => r.nation === "india" && r.region === state);
  row?.cities.push(...names);
  for (const name of names) places.add(name);
}

export function knownPlace(value: string, scope: "place" | "state" | "country") {
  const parts = value.split(",").map(part => {
    const name = normalize(part);
    return aliases.get(name) ?? name;
  });
  if (parts.length > 3 || parts.some(part => (part.match(/\p{L}/gu)?.length ?? 0) < 2)) return false;
  const [name, area, country] = parts;
  if (scope === "country") return parts.length === 1 && countries.has(name);
  if (!area) return states.has(name) || (scope === "place" && places.has(name));
  return byRegion.some(row => {
    if (country ? country !== row.nation || area !== row.region : area !== row.region && area !== row.nation)
      return false;
    return name === row.region || (scope === "place" && row.cities.includes(name));
  });
}
