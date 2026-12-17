import { describe, expect, it } from "vitest";
import { buildMockPlan, whatsappSummary } from "./mock-plan";

const input = { scope: "place" as const, destination: "Goa", origin: "Pune", stopover: "", days: 3, travellers: 2, budget: 30000, style: "Budget" as const };

describe("mock plan", () => {
  it("shares the complete schedule, food stops and adjusted total", () => {
    const plan = { ...buildMockPlan(input), food: ["Local café"], total: 12500 };
    const text = whatsappSummary(input, plan);
    for (const day of plan.dayList) {
      for (const activity of [day.morning, day.afternoon, day.evening]) expect(text).toContain(activity);
    }
    expect(text).toContain("Local café");
    expect(text).toContain("12,500");
  });
  it("adds a 12% contingency buffer on top of the base costs", () => {
    const p = buildMockPlan(input);
    expect(p.base).toBe(9000);
    expect(p.buffer).toBe(1080);
    expect(p.total).toBe(10080);
  });
  it("makes one card per day", () => {
    expect(buildMockPlan(input).dayList).toHaveLength(3);
  });
  it("includes the stopover in the route when given", () => {
    expect(buildMockPlan({ ...input, stopover: "Kolhapur" }).route).toEqual(["Pune", "Kolhapur", "Goa"]);
  });
});
