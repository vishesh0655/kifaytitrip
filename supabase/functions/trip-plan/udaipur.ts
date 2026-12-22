import type { Rates } from "../_shared/trip-pricing.ts";
import type { ScheduledDay } from "../_shared/schedule.ts";

// Reviewed December 2026. Sources and the scope of the estimate are in README.md.
// The two services are not daily. Only the Sunday start gives this five-day round trip.
type Language = "en" | "hi" | "hinglish";
type Request = {
  days: number; style: string; travellers: number; budget: number;
  preferences?: { transport?: string; stay?: string; customFare?: number; notes: string };
};

export function udaipurRailWindow(train: string, days: number) {
  return train.endsWith("· 20990") && !train.includes("🚌") && days === 5;
}

export function useSleeperPlan(train: string, trip: Request) {
  const p = trip.preferences;
  if (!udaipurRailWindow(train, trip.days) || (p?.transport && p.transport !== "train") ||
      p?.customFare !== undefined || (p?.stay && p.stay !== "hotel")) return false;
  // Send custom requests to the regular planner so that they are actually considered.
  if (p?.notes.trim() && !/^(?:cheap|budget|low cost|sasta) hotels?[.!]?$/i.test(p.notes.trim())) return false;
  return trip.style === "Budget" || trip.style === "Very Tight Budget" ||
    (trip.style === "Comfort" && (trip.budget <= 5000 * trip.travellers || !!p?.notes.trim()));
}

// Per traveller, except for the private double room. Transit includes both station transfers.
export const sleeperRates: Rates = {
  transport: 2 * 550 + 400, localTransit: 400, trainNights: 2, hotel: 1100,
  breakfast: 60, lunch: 100, dinner: 100, snacks: 40, activities: 200, permits: 0,
  bus: 0, flight: 0, homestay: 0, resort: 0, hostel: 0, tent: 0,
  outboundKm: 0, returnKm: 0, localKm: 0, fuelPrice: 0, carTolls: 0,
  bikeTolls: 0, carParking: 0, bikeParking: 0, transfers: 0,
};

