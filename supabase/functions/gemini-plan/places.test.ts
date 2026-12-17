import { expect, it } from "vitest";
import { knownPlace } from "./places";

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
