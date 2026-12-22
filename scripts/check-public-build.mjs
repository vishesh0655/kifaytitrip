// Inspect only the deployable directory. Never echo a matching value into CI logs.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const serverOnly = /RAZORPAY_(?:LIVE_)?KEY_SECRET|TRIP_(?:LIVE_)?GRANT_SECRET|TELEGRAM_BOT_TOKEN|GEMINI_API_KEY|SUPABASE_SERVICE_ROLE_KEY|CLOUDFLARE_API_TOKEN/;
const credentials = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|sb_secret_[\w-]{20,}|AIza[\w-]{35}|\b\d{8,12}:[\w-]{35}\b|\bgh[pousr]_[A-Za-z0-9]{36}\b/;
const root = "dist/client";
for (const file of readdirSync(root, { recursive: true })) {
  if (/(?:^|[\\/])(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?|\.git|\.temp)$|\.(?:pem|key|p12)$/i.test(file))
    throw new Error("Unexpected private file in public output");
  const path = join(root, file);
  if (!statSync(path).isFile() || !/\.(?:[cm]?js|json|html|css|map|txt|svg)$/i.test(file)) continue;
  const contents = readFileSync(path, "utf8");
  if (serverOnly.test(contents) || credentials.test(contents)) throw new Error("Possible server credential in public output");
}
console.log("Public build credential check passed.");
