// Input: IN.txt extracted from https://download.geonames.org/export/zip/IN.zip
// GeoNames, CC BY 4.0. Keep only locality, district and state names.
import { readFileSync, writeFileSync } from "node:fs";

const districts = new Map();
const states = new Map([
  ["Jammu & Kashmir", "Jammu and Kashmir"],
  ["Andaman & Nicobar Islands", "Andaman and Nicobar"],
  ["Pondicherry", "Puducherry"],
]);
const clean = value => value.trim().toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");

for (const line of readFileSync(process.argv[2], "utf8").split(/\r?\n/)) {
  const [, , office, state, , district] = line.split("\t");
  if (!office || !state || !district || district === "NA") continue;
  const region = state === "Jammu & Kashmir" && ["Leh", "Kargil"].includes(district)
    ? "Ladakh" : states.get(state) ?? state;
  const key = clean(region) + "|" + clean(district);
  const name = clean(office.replace(/\s+[HSB]\.O\.?$/i, "").replace(/\s*\([^()]*\)$/, ""));
  if (!/^[a-z][a-z .'&-]*[a-z]$/.test(name) || name.length < 3) continue;
  if (!districts.has(key)) districts.set(key, new Set());
  districts.get(key).add(name);
}

const data = [...districts.keys()].sort().map(key =>
  JSON.stringify([...key.split("|"), "|" + [...districts.get(key)].sort().join("|") + "|"]));
writeFileSync(new URL("../supabase/functions/gemini-plan/india.json", import.meta.url),
  "[\n" + data.join(",\n") + "\n]\n");
