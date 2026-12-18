# Kifayati Trip

Indian locality and district matching uses the [GeoNames India postal directory](https://download.geonames.org/export/zip/IN.zip) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Extract IN.txt and run `node scripts/build-india-places.mjs path/to/IN.txt` to regenerate the normalized district groups. The generator removes postal suffixes and maps Leh and Kargil to Ladakh.

Place lookup uses the [GeoNames Gazetteer](https://www.geonames.org/) via [cities.json 1.1.67](https://www.npmjs.com/package/cities.json/v/1.1.67), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). City names are grouped by region with coordinates removed and selected aliases added.

## Deliver visitor notes to Telegram

1. Create a bot using `/newbot` in [@BotFather](https://t.me/BotFather). Open the new bot in your own Telegram account and send it a message.
2. Find the destination chat ID. For a newly created bot, run the following locally in PowerShell. The command prompts privately for the token and prints private chat IDs only. Identify yours before enabling delivery.

   ```powershell
   $botCredential = Get-Credential -UserName bot -Message 'Enter the Telegram bot token in the password field'
   $token = $botCredential.GetNetworkCredential().Password
   try {
     $updates = Invoke-RestMethod -Method Post -Uri ("https://api.telegram.org/bot" + $token + "/getUpdates")
     $updates.result.message.chat | Where-Object type -eq private | Select-Object -Unique id
   } catch { Write-Host 'Could not read bot updates.' }
   Remove-Variable token,botCredential
   ```

3. In a Supabase project you administer, add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` under **Edge Functions → Secrets**. Keep the bot token there. Browser variables and the repository's tracked `.env` are public.
4. From this directory, deploy with `supabase functions deploy telegram-note --project-ref YOUR_PROJECT_REF` using a logged-in Supabase CLI. The function accepts anonymous submissions and sends them only to the configured chat.
5. Under **GitHub → Settings → Secrets and variables → Actions → Variables**, set `VITE_TELEGRAM_NOTE_URL` to the deployed public function URL, typically `https://YOUR_PROJECT_REF.supabase.co/functions/v1/telegram-note`. Run **Publish Kifayati Trip** in GitHub Actions to rebuild the site.
6. Submit a note from the published page and verify receipt in your Telegram chat. Telegram-mode submissions go directly to the configured chat. The legacy server-hosted inbox continues to operate on deployments without the URL.

Plan travel itineraries and estimate trip expenses.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

Google sign-in requires the Google provider in Supabase Auth and the app?s /auth/callback URL in the redirect allowlist. The planner calls the gemini-plan Supabase Edge Function. Set GEMINI_API_KEY in Edge Functions secrets, then deploy with supabase functions deploy gemini-plan --project-ref YOUR_PROJECT_REF. The public endpoint is configured in src/lib/gemini.ts.

### Village directory

The planner uses village, subdistrict, district and state names from the [Local Government Directory](https://data.gov.in/catalog/local-government-directory-lgd) via the [LGD Parquet export](https://github.com/vanga/india-local-government-directory) (676,743 records, source SHA-256 3e67b5528351a49b50a4c7e2d9e54005b4be4d679c60e2d5d4156dc20bc51e1b).
With Python and duckdb installed, run `python scripts/build-villages.py path/to/lgd_villages.parquet`. Commit data/villages.json.gz before updating the pinned revision and SHA-256 in places.ts.

With PHOTON_URL configured, the server checks directory misses for exact names via [Photon](https://github.com/komoot/photon), using [OpenStreetMap contributors' data](https://www.openstreetmap.org/copyright) under ODbL. Use a dedicated Photon API endpoint. This optional fallback is off by default.

### Rail coverage

The through-train check uses paired endpoints from [Indian Railways Trains at a Glance 2026](https://rb.indianrailways.gov.in/uploads/directorate/coaching/TAG_2026/Train_Name_Index.pdf). Run `python scripts/build-rail.py Train_Name_Index.pdf` with pypdf installed. This conservative subset skips ambiguous wrapped rows and intermediate stations. Recheck column offsets when updating editions. It does not confirm current departures or seats.

### Overland travel

Bus only allows changes of bus. Train + bus combines indexed rail endpoints and curated bus gateways in either direction. For example, the [Goa Sampark Kranti timetable](https://rb.indianrailways.gov.in/uploads/directorate/coaching/TAG_2026/Sampark_Kranti_Exp.pdf) links Madgaon and Chandigarh, and [Himachal Tourism](https://himachaltourism.gov.in/destination/manali/) lists buses from Chandigarh to Manali. Check train operating days and separately booked bus connections for both directions. A route suggestion is not live inventory.

## Razorpay Standard Checkout

Use Node 22.13+ and run `npm ci`. Copy `.env.example` to `.env` for a new workspace. Keep the Razorpay secret and a separate random 32-byte hex `TRIP_GRANT_SECRET` server-side. Only the public key ID belongs in `VITE_RAZORPAY_KEY_ID`.

- Run `npm run dev` and open /planner. With `VITE_USE_HOSTED_CHECKOUT=false`, TanStack handles POST /api/create-order and /api/verify-payment. Set it to true to use the deployed payment function in development.
- Both static builds use the Supabase razorpay function. Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and TRIP_GRANT_SECRET in Supabase secrets. Deploy razorpay and gemini-plan together. Set the GitHub Actions variable VITE_RAZORPAY_KEY_ID to the corresponding public ID and rebuild both sites.
- Create an order with plan (starter or vip), trip (the tripKey hash), and optionally upgrade and starterSignature. The server sets the INR amount in paise. Verification takes the same purchase and Razorpay's three callback fields. Only a matching captured payment issues a trip grant.
- Use test keys and [Razorpay test payment methods](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) to check success, failure and cancellation. Test payments grant access on public test deployments. Before live use, replace the test keys, rotate TRIP_GRANT_SECRET to invalidate test grants, enable automatic capture and rebuild. No database migration is needed.
