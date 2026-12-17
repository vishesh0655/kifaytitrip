import { expect, it } from "vitest";
import { knownPlace } from "./places";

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
