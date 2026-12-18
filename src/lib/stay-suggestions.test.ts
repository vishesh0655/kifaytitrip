import { expect, it } from "vitest";
import { stayGroups } from "./stay-suggestions";

it("keeps stopover and destination listings separate with callable numbers and rates", () => {
  const groups = stayGroups("Shimla", "Narkanda, Shimla, Himachal Pradesh");
  expect(groups).toHaveLength(2);
  for (const { stays } of groups) {
    expect(stays.map(item => item.type)).toEqual(["homestay", "hotel"]);
    for (const item of stays) {
      expect(item.phone.replaceAll(" ", "")).toMatch(/^\+91\d{10}$/);
      expect(item.rate).toBeGreaterThan(0);
    }
  }
  expect(stayGroups("Simla", "शिमला")).toHaveLength(1);
  expect(stayGroups("", "Shimla, Punjab")[0]?.stays).toEqual([]);
  expect(stayGroups("", "Kufri, Shimla")[0]?.stays).toEqual([]);
});
