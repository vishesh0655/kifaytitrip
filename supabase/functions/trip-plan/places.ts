// GeoNames via cities.json 1.1.67 (CC BY 4.0), grouped by administrative region.
import regions from "./regions.json" with { type: "json" };
import india from "./india.json" with { type: "json" };
import { gunzipSync } from "node:zlib";
import { Buffer } from "node:buffer";

function normalize(name: string) {
  return name.trim().toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
}

const aliases = new Map(Object.entries({
  bangalore: "bengaluru", gurgaon: "gurugram", bombay: "mumbai", calcutta: "kolkata",
  madras: "chennai", banaras: "varanasi", kashi: "varanasi", usa: "united states",
  uk: "united kingdom", uae: "united arab emirates", "दिल्ली": "delhi",
  "वाराणसी": "varanasi", "आगरा": "agra", "जयपुर": "jaipur", "मुंबई": "mumbai",
  "गोपेश्वर": "gopeshwar", "चमोली": "chamoli", "उत्तराखंड": "uttarakhand", "लद्दाख": "ladakh",
  uttrakhand: "uttarakhand", uttarakhnd: "uttarakhand", uttarkhand: "uttarakhand",
  "uttar khand": "uttarakhand", "udham singh nagar district": "udham singh nagar",
  "रुद्रपुर": "rudrapur", "उत्तराखण्ड": "uttarakhand",
  "jammu & kashmir": "jammu and kashmir", "uttaranchal": "uttarakhand",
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

// Match qualifiers on the same record. A real district in a different
// state must never make an unrelated locality valid.
export function indianPlace([name, ...qualifiers]: string[]) {
  if (!/^[a-z][a-z .'&-]*[a-z]$/.test(name) || name.length < 3) return false;
  if (qualifiers.at(-1) === "india") qualifiers.pop();
  if (qualifiers.length > 2) return false;
  const [area, region] = qualifiers;
  const locality = "|" + name + "|";
  return india.some(([state, district, names]) => {
    if (region && region !== state) return false;
    if (area && area !== district && (region || area !== state)) return false;
    return names.includes(locality) || (name === district && !region && (!area || area === state));
  });
}

type Scope = "place" | "state" | "country";

export function component(value: string, index: number) {
  let name = normalize(value).replace(/[’‘]/g, "'");
  if (index === 0) {
    name = name.replace(/^(?:village|vill\.?|gram|ग्राम|गाँव)\s+/, "");
    if (/^(?:udaipur city|udaipur city railway station|udaipur city \(udz\)|udz|उदयपुर|उदयपुर सिटी)$/.test(name)) return "udaipur";
    if (/^(?:chandigarh (?:jn\.?|junction|railway station|\(cdg\))|cdg|चंडीगढ़|चंडीगढ)$/.test(name)) return "chandigarh";
  }
  else name = name.replace(/^(?:district|distt?\.?|state|tehsil|tahsil|taluk|taluka|जिला|ज़िला|तहसील)\s*[:.-]?\s+/, "")
    .replace(/\s+(?:district|state|tehsil|tahsil|taluk|taluka|जिला|तहसील)$/, "");
  return aliases.get(name) ?? name;
}

export function locationParts(value: string) {
  const parts = value.split(/[,，،]/).map(component);
  if (parts[0] === "udaipur" && parts[1] === "राजस्थान") parts[1] = "rajasthan";
  // UDZ is specifically in Rajasthan. A qualified Udaipur in Tripura is a different place.
  if (/^(?:udz|udaipur city(?: railway station| \(udz\))?|उदयपुर सिटी)$/i.test(value.split(/[,，،]/)[0].trim())) {
    if (!matchesParents(parts.slice(1), ["rajasthan", "india"])) return [];
    if (parts[1] !== "rajasthan") parts.splice(1, 0, "rajasthan");
  }
  if (parts.length > 5 || parts.some(part => (part.match(/\p{L}/gu)?.length ?? 0) < 2 ||
    !/^[\p{L}\p{M}\p{N} .&'()\/-]+$/u.test(part))) return [];
  return parts;
}

// Each supplied qualifier must match a distinct level of the same hierarchy.
export function matchesParents(parts: string[], parents: string[]) {
  let next = 0;
  for (const part of parts) {
    const found = parents.indexOf(part, next);
    if (found < 0) return false;
    next = found + 1;
  }
  return true;
}

let villages: string[][] | undefined;
let loading: Promise<void> | undefined;
const revision = "1f8d596d21a2b206a3cdf2633a364ee12a18c505";

export async function installDirectory(data: ArrayBuffer) {
  const digest = await crypto.subtle.digest("SHA-256", data);
  if (Buffer.from(digest).toString("hex") !== "bcd6bdcff5eb47551de9b38a81ee9e72c706cff879efc5d014779593e9d6e54f") {
    throw new Error("Village directory checksum mismatch");
  }
  villages = JSON.parse(gunzipSync(new Uint8Array(data)).toString());
}

async function downloadDirectory() {
  const response = await fetch("https://raw.githubusercontent.com/vishesh0655/kifaytitrip/" + revision + "/data/villages.json.gz",
    { signal: AbortSignal.timeout(5500) });
  if (!response.ok) throw new Error("Village directory unavailable");
  await installDirectory(await response.arrayBuffer());
}

export function loadDirectory() {
  return loading ??= downloadDirectory().catch(error => {
    loading = undefined;
    throw error;
  });
}

export function villageMatches([name, ...parents]: string[]) {
  if (!villages) return [];
  const matches = new Set<string>();
  const needle = "|" + name + "|";
  for (const [state, district, tehsil, names] of villages) {
    const village = names.includes(needle);
    if (!village && name !== tehsil && name !== district) continue;
    const hierarchy = [tehsil, district, state, "india"];
    if (!matchesParents(parents, hierarchy.slice(village ? 0 : name === tehsil ? 1 : 2))) continue;
    const levels = name === district ? [district, state] : [name, tehsil, district, state];
    matches.add([...new Set(levels), "india"].join(", "));
    if (matches.size === 2) break;
  }
  return [...matches];
}

export function directoryMatch(parts: string[], scope: Scope) {
  if (!parts.length) return false;
  const [name, area, country] = parts;
  if (scope === "country") return parts.length === 1 && countries.has(name);
  if (!area) return states.has(name) || (scope === "place" && places.has(name));
  if (parts.length > 3) return false;
  return byRegion.some(row => {
    if (country ? country !== row.nation || area !== row.region : area !== row.region && area !== row.nation)
      return false;
    return name === row.region || (scope === "place" && row.cities.includes(name));
  });
}

export function localMatch(parts: string[], scope: Scope): string | null | undefined {
  const known = directoryMatch(parts, scope);
  if (known && (parts.length > 1 || scope !== "place" || states.has(parts[0]) ||
    byRegion.some(row => row.nation === "india" && row.cities.includes(parts[0])))) return parts.join(", ");
  if (scope !== "place" || !parts.length) return null;
  if (parts.length === 1 && india.some(([, district]) => district === parts[0])) return parts[0];
  if (["auli", "valley of flowers", "hemkund sahib", "badrinath"].includes(parts[0]) &&
    matchesParents(parts.slice(1), ["chamoli", "uttarakhand", "india"])) {
    return parts[0] + ", chamoli, uttarakhand, india";
  }
  if (!villages) return undefined;
  const matches = villageMatches(parts);
  // Empty string means the visitor needs to specify a district or tehsil.
  if (matches.length > 1) return "";
  if (matches.length === 1) return matches[0];
  return known || indianPlace(parts) ? parts.join(", ") : null;
}

export function knownPlace(value: string, scope: Scope) {
  return !!localMatch(locationParts(value), scope);
}

// Only infer countries from matched directory records, never from a passport.
export function countryFor(location: string) {
  const parts = location.split(", ");
  const last = parts.at(-1)!;
  if (countries.has(last)) return last;
  const nations = new Set<string>();
  for (const { nation, region, cities } of byRegion) {
    if (parts.length > 1 && last !== region) continue;
    if (parts[0] === region || cities.includes(parts[0])) nations.add(nation);
  }
  if (nations.size === 1) return [...nations][0];
  if (nations.has("india") && (parts[0] === "delhi" || parts[0] === "new delhi")) return "india";
  if (!nations.size && indianPlace(parts)) return "india";
  return "";
}

// Suggestions require a click. Never silently expand a partial or ambiguous place.
export function suggestPlaces(value: string, scope: Scope) {
  const parts = locationParts(value.trim().replace(/[,，،]$/, ""));
  if (parts.length > 1 && "uttrakhand".startsWith(parts.at(-1)!) && parts.at(-1)!.length >= 4) parts[parts.length - 1] = "uttarakhand";
  if (!parts.length || parts[0].length < 3) return [];
  const [name, ...parents] = parts;
  const matches = new Set<string>();
  function add(candidate: string, levels: string[]) {
    if (!candidate.startsWith(name) || !parents.every(p => levels.some(l => l.startsWith(p)))) return;
    const label = [candidate, ...levels].filter((part, i, all) => part && part !== all[i - 1]).join(", ");
    if (label.length <= 100) matches.add(label);
  }
  if (scope === "country") {
    for (const nation of countries) add(nation, []);
  } else {
    for (const { nation, region, cities } of byRegion) {
      add(region, [nation]);
      if (scope === "place") {
        for (const city of cities) add(city, [region, nation]);
      }
    }
    if (scope === "place" && villages) {
      for (const [state, district, tehsil, names] of villages) {
        if (!names.includes("|" + name)) continue;
        const levels = [tehsil, district, state, "india"];
        if (!parents.every(p => levels.some(l => l.startsWith(p)))) continue;
        for (const village of names.split("|")) {
          if (village.startsWith(name)) add(village, levels);
        }
        if (matches.size > 100) break;
      }
    }
  }
  return [...matches].sort((a,b) => Number(b.startsWith(name + ",")) - Number(a.startsWith(name + ",")) ||
    Number(b.endsWith(", india")) - Number(a.endsWith(", india")) || a.length - b.length)
    .filter(label => locationParts(label).length > 0).slice(0, 5)
    .map(label => label.replace(/\b[a-z]/g, c => c.toUpperCase()));
}
