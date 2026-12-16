import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  scope: z.enum(["place", "state", "country"]),
  region: z.string().min(1).max(100),
  origin: z.string().max(100).optional().default(""),
  stopover: z.string().max(100).optional().default(""),
  days: z.number().int().min(1).max(30),
  travelers: z.number().int().min(1).max(20),
  budget: z.number().min(0).max(100000000),
  style: z.string().max(40),
});

export type Plan = {
  summary: string;
  bestDestinations: { name: string; why: string; bestTime: string }[];
  itinerary: { day: number; title: string; activities: string[]; stay: string }[];
  expenses: { category: string; amount: number; note: string }[];
  total: number;
  tips: string[];
};

export const generatePlan = createServerFn({ method: "POST" })
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data }): Promise<{ plan: Plan | null; error: string | null }> => {
    const { AI_API_KEY: key, AI_CHAT_COMPLETIONS_URL: endpoint, AI_MODEL: model } = process.env;
    if (!key || !endpoint || !model) return { plan: null, error: "Planner is not configured." };
    const prompt = `Plan a trip. The traveller selected a ${data.scope}: "${data.region}". Starting from: ${data.origin || "not specified"}. ${data.stopover ? `The traveller wants to include a stopover at "${data.stopover}" — work it into the route and itinerary (e.g. a midway stop or an extra day/night stay).` : ""} ${data.days} days, ${data.travelers} traveller(s), total budget ₹${data.budget} INR, style: ${data.style}.
If a state or country was chosen, pick the best destinations within it for this budget and style. If a single place, pick the best spots within/near it. Give a realistic day-by-day itinerary and an expense breakdown in INR for the whole group (transport, stay, food, activities, local travel, misc). Keep total near budget.`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "You are Kifayati Trip, an expert Indian & world travel planner. Be specific and realistic." },
          { role: "user", content: prompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "trip_plan",
            parameters: {
              type: "object",
              properties: {
                summary: { type: "string" },
                bestDestinations: { type: "array", items: { type: "object", properties: { name: { type: "string" }, why: { type: "string" }, bestTime: { type: "string" } }, required: ["name", "why", "bestTime"] } },
                itinerary: { type: "array", items: { type: "object", properties: { day: { type: "number" }, title: { type: "string" }, activities: { type: "array", items: { type: "string" } }, stay: { type: "string" } }, required: ["day", "title", "activities", "stay"] } },
                expenses: { type: "array", items: { type: "object", properties: { category: { type: "string" }, amount: { type: "number" }, note: { type: "string" } }, required: ["category", "amount", "note"] } },
                total: { type: "number" },
                tips: { type: "array", items: { type: "string" } },
              },
              required: ["summary", "bestDestinations", "itinerary", "expenses", "total", "tips"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "trip_plan" } },
      }),
    });
    if (res.status === 429) return { plan: null, error: "Too many requests — please try again in a moment." };
    if (res.status === 402) return { plan: null, error: "AI credits exhausted. Please add credits to continue." };
    if (!res.ok) {
      console.error("AI error", res.status, await res.text());
      return { plan: null, error: "Couldn't create your plan. Please try again." };
    }
    const json = await res.json();
    const args = json?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    try {
      return { plan: JSON.parse(args) as Plan, error: null };
    } catch {
      return { plan: null, error: "Couldn't read the plan. Please try again." };
    }
  });
