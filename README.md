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

3. In a Supabase project you administer, add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` under **Edge Functions → Secrets**. Keep the bot token there. Browser variables are public. Leave local environment files out of version control.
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

Google sign-in requires the Google provider in Supabase Auth and the app?s /auth/callback URL in the redirect allowlist. The planner calls the trip-plan Supabase Edge Function. Set GEMINI_API_KEY in Edge Functions secrets, then deploy with supabase functions deploy trip-plan --project-ref YOUR_PROJECT_REF. The public endpoint is configured in src/lib/trip-planner.ts.

### Village directory

The planner uses village, subdistrict, district and state names from the [Local Government Directory](https://data.gov.in/catalog/local-government-directory-lgd) via the [LGD Parquet export](https://github.com/vanga/india-local-government-directory) (676,743 records, source SHA-256 3e67b5528351a49b50a4c7e2d9e54005b4be4d679c60e2d5d4156dc20bc51e1b).
With Python and duckdb installed, run `python scripts/build-villages.py path/to/lgd_villages.parquet`. Commit data/villages.json.gz before updating the pinned revision and SHA-256 in places.ts.

With PHOTON_URL configured, the server checks directory misses for exact names via [Photon](https://github.com/komoot/photon), using [OpenStreetMap contributors' data](https://www.openstreetmap.org/copyright) under ODbL. Use a dedicated Photon API endpoint. This optional fallback is off by default.

### Rail coverage

The through-train check uses paired endpoints from [Indian Railways Trains at a Glance 2026](https://rb.indianrailways.gov.in/uploads/directorate/coaching/TAG_2026/Train_Name_Index.pdf). Run `python scripts/build-rail.py Train_Name_Index.pdf` with pypdf installed. This conservative subset skips ambiguous wrapped rows and intermediate stations. Recheck column offsets when updating editions. It does not confirm current departures or seats.

The five-day budget rail example uses [20990 from Chandigarh](https://erail.in/trains-between-stations/CDG/UDZ) on Sunday and [20989 from Udaipur City](https://erail.in/trains-between-stations/udaipur-city-UDZ/chandigarh-CDG) on Wednesday. This leaves two nights in Udaipur. The December 2026 planning estimates use ₹550 each way in sleeper class ([outbound](https://www.confirmtkt.com/trains/chandigarh-to-udaipur-train-tickets), [return](https://www.confirmtkt.com/trains/udaipur-to-chandigarh-train-tickets)), ₹1,100 per double room per night based on [budget lodging](https://www.makemytrip.com/hotels/nandini_paying_guest_house-details-udaipur.html), and editable allowances for meals, local transport and visits. Review the train schedule and [Rajasthan Tourism](https://tourism.rajasthan.gov.in/udaipur.html) before changing this itinerary. Check live prices and availability separately.

### Overland travel

Bus only allows changes of bus. Train + bus combines indexed rail endpoints and curated bus gateways in either direction. For example, the [Goa Sampark Kranti timetable](https://rb.indianrailways.gov.in/uploads/directorate/coaching/TAG_2026/Sampark_Kranti_Exp.pdf) links Madgaon and Chandigarh, and [Himachal Tourism](https://himachaltourism.gov.in/destination/manali/) lists buses from Chandigarh to Manali. Check train operating days and separately booked bus connections for both directions. A route suggestion is not live inventory.

## Razorpay Standard Checkout

For local tests use Node 22.13+, run `npm ci`, copy `.env.example` to `.env` and supply test credentials. Keep `VITE_USE_HOSTED_CHECKOUT=false` for local TanStack API routes. Only the public test ID may go in `VITE_RAZORPAY_KEY_ID`. Run `npm run dev` and open /planner.

Both static sites get the public key ID at runtime from the Supabase `razorpay/checkout-config` function. Their builds need no payment credentials. The server sets the price in paise and signs the order, trip, tier, upgrade and origin. Verification checks this proof, the Razorpay signature, the paid order and the captured, unrefunded payment before issuing access. If confirmation is delayed, use **Check payment again** in the same dialog.

Before creating a new order, the planner prepares and checks the entire itinerary. The browser saves the encrypted result and a signed order reference before opening live checkout. After verification, `trip-plan/deliver` checks the grant for the exact trip and opens that copy. A failed preparation stops checkout. The sharing upgrade uses the existing itinerary.

For a missing paid itinerary, reopen the planner in the original browser and select the trip under **Check a previous purchase**. The browser keeps separate lists for five recent searches and five purchases. The `restore-order` endpoint checks the signed reference and Razorpay payment again. Older purchases without a prepared copy can generate a plan using the verified grant. If delivery fails, retry loading the itinerary without placing a second order. Clearing site data or changing devices prevents automatic recovery.

### Hosted checkout

1. Set test `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and a random 32-byte hex `TRIP_GRANT_SECRET` in [Supabase Edge Function Secrets](https://supabase.com/docs/guides/functions/secrets). The default mode is `test`. Deploy `razorpay`, `trip-plan` and the older `gemini-plan` alias together.
2. Test both plans, upgrades, cancellations and failures using [Razorpay test methods](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/). Simulated payments grant test access.
3. Confirm live account activation, approved websites and automatic capture on Razorpay. Enter `RAZORPAY_LIVE_KEY_ID` and `RAZORPAY_LIVE_KEY_SECRET` directly in Supabase. Use a new independent random 32-byte hex `TRIP_LIVE_GRANT_SECRET`. Never put these secrets in Vite, source control, logs or chat.
4. Set `RAZORPAY_LIVE_ORIGINS` to the comma-separated HTTPS origins of approved sites, without paths or trailing slashes. Only the two production origins in `trustedOrigin` are supported. Browser origin checks do not replace server payment verification or Razorpay's IP restrictions.
5. Set `RAZORPAY_MODE=live` last. This enables real payments and invalidates test access. Confirm the live public ID and prices on approved sites. Set `RAZORPAY_MODE=disabled` to pause checkout. Use `test` only when simulated unlocks are intentional.