export function udaipurItinerary(language: Language) {
  const t = (en: string, hinglish: string, hi: string) => ({ en, hinglish, hi })[language];
  const stop = (time: string, place: string, activity: string) => ({ time, place, activity });
  const cdg = "Chandigarh Junction (CDG)";
  const udz = "Udaipur City Railway Station (UDZ)";
  const room = t("Budget room near Jagdish Chowk, Udaipur", "Jagdish Chowk ke paas budget room", "जगदीश चौक के पास बजट कमरा");
  const access = t(
    "Sun 11:20 · Chandigarh → Udaipur City on 20990, arriving Mon 05:25. Return Wed 16:05 on 20989, arriving Thu 09:50. Two nights on the train and two in a budget hotel.",
    "Raviwaar 11:20 · Chandigarh se 20990, Udaipur City Somvaar 05:25. Waapsi Budhvaar 16:05 par 20989, Chandigarh Guruvaar 09:50. Do raatein train mein aur do budget hotel mein.",
    "रविवार 11:20 · चंडीगढ़ से 20990, उदयपुर सिटी सोमवार 05:25। वापसी बुधवार 16:05 पर 20989, चंडीगढ़ गुरुवार 09:50। दो रातें ट्रेन में और दो बजट होटल में।");
  const seasonal = t("Check both trains and the final room rate for your dates. Early check-in, boat rides and palace museum tickets are extra.",
    "Dono trains aur room ka final rate check karein. Early check-in, boat ride aur palace museum ka kharcha alag hai.",
    "दोनों ट्रेनें और कमरे का अंतिम किराया जाँचें। जल्दी चेक-इन, नाव और महल संग्रहालय का खर्च अलग है।");
  const days = [
    { day: 1, title: t("Sunday · Board 20990", "Raviwaar · Train 20990", "रविवार · ट्रेन 20990"),
      stops: [
        stop("10:20", cdg, t("Arrive an hour early. Check your coach and platform.", "Ek ghanta pehle pahunchkar coach aur platform dekhein.", "एक घंटा पहले पहुँचकर कोच और प्लेटफ़ॉर्म जाँचें।")),
        stop("11:20", cdg, t("Board the direct train to Udaipur City for the overnight ride.", "Udaipur City ki direct train se raat bhar ka safar karein.", "उदयपुर सिटी की सीधी ट्रेन से रात भर सफ़र करें।")),
        stop("13:10", "Kurukshetra Junction", t("Have a packed lunch on board. Stay on the same train.", "Train mein hi packed lunch karein. Utarna nahi hai.", "ट्रेन में ही साथ लाया खाना खाएँ। उतरना नहीं है।")),
        stop("21:10", "Jaipur Junction", t("Stay aboard through Jaipur and get ready for the early arrival.", "Jaipur mein train mein hi rahein. Subah jaldi utarna hai.", "जयपुर में ट्रेन में ही रहें और सुबह जल्दी उतरने की तैयारी करें।")),
      ],
      meal: t("Pack parathas and water in Chandigarh.", "Chandigarh se parathe aur paani lein.", "चंडीगढ़ से पराठे और पानी साथ लें।"),
      stay: t("Sleeper berth on train 20990", "20990 ki sleeper berth", "20990 की स्लीपर बर्थ"),
      tip: t("Confirm both tickets before booking the hotel.", "Hotel se pehle dono tickets confirm karein.", "होटल से पहले दोनों टिकट पक्के करें।") },
    { day: 2, title: t("Monday · Old City and Lake Pichola", "Somvaar · Old City aur Pichola", "सोमवार · पुराना शहर और पिछोला"),
      stops: [
        stop("05:25", udz, t("Wait for daylight. Take an auto to your hotel and leave bags by prior arrangement.", "Subah roshni hone par auto lein. Bags rakhne ki baat hotel se pehle karein.", "उजाला होने पर ऑटो लें। होटल से पहले ही सामान रखने की बात कर लें।")),
        stop("09:00", "Jagdish Temple, Udaipur", t("Walk up from Jagdish Chowk. Allow an hour for the temple and lanes.", "Jagdish Chowk se paidal mandir jaayein. Ek ghanta rakhein.", "जगदीश चौक से पैदल मंदिर जाएँ। एक घंटा रखें।")),
        stop("13:00", "Jagdish Chowk, Udaipur", t("Have lunch, check in at the agreed time and rest after the train.", "Lunch ke baad tay samay par check-in karke aaram karein.", "दोपहर के खाने के बाद तय समय पर चेक-इन करके आराम करें।")),
        stop("17:00", "Gangaur Ghat, Udaipur", t("Walk to the public lakeside steps for views of Lake Pichola.", "Pichola ka nazara dekhne ke liye ghat tak paidal jaayein.", "पिछोला के नज़ारे के लिए घाट तक पैदल जाएँ।")),
      ], meal: t("Try kachori near Jagdish Chowk.", "Jagdish Chowk ke paas kachori lein.", "जगदीश चौक के पास कचौरी लें।"), stay: room,
      tip: t("Confirm luggage storage to avoid paying for an extra night.", "Extra raat ka charge bachane ke liye luggage storage poochhein.", "अतिरिक्त रात का किराया बचाने के लिए सामान रखने की सुविधा जाँचें।") },
    { day: 3, title: t("Tuesday · Gardens and Fateh Sagar", "Mangalvaar · Bagh aur Fateh Sagar", "मंगलवार · बाग और फ़तेह सागर"),
      stops: [
        stop("09:00", "Saheliyon Ki Bari, Udaipur", t("Take a shared auto if available. Check admission and spend an hour in the gardens.", "Shared auto mile to lein. Entry rate dekhkar ek ghanta bagh mein bitaayein.", "साझा ऑटो मिले तो लें। प्रवेश शुल्क जाँचकर एक घंटा बाग में बिताएँ।")),
        stop("12:30", "Panchwati, Udaipur", t("Break for lunch in Panchwati and rest before the lake walk.", "Panchwati mein lunch aur thoda aaram karein.", "पंचवटी में दोपहर का खाना खाएँ और थोड़ा आराम करें।")),
        stop("17:00", "Fateh Sagar Pal, Udaipur", t("Take an auto to the promenade. Walk the lakefront and return to the old city.", "Auto se pal tak jaayein. Jheel ke paas walk karke Old City lautein.", "ऑटो से पाल तक जाएँ। झील के किनारे टहलकर पुराने शहर लौटें।")),
      ], meal: t("Look for a simple dal and roti thali in Panchwati.", "Panchwati mein dal roti ki thali lein.", "पंचवटी में दाल रोटी की थाली लें।"), stay: room,
      tip: t("Agree on the auto fare before boarding.", "Baithne se pehle auto ka kiraya tay karein.", "बैठने से पहले ऑटो का किराया तय करें।") },
    { day: 4, title: t("Wednesday · Old city lanes and 20989", "Budhvaar · Old City aur 20989", "बुधवार · पुरानी गलियाँ और 20989"),
      stops: [
        stop("08:30", "Ambrai Ghat, Udaipur", t("Walk across the footbridge for a morning lake view. Return for checkout.", "Footbridge se ghat par jaayein aur checkout ke liye lautein.", "पैदल पुल से घाट जाएँ और चेकआउट के लिए लौटें।")),
        stop("12:00", "Jagdish Chowk, Udaipur", t("Pick up bags after lunch. Leave by auto with time for old city traffic.", "Lunch karke bags lein. Traffic ke liye samay rakhkar auto se niklein.", "खाने के बाद सामान लें। भीड़ का समय जोड़कर ऑटो से निकलें।")),
        stop("15:00", udz, t("Check the platform and board 20989 for its scheduled 16:05 departure.", "Platform dekhein aur 16:05 wali 20989 mein baithein.", "प्लेटफ़ॉर्म जाँचें और 16:05 की 20989 में बैठें।")),
        stop("18:45", "Bhilwara Railway Station", t("Stay on board for dinner and the overnight journey to Chandigarh.", "Dinner train mein hi karein aur Chandigarh tak isi mein rahein.", "रात का खाना ट्रेन में ही खाएँ और चंडीगढ़ तक इसी में रहें।")),
      ], meal: t("Pick up a packed dinner before leaving Udaipur.", "Udaipur se dinner pack karwa lein.", "उदयपुर से रात का खाना साथ लें।"),
      stay: t("Sleeper berth on train 20989", "20989 ki sleeper berth", "20989 की स्लीपर बर्थ"),
      tip: t("Check the return train status before leaving the hotel.", "Hotel se nikalne se pehle train status dekhein.", "होटल से निकलने से पहले ट्रेन की स्थिति जाँचें।") },
    { day: 5, title: t("Thursday · Back in Chandigarh", "Guruvaar · Chandigarh waapsi", "गुरुवार · चंडीगढ़ वापसी"),
      stops: [
        stop("07:10", "Kurukshetra Junction", t("Have breakfast on board and gather your bags. No train change.", "Train mein nashta karke bags sambhalein. Train nahi badalni.", "ट्रेन में नाश्ता कर सामान सँभालें। ट्रेन नहीं बदलनी है।")),
        stop("09:50", cdg, t("Scheduled arrival. Check your berth for belongings before getting off.", "Tay samay par pahunchne par utarne se pehle berth dekhein.", "यह तय आगमन समय है। उतरने से पहले बर्थ पर सामान देख लें।")),
        stop("10:20", cdg, t("Leave by the station exit for your local ride home.", "Station ke bahar se ghar ke liye local ride lein.", "स्टेशन के बाहर से घर के लिए स्थानीय सवारी लें।")),
      ], meal: t("Carry fruit and a light breakfast for the train.", "Train ke liye phal aur halka nashta rakhein.", "ट्रेन के लिए फल और हल्का नाश्ता रखें।"),
      stay: cdg, tip: t("Allow for delays before booking onward travel.", "Aage ki booking mein delay ka samay rakhein.", "आगे की बुकिंग में देरी की गुंजाइश रखें।") },
  ] as const satisfies ScheduledDay[];
  const spots = [days[1].stops[1], days[1].stops[3], days[2].stops[2]].map(s => ({
    name: s.place, why: s.activity, bestTime: s.time,
  }));
  const summary = t("Sleeper fares and a shared budget room. Day one and the last morning include travel.",
    "Sleeper train aur shared budget room. Pehla din aur aakhri subah safar mein hain.",
    "स्लीपर ट्रेन और साझा बजट कमरा। पहले दिन और आखिरी सुबह का समय सफ़र में है।");
  return { summary, days, spots, food: days.slice(1, 4).map(d => d.meal), checks: { access, seasonal } };
}
