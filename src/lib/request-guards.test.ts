import { expect, it, vi } from "vitest";
import { minuteLimit, readJson, trustedOrigin } from "../../supabase/functions/_shared/request-guards";
import { handleNote } from "../../supabase/functions/telegram-note/handler";

const origin = "https://kifaytitrip.pages.dev";
const request = (body: string, site = origin) => new Request("https://example.test/notes", {
  method: "POST", headers: { origin: site, "content-type": "application/json" }, body,
});

it("limits actual request bytes and handles invalid JSON", async () => {
  expect(await readJson(request('"₹"'), 4)).toEqual({ ok: false, status: 413 });
  expect(await readJson(request('invalid'), 10)).toEqual({ ok: false, status: 400 });
  expect(await readJson(request('"₹"'), 5)).toEqual({ ok: true, data: "₹" });
});

it("throttles repeated requests and expires the limit", () => {
  vi.useFakeTimers();
  try {
    const allow = minuteLimit(1, 2);
    expect(allow(request("{}"))).toBe(true);
    expect(allow(request("{}"))).toBe(false);
    vi.advanceTimersByTime(60000);
    expect(allow(request("{}"))).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});

it("prevents cross-site and oversized note delivery and offers no read endpoint", async () => {
  const send = vi.fn(async () => Response.json({ ok: true }));
  const config = { token: "fixture-token", chat: "fixture-chat" };
  const body = JSON.stringify({ message: "Hello" });
  expect(trustedOrigin(origin + ".example.org")).toBe(false);
  expect((await handleNote(request(body, "https://example.org"), config, send)).status).toBe(403);
  expect((await handleNote(new Request("https://example.test", { headers: { origin } }), config, send)).status).toBe(405);
  expect((await handleNote(request("a".repeat(33000)), config, send)).status).toBe(413);
  expect((await handleNote(request('{"message":"x","website":"spam"}'), config, send)).status).toBe(400);
  expect(send).not.toHaveBeenCalled();
  const response = await handleNote(request(body), config, send);
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe(origin);
  expect(response.status).toBe(200);
  expect(await response.text()).not.toMatch(/fixture|Hello/);
  expect(send).toHaveBeenCalledTimes(1);
});
