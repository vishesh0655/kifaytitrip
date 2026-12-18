import { countryFor } from "./places";
import { permitChecklist } from "./permits";
import { expect, it } from "vitest";
import { railJourney, railLink, routeDetails } from "./routes";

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
