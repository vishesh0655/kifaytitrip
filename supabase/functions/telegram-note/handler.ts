import { minuteLimit, readJson, trustedOrigin } from "../_shared/request-guards.ts";

const allowNote = minuteLimit(4, 60);

export async function handleNote(
  request: Request,
  config: { token?: string; chat?: string },
  send: typeof fetch = fetch,
) {
  const origin = request.headers.get("origin") ?? "";
  if (!trustedOrigin(origin)) return new Response(null, { status: 403 });
  const headers = {
    "Access-Control-Allow-Origin": origin,
    Vary: "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Cache-Control": "no-store",
  };
  const reply = (status: number, message: string) =>
    Response.json({ saved: status === 200, message }, { status, headers });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return reply(405, "Use the note form to send a message.");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
    return reply(415, "The note must be submitted as JSON.");
  const parsed = await readJson(request, 32768);
  if (!parsed.ok) return reply(parsed.status, "Invalid message.");
  const input = parsed.data as { message?: unknown; website?: unknown } | null;
  const note = typeof input?.message === "string" ? input.message.trim() : "";
  if (!note || note.length > 5000 || (input?.website !== undefined && input.website !== ""))
    return reply(400, "Enter a message of up to 5,000 characters.");
  if (!allowNote(request)) return reply(429, "Too many notes. Please try again later.");
  if (!config.token || !config.chat) return reply(503, "Note delivery is currently unavailable.");

  // A single Telegram message is limited to 4096 characters. A text attachment
  // preserves a longer note in one delivery, including emoji and line breaks.
  const long = note.length > 4096;
  const form = new FormData();
  form.set("chat_id", config.chat);
  if (long) {
    form.set("caption", "Kifayati Trip visitor note");
    form.set("document", new Blob([note], { type: "text/plain;charset=utf-8" }), "visitor-note.txt");
  } else {
    form.set("text", note);
    form.set("link_preview_options", JSON.stringify({ is_disabled: true }));
  }
  try {
    const response = await send(
      `https://api.telegram.org/bot${config.token}/${long ? "sendDocument" : "sendMessage"}`,
      { method: "POST", redirect: "error", body: form, signal: AbortSignal.timeout(12000) },
    );
    if (response.status === 429) return reply(429, "Too many notes. Please try again later.");
    if (response.ok && (await response.json()).ok === true)
      return reply(200, "Your note was sent. Thank you!");
  } catch {
    // Fetch errors can include the token-bearing request URL.
  }
  return reply(502, "Delivery could not be confirmed. Please try again later.");
}
