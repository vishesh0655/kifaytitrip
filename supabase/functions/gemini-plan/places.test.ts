import { readFileSync } from "node:fs";
import { beforeAll, expect, it } from "vitest";
import { matchFeature } from "./map";
import { installDirectory, suggestPlaces, knownPlace, localMatch, locationParts } from "./places";

beforeAll(async () => {
  await installDirectory(new Uint8Array(readFileSync("data/villages.json.gz")).buffer);
});

it("accepts Gopeshwar to Ladakh with or without district and state qualifiers", () => {
  for (const place of ["Gopeshwar", "Gopeshwar, Chamoli", "Gopeshwar, Uttarakhand",
    "Gopeshwar, Chamoli, India", " gOPeshwar,  Chamoli, Uttarakhand, India ",
    "गोपेश्वर, चमोली", "Ladakh", "Chamoli", "Mana, Chamoli", "Leh, Ladakh"]) {
    expect(knownPlace(place, "place"), place).toBe(true);
  }
});

it("rejects mismatched districts, extra qualifiers and fabricated names", () => {
  for (const place of ["Gopeshwar, Kullu", "Gopeshwar, Chamoli, Kerala",
    "Gopeshwar, Chamoli, Uttarakhand, Nepal", "Fakecityasdfgh, Chamoli", "Gopeshwar,",
    "Gopeshwar|Mana", "Gopeshwar, Uttarakhand, India, India"]) {
    expect(knownPlace(place, "place"), place).toBe(false);
  }
  expect(knownPlace("Gopeshwar", "state")).toBe(false);
});

it("rejects initials, invented names and mismatched regions", () => {
  for (const name of ["d", "v", "Fakecityasdfgh", "Varanasi, Kerala, India"]) {
    expect(knownPlace(name, "place"), name).toBe(false);
  }
});

it("recognizes names, local aliases and matching regions", () => {
  for (const name of ["Delhi", "दिल्ली", "Banaras", "Varanasi, Uttar Pradesh, India"]) {
    expect(knownPlace(name, "place"), name).toBe(true);
  }
});

it("respects the selected destination type", () => {
  expect(knownPlace("India", "country")).toBe(true);
  expect(knownPlace("Kerala", "state")).toBe(true);
  expect(knownPlace("Varanasi", "country")).toBe(false);
});

it("resolves villages with optional hierarchy labels on one record", () => {
  const full = "giratoli, adibadri, chamoli, uttarakhand, india";
  for (const name of ["Giratoli", "Giratoli, Chamoli", "Village Giratoli, Tehsil Adibadri, Chamoli District, Uttarakhand, India"]) {
    expect(localMatch(locationParts(name), "place")).toBe(full);
  }
  expect(knownPlace("Jaban, Ani, Kullu, Himachal Pradesh, India", "place")).toBe(true);
  expect(knownPlace("Giratoli, Kullu, Uttarakhand", "place")).toBe(false);
  expect(knownPlace("Giratoli, Chamoli, Himachal Pradesh", "place")).toBe(false);
  expect(knownPlace("Jaban", "place")).toBe(false);
});

it("checks exact map names and supplied parents, excluding unrelated businesses", () => {
  const props = { name: "Gopeshwar", county: "Chamoli Tehsil", state: "Uttarakhand", country: "India", osm_key: "place" };
  expect(matchFeature(["gopeshwar", "chamoli"], props)).toBe("gopeshwar, chamoli, uttarakhand, india");
  expect(matchFeature(["gopeshwar", "kullu"], props)).toBeNull();
  expect(matchFeature(["gopeshwa"], props)).toBeNull();
  expect(matchFeature(["gopeshwar"], { ...props, osm_key: "shop" })).toBeNull();
});

it("accepts Rudrapur spelling variants and suggests completions for prefixes", () => {
  expect(knownPlace("rudrapur,uttrakhand", "place")).toBe(true);
  expect(knownPlace("Rudrapur, Udham Singh Nagar, Uttarakhand", "place")).toBe(true);
  const choices = suggestPlaces("rudrap,uttar", "place");
  expect(choices).toContain("Rudrapur, Uttarakhand, India");
  for (const choice of choices) expect(knownPlace(choice, "place"), choice).toBe(true);
  expect(suggestPlaces("d", "place")).toEqual([]);
});
