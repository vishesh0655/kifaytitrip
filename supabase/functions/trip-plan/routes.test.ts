import { countryFor, localMatch, locationParts } from "./places";
import { permitChecklist } from "./permits";
import { expect, it } from "vitest";
import { railJourney, railLink, routeDetails } from "./routes";
import { sleeperRates, udaipurItinerary, useSleeperPlan } from "./udaipur";
import { initialPricing, priceTrip } from "../_shared/trip-pricing";
import { validDraft } from "./review";

it("matches both directions of the Rajasthan train without confusing Tripura or a feeder", () => {
  const place = (s: string) => localMatch(locationParts(s), "place") ?? "";
  for (const name of ["Udaipur", "Udaipur City", "Udaipur, Rajasthan", "UDZ", "Udaipur City (UDZ)", "उदयपुर, राजस्थान"]) {
    const destination = place(name);
    expect(railJourney(place("CDG"), destination, "", "place")).toContain("· 20990");
    expect(railJourney(destination, place("Chandigarh Junction"), "", "place")).toContain("· 20989");
  }
  expect(railJourney("Chandigarh", "Udaipur, Tripura", "", "place")).toBe("");
  expect(railJourney("Chandigarh", "Udaipur", "Delhi", "place")).toBe("");
  expect(railJourney("Chandigarh", "Udaipur", "", "state")).toBe("");
  expect(place("UDZ, Tripura")).toBe("");
});

it("limits the Sunday rail itinerary to compatible requests", () => {
  const train = railJourney("Chandigarh", "Udaipur", "", "place");
  const trip = { days: 5, budget: 10000, travellers: 2, style: "Budget" };
  expect(useSleeperPlan(train, trip)).toBe(true);
  expect(useSleeperPlan(train, { ...trip, days: 4 })).toBe(false);
  for (const change of [{ transport: "bus" }, { notes: "include a boat trip" }, { customFare: 0 }, { stay: "friends" }]) {
    expect(useSleeperPlan(train, { ...trip, preferences: { transport: "train", notes: "", ...change } })).toBe(false);
  }
  expect(useSleeperPlan(railJourney("Manali", "Udaipur", "", "place"), trip)).toBe(false);
});

it.each(["en", "hi", "hinglish"] as const)("delivers five checked days with both overnight legs in %s", language => {
  const itinerary = udaipurItinerary(language);
  const { costs, options } = priceTrip(initialPricing(sleeperRates, 2), 5, 2);
  expect(validDraft({ ...itinerary, routes: { train: "20990" }, costs, options }, 5, true)).toBe(true);
  expect(itinerary.days[0]!.stay).toContain("20990");
  expect(itinerary.days[3]!.stay).toContain("20989");
  expect(itinerary.days[4]!.stops[1]!.time).toBe("09:50");
});

it("only offers indexed rail endpoints in the requested direction", () => {
  expect(railLink("Delhi", "Chandigarh", "", "place")).toContain("New Delhi → Chandigarh");
  expect(railLink("Chandigarh", "Delhi", "", "place")).toContain("Chandigarh → New Delhi");
  for (const destination of ["Manali", "Gopeshwar, Chamoli", "Kedarnath", "Leh", "Bangkok", "Gangtok"]) {
    expect(railLink("Delhi", destination, "", "place")).toBe("");
  }
  expect(railLink("Delhi", "Chandigarh", "Shimla", "place")).toBe("");
  expect(railLink("Delhi", "Chandigarh", "", "state")).toBe("");
});

it("drops unpriced and unexplained modes and ignores invented rail links", () => {
  const routes = { train: "invented", bus: "", flight: "unavailable", car: "taxi", route: "ferry and walk" };
  expect(routeDetails("", routes, { bus: 100, flight: 200, car: 0 })).toEqual({ route: "ferry and walk" });
});

it("checks route-specific permissions without granting clearance", () => {
  expect(permitChecklist("Delhi Manali", "en")).toContain("Rohtang");
  expect(permitChecklist("Leh Nubra", "en")).toContain("nationality");
  expect(permitChecklist("Gangtok", "hinglish")).toContain("PAP");
  expect(permitChecklist("Bangkok", "en")).toContain("transit visas");
  expect(permitChecklist("Delhi", "en")).not.toContain("Rohtang");
});

it("separates overseas routes from domestic rail and road choices", () => {
  expect(countryFor("delhi")).toBe("india");
  expect(countryFor("bangkok")).toBe("thailand");
  expect(countryFor("giratoli, adibadri, chamoli, uttarakhand, india")).toBe("india");
  expect(routeDetails("", { bus: "through bus", flight: "DEL to BKK" }, { bus: 200, flight: 24000 }, true)).toEqual({ flight: "DEL to BKK" });
});

it("links Goa and Manali by rail to Chandigarh and a separate bus, both ways", () => {
  expect([countryFor("goa"), countryFor("manali")]).toContain("india");
  expect(railJourney("goa", "manali", "", "place")).toBe("🚆 Madgaon → Chandigarh · 12449/12450 · 🚌 Chandigarh → Manali");
  expect(railJourney("manali", "goa", "chandigarh", "place")).toContain("🚌 Manali → Chandigarh · 🚆 Chandigarh → Madgaon");
  expect(railJourney("goa", "manali", "jaipur", "place")).toBe("");
  expect(railJourney("delhi", "manali", "", "place")).toBe("");
  expect(railJourney("delhi", "chandigarh", "", "place")).not.toContain("🚌");
});
