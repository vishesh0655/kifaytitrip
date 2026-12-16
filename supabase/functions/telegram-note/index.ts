import { handleNote } from "./handler.ts";

Deno.serve((request) => handleNote(request, {
  token: Deno.env.get("TELEGRAM_BOT_TOKEN"),
  chat: Deno.env.get("TELEGRAM_CHAT_ID"),
}));
