import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { clearTranslateCookies } from "./english-only";
import { welcomeCopy } from "./welcome-copy";

export type Language = "hinglish" | "en" | "hi";
export const plannerCopy = {
  en: {
    unlock: "Unlock your itinerary",
    full: "Full plan",
    details: "All days, food stops and expense breakdown",
    vip: "Shareable plan",
    exports: "Full plan plus WhatsApp sharing and PDF",
    copy: "Copy for WhatsApp",
    copied: "Copied!",
    share: "Share plan",
    pdf: "Save PDF",
    upgrade: "Add sharing & PDF",
    edit: "Edit inputs",
    heading: "Plan your trip",
    previewOnly: "Free preview · Estimated cost for the entire trip",
    halfDay: "Free preview · Morning and afternoon",
    previewDays: "Free preview · {shown} of {total} days",
    compare: "Compare trip costs",
    estimateNote: "Estimates include transfers where needed. Check routes and fares before booking.",
    modes: "Transport", stays: "Accommodation", group: "Group total", split: "Copy cost split",
    overnight: "No overnight stay needed for a day trip.",
    choices: { train: "Train", bus: "Bus", flight: "Flight", hostel: "Hostel", homestay: "Homestay", hotel: "Hotel", resort: "Resort", car: "Personal car", bike: "Motorbike", tent: "Tent", friends: "Friend’s home" },
    otherPreferences: "Other preferences (optional)",
    preferencesExample: "E.g. Avoid night driving and include a lunch stop by the river.",
    refreshTrip: "Update itinerary",
    refreshingTrip: "Updating itinerary…",
    refreshedTrip: "Itinerary updated",
    refreshError: "Couldn’t update your itinerary. Your previous plan is still available. Please try again.",
    refreshHint: "Prices change instantly. Update with Gemini to adapt your schedule. Leave out private details.",
    pending: "Razorpay payments are not available yet. No payment will be taken.",
    villageTip: "For villages, include the district and state, e.g. Giratoli, Chamoli, Uttarakhand.",
    invalidPlace: "Check the spelling and destination type. For shared names, add the tehsil, district and state.",
    lookupFailed: "We couldn’t verify your route. Please try again.",
    intro: "Gemini uses your trip details to suggest a daily itinerary and estimate group costs.",
    offline: "Gemini is unavailable. This is a sample itinerary with offline estimates.",
    generated: "Planned with Gemini",
  },
  hinglish: {
    unlock: "Apna itinerary unlock karein",
    full: "Full plan",
    details: "Saare din, food spots aur kharche ki details",
    vip: "Shareable plan",
    exports: "Full plan ke saath WhatsApp sharing aur PDF",
    copy: "WhatsApp ke liye copy",
    copied: "Copied!",
    share: "Share karein",
    pdf: "PDF save karein",
    upgrade: "Sharing aur PDF jodein",
    edit: "Edit karein",
    heading: "Apni trip plan karo",
    previewOnly: "Free preview · Poori trip ka estimate",
    halfDay: "Free preview · Subah aur dopahar",
    previewDays: "Free preview · {total} mein se {shown} din",
    compare: "Trip ka kharcha compare karein",
    estimateNote: "Zaroori transfers estimate mein hain. Booking se pehle route aur fares check karein.",
    modes: "Safar", stays: "Stay", group: "Group total", split: "Cost split copy karein",
    overnight: "Day trip mein raat ka stay nahi hai.",
    choices: { train: "Train", bus: "Bus", flight: "Flight", hostel: "Hostel", homestay: "Homestay", hotel: "Hotel", resort: "Resort", car: "Apni car", bike: "Apni bike", tent: "Tent", friends: "Dost ka ghar" },
    otherPreferences: "Aur preferences (optional)",
    preferencesExample: "Jaise, raat ko driving nahi aur nadi ke paas lunch break.",
    refreshTrip: "Itinerary update karein",
    refreshingTrip: "Update ho raha hai…",
    refreshedTrip: "Itinerary update ho gayi",
    refreshError: "Update nahi hua. Purana plan abhi bhi hai. Dobara try karein.",
    refreshHint: "Prices turant badalte hain. Schedule ke liye Gemini se update karein. Personal details na likhein.",
    pending: "Razorpay abhi available nahi hai. Koi payment nahi kategi.",
    villageTip: "Gaon ke saath district aur state likhein, jaise Giratoli, Chamoli, Uttarakhand.",
    invalidPlace: "Spelling aur destination type check karein. Ek jaise naam ke liye tehsil, district aur state bhi likhein.",
    lookupFailed: "Route verify nahi hua. Dobara try karein.",
    intro: "Gemini aapki trip details se daily itinerary aur group ka budget estimate banata hai.",
    offline: "Gemini abhi available nahi hai. Yeh sample plan aur offline estimates hain.",
    generated: "Gemini se banaya gaya plan",
  },
  hi: {
    unlock: "यात्रा योजना अनलॉक करें",
    full: "पूरी योजना",
    details: "हर दिन की योजना, खाने की जगहें और खर्च का विवरण",
    vip: "साझा करने योग्य योजना",
    exports: "पूरी योजना, WhatsApp पर साझा करने और PDF की सुविधा",
    copy: "WhatsApp के लिए कॉपी करें",
    copied: "कॉपी हो गया",
    share: "साझा करें",
    pdf: "PDF सहेजें",
    upgrade: "शेयर और PDF जोड़ें",
    edit: "बदलाव करें",
    heading: "अपनी यात्रा बनाएँ",
    previewOnly: "मुफ़्त झलक · पूरी यात्रा का अनुमानित खर्च",
    halfDay: "मुफ़्त झलक · सुबह और दोपहर",
    previewDays: "मुफ़्त झलक · {total} में से {shown} दिन",
    compare: "यात्रा के खर्च की तुलना करें",
    estimateNote: "अनुमान में ज़रूरी कनेक्शन शामिल हैं। बुकिंग से पहले मार्ग और किराया जाँचें।",
    modes: "यातायात", stays: "ठहरने की जगह", group: "कुल खर्च", split: "खर्च का बँटवारा कॉपी करें",
    overnight: "एक दिन की यात्रा में रात का ठहराव नहीं है।",
    choices: { train: "ट्रेन", bus: "बस", flight: "उड़ान", hostel: "हॉस्टल", homestay: "होमस्टे", hotel: "होटल", resort: "रिसॉर्ट", car: "अपनी कार", bike: "अपनी बाइक", tent: "टेंट", friends: "दोस्त का घर" },
    otherPreferences: "अन्य पसंद (वैकल्पिक)",
    preferencesExample: "जैसे, रात में गाड़ी न चलाएँ और नदी किनारे लंच के लिए रुकें।",
    refreshTrip: "यात्रा योजना बदलें",
    refreshingTrip: "योजना बदल रही है…",
    refreshedTrip: "योजना बदल गई",
    refreshError: "योजना नहीं बदल सकी। पुरानी योजना उपलब्ध है। फिर कोशिश करें।",
    refreshHint: "खर्च तुरंत बदलता है। समय-सारणी बदलने के लिए Gemini से योजना बदलें। निजी जानकारी न लिखें।",
    pending: "Razorpay अभी उपलब्ध नहीं है। कोई भुगतान नहीं लिया जाएगा।",
    villageTip: "गाँव के साथ ज़िला और राज्य लिखें, जैसे गोपेश्वर, चमोली, उत्तराखंड।",
    invalidPlace: "वर्तनी और गंतव्य का प्रकार जाँचें। एक जैसे नामों के लिए तहसील, ज़िला और राज्य भी लिखें।",
    lookupFailed: "मार्ग की पुष्टि नहीं हो सकी। कृपया फिर से कोशिश करें।",
    intro: "Gemini आपकी यात्रा की जानकारी से हर दिन की योजना और समूह के खर्च का अनुमान बनाता है।",
    offline: "Gemini अभी उपलब्ध नहीं है। यह उदाहरण यात्रा योजना और ऑफ़लाइन खर्च का अनुमान है।",
    generated: "Gemini से बनी योजना",
  },
};
const hinglish = {
  choose: "Choose Your Pass", headline: "Trip Plan Karo, Tension Nahi 🎒", subtitle: "Broke student ho ya solo explorer, select the pass that fits your style.",
  names: ["Free", "Solo Hustler", "The Gang Pass"], badges: ["Quick Reality Check", "Pakka Plan", "POPULAR · PAISA VASOOL"],
  features: [
    ["Travel + stay + food ka budget split", "Top 3 must-visit spots", "Web preview, bilkul free"],
    ["Free pass ki saari features", "Day-by-day structured route", "Area-wise stay price estimates"],
    ["Solo Hustler ki saari features", "Offline PDF ke liye print-ready plan", "Day-wise stay suggestions", "Local transport fare estimates", "WhatsApp shareable summary"],
  ],
  missing: [["Day-by-day route locked", "PDF aur stay suggestions locked"], ["Offline PDF locked", "Curated stay suggestions locked"], []],
  selected: "Selected", select: "Select Pass", free: "Free Forever", oneTime: "One-time", continue: "Continue to Trip Planner →",
  noteTitle: "A Note for Fellow Explorers:", note: "Kifayati Trip ek smart self-planning aur curation tool hai jo messy research ka time bachata hai. Hum booking agency ya tour operator nahi hain. Stay suggestions, routes aur fare ranges market estimates hain. Kisi bhi vendor ko pay karne se pehle live rates aur availability zaroor check karo.",
  step: "Step", planner: "Plan Your Trip", intro: "Kahan se, kahan tak? Apni trip ki details bharo.", source: "Source", destination: "Destination", days: "Days", travelers: "Travelers", budget: "Total budget (₹)", style: "Travel style", stopover: "Stopover (optional)", scope: "Destination type", scopes: ["Place", "State", "Country"], styles: ["Budget", "Comfort", "Luxury", "Adventure", "Family", "Spiritual"],
  generate: "Mera trip plan banao →", loading: "Tumhara safar plan ho raha hai…", spots: "Top 3 spots", itinerary: "Day-by-day plan", expenses: "Budget ka hisaab", total: "Total", perPerson: "Per person", tips: "Safar tips", stay: "Stay estimate", bestTime: "Best time", day: "Day", change: "Change pass", lockedPdf: "PDF locked", lockedStays: "Stays locked", lockedRoute: "Day-by-day route locked", unlock: "Pass upgrade karo ↑",
  checkout: "Mock UPI Checkout", checkoutNote: "Yeh sirf preview hai. Koi payment nahi hoga aur QR scan nahi kiya ja sakta.", preview: "Preview unlocked plan →", cancel: "Abhi nahi", payment: "Payment sheet preview", previewBadge: "Mock checkout preview · No payment taken", print: "Print / Save PDF", share: "WhatsApp par share", error: "Plan nahi ban paya. Dobara try karo.",
  planMyTrip: "Plan My Trip →", landingTitle: "Kahan jaana hai, traveller?", landingSub: "Destination, din aur budget batao — baaki hum sambhal lenge. No login, no jhanjhat.", seePlan: "Mera itinerary dikhao →", noDraft: "Trip details nahi mili — pehle yeh form bharo.", editTrip: "Trip details", yourTrip: "Tumhari trip",
  welcome: "Namaste, traveller.", welcomeLine: "Chalo yatra plan karein.", welcomeBody: "Apna pass chuno, destination batao aur trip ka budget aur route pao.", start: "Start planning →", how: "How it works", ready: "Safar ke liye ready?", readyBody: "Pehle pass chuno, phir apni trip plan karo.",
  tripPlanner: "Trip Planner", home: "Home",
  steps: [
    ["Apni trip batao", "Destination, din, travellers aur budget bharo — bas itna hi."],
    ["Pass chuno", "Free, Solo Hustler ya Gang Pass — jo tumhare style mein fit ho."],
    ["Plan pao", "Route, day-by-day plan aur kharch ka hisaab turant."],
  ],
  important: "Important notes", finePrint: "Book karne se pehle yeh baatein zaroor padh lo.",
  notes: [
    ["Prices estimates hain", "Stay, transport, food aur activities ke costs AI-generated market estimates hain. Season, weekends aur bargaining se asli prices badal sakte hain."],
    ["Hum operator nahi hain", "Kifayati Trip planning advisory tool hai. Hotels, transport aur activities third parties hain; unki terms aur cancellation policies apply hoti hain."],
    ["Affiliate disclosure", "Kuch links affiliate links ho sakte hain. Unse book karne par humein chhota commission mil sakta hai, bina tumhare extra cost ke."],
    ["Fees aur permits badalte hain", "Permits, green fees aur taxi rates bina notice badal sakte hain. Nikalne se pehle local rules aur road conditions check karo."],
    ["Emergency cash rakho", "10–20% buffer rakho, khaaskar remote areas mein jahan UPI aur ATMs reliable nahi hote."],
    ["Apni zimmedari par travel karo", "Plans sirf information aur planning ke liye hain. Opening hours, road access aur safety ki guarantee nahi hai."],
  ],
};
type Copy = typeof hinglish;
const english: Copy = {
  ...hinglish, choose: "Choose Your Pass", headline: "Smart Trip Estimator 🎒", subtitle: "From students to solo explorers, choose the pass that fits your journey.", names: ["Free", "Solo Hustler", "The Gang Pass"], badges: ["Quick Reality Check", "Structured Plan", "POPULAR · BEST VALUE"],
  features: [["Travel + stay + food budget split", "Top 3 essential attractions", "Free in-browser preview"], ["Everything in Free", "Structured day-by-day route", "Area-wise stay price estimates"], ["Everything in Solo Hustler", "Print-ready itinerary for offline PDF", "Day-wise stay suggestions", "Local transport fare estimates", "WhatsApp shareable summary"]], missing: [["Day-by-day route locked", "PDF and stay suggestions locked"], ["Offline PDF locked", "Curated stay suggestions locked"], []],
  note: "Kifayati Trip is a smart self-planning & curation tool designed to save you hours of messy research. We are not a booking agency or tour operator. All stay suggestions, routes, and fare ranges are curated market estimates to help you budget smarter. Always verify live rates and availability before paying any on-ground vendor.",
  intro: "Where are you starting, and where are you headed?", generate: "Generate my trip plan →", loading: "Planning your journey…", expenses: "Expense estimates", itinerary: "Day-by-day itinerary", tips: "Travel tips", unlock: "Upgrade your pass ↑", checkoutNote: "Preview only. No payment is taken, and this is not a scannable payment QR.", cancel: "Not now", share: "Share on WhatsApp", error: "Couldn't create your plan. Please try again.",
  planMyTrip: "Plan My Trip →", landingTitle: "Where to, traveller?", landingSub: "Tell us the destination, days and budget — we handle the rest. No login needed.", seePlan: "Show my itinerary →", noDraft: "No trip details found — fill in the form first.", editTrip: "Trip details", yourTrip: "Your trip",
  welcome: "Welcome, traveller.", welcomeLine: "Let's plan the journey.", welcomeBody: "Choose your pass, name your destination, and get a travel budget and route.", ready: "Ready when you are.", readyBody: "Choose your pass, then plan your trip.", finePrint: "The short version of the fine print — worth a read before you book.",
  tripPlanner: "Trip Planner", home: "Home",
  steps: [
    ["Tell us your trip", "Destination, days, travellers and budget — that's all."],
    ["Choose a pass", "Free, Solo Hustler or Gang Pass — whichever fits your style."],
    ["Get your plan", "Route, day-by-day plan and expense breakdown, instantly."],
  ],
  notes: [["Prices are estimates", "Stays, transport, food and activities are AI-generated estimates from market averages. Season, weekend surges and on-ground bargaining move real costs."], ["We don't operate anything", "Kifayati Trip is a planning advisory tool. Hotels, transport and activities are third parties, and their own terms and cancellation policies apply."], ["Affiliate disclosure", "Some links are affiliate links. Book through them and we may earn a small commission at no extra cost to you."], ["Fees and permits change", "Entry permits, green fees, union taxi rates and government charges can change without notice. Verify local rules and road conditions before departure."], ["Carry emergency cash", "Keep a 10–20% buffer, especially in remote or high-altitude areas where UPI and ATMs are patchy."], ["Travel at your discretion", "Plans are for information and planning only. We can't guarantee opening hours, road access or safety conditions of suggested spots."]],
};
const hindi: Copy = {
  choose: "अपना पास चुनें", headline: "सफ़र की योजना बनाएं, बेफ़िक्र जाएं 🎒", subtitle: "छात्र हों या अकेले सफ़र करने वाले, अपने सफ़र के लिए सही पास चुनें।", names: ["फ़्री", "सोलो हसलर", "द गैंग पास"], badges: ["बजट की पहली झलक", "पक्का प्लान", "लोकप्रिय · पैसा वसूल"],
  features: [["यात्रा, ठहरने और खाने का अनुमानित बजट", "घूमने की 3 मुख्य जगहें", "मुफ़्त ब्राउज़र पूर्वावलोकन"], ["फ़्री पास की सभी सुविधाएं", "हर दिन का व्यवस्थित रास्ता", "इलाके के अनुसार ठहरने की अनुमानित कीमतें"], ["सोलो हसलर की सभी सुविधाएं", "ऑफ़लाइन PDF के लिए प्रिंट योग्य योजना", "दिन के अनुसार ठहरने के सुझाव", "स्थानीय परिवहन के अनुमानित किराए", "WhatsApp पर साझा करने योग्य सारांश"]], missing: [["दिनवार रास्ता लॉक है", "PDF और ठहरने के सुझाव लॉक हैं"], ["ऑफ़लाइन PDF लॉक है", "चुने हुए ठहरने के सुझाव लॉक हैं"], []],
  selected: "चुना गया", select: "पास चुनें", free: "हमेशा मुफ़्त", oneTime: "एक बार", continue: "यात्रा योजनाकार पर जाएं →", noteTitle: "साथी यात्रियों के लिए एक नोट:", note: "Kifayati Trip आपकी यात्रा की योजना और शोध में समय बचाने वाला साधन है। हम बुकिंग एजेंसी या टूर ऑपरेटर नहीं हैं। ठहरने के सुझाव, रास्ते और किराए बाज़ार पर आधारित अनुमान हैं। किसी भी स्थानीय विक्रेता को भुगतान करने से पहले वास्तविक कीमत और उपलब्धता की पुष्टि करें।",
  step: "चरण", planner: "अपनी यात्रा की योजना बनाएं", intro: "कहां से निकलेंगे और कहां जाएंगे? यात्रा की जानकारी भरें।", source: "शुरुआती शहर", destination: "गंतव्य", days: "दिन", travelers: "यात्री", budget: "कुल बजट (₹)", style: "यात्रा का अंदाज़", stopover: "बीच में ठहराव (वैकल्पिक)", scope: "गंतव्य का प्रकार", scopes: ["जगह", "राज्य", "देश"], styles: ["किफ़ायती", "आरामदायक", "लग्ज़री", "रोमांच", "परिवार", "आध्यात्मिक"],
  generate: "मेरी यात्रा की योजना बनाएं →", loading: "आपकी यात्रा की योजना बन रही है…", spots: "घूमने की 3 मुख्य जगहें", itinerary: "दिनवार यात्रा योजना", expenses: "खर्च का अनुमान", total: "कुल", perPerson: "प्रति व्यक्ति", tips: "यात्रा के सुझाव", stay: "ठहरने का अनुमान", bestTime: "सबसे अच्छा समय", day: "दिन", change: "पास बदलें", lockedPdf: "PDF लॉक है", lockedStays: "ठहरने के सुझाव लॉक हैं", lockedRoute: "दिनवार रास्ता लॉक है", unlock: "पास अपग्रेड करें ↑", checkout: "नमूना UPI भुगतान", checkoutNote: "यह केवल पूर्वावलोकन है। कोई भुगतान नहीं होगा और यह स्कैन करने योग्य QR नहीं है।", preview: "विस्तृत योजना देखें →", cancel: "अभी नहीं", payment: "भुगतान पृष्ठ का नमूना", previewBadge: "नमूना पूर्वावलोकन · कोई भुगतान नहीं हुआ", print: "प्रिंट / PDF सहेजें", share: "WhatsApp पर साझा करें", error: "योजना नहीं बन सकी। कृपया फिर कोशिश करें।",
  planMyTrip: "मेरी यात्रा की योजना बनाएं →", landingTitle: "कहां जाना है, यात्री?", landingSub: "गंतव्य, दिन और बजट बताइए — बाक़ी हम संभाल लेंगे। कोई लॉगिन नहीं।", seePlan: "मेरा दिनवार कार्यक्रम दिखाएं →", noDraft: "यात्रा की जानकारी नहीं मिली — पहले यह फ़ॉर्म भरें।", editTrip: "यात्रा विवरण", yourTrip: "आपकी यात्रा",
  welcome: "नमस्ते, यात्री।", welcomeLine: "आइए सफ़र की योजना बनाएं।", welcomeBody: "अपना पास चुनें, गंतव्य बताएं और यात्रा का बजट और रास्ता पाएं।", start: "योजना बनाना शुरू करें →", how: "यात्रा के दो चरण", ready: "सफ़र के लिए तैयार?", readyBody: "पहले पास चुनें, फिर अपनी यात्रा की योजना बनाएं।", important: "ज़रूरी बातें", finePrint: "बुकिंग से पहले इन बातों को ज़रूर पढ़ें।",
  tripPlanner: "यात्रा योजनाकार", home: "होम",
  steps: [
    ["अपनी यात्रा बताएं", "गंतव्य, दिन, यात्री और बजट भरें — बस इतना ही।"],
    ["पास चुनें", "फ़्री, सोलो हसलर या गैंग पास — जो आपकी पसंद हो।"],
    ["योजना पाएं", "रास्ता, दिनवार योजना और खर्च का हिसाब तुरंत।"],
  ],
  notes: [["कीमतें अनुमान हैं", "ठहरने, परिवहन, खाने और गतिविधियों के खर्च AI द्वारा बनाए गए बाज़ार आधारित अनुमान हैं। मौसम और सप्ताहांत से असली कीमतें बदल सकती हैं।"], ["हम संचालन नहीं करते", "Kifayati Trip योजना बनाने का सलाहकारी साधन है। होटल, परिवहन और गतिविधियां तीसरे पक्ष की हैं और उनकी शर्तें लागू होती हैं।"], ["एफ़िलिएट जानकारी", "कुछ लिंक एफ़िलिएट हैं। उनसे बुकिंग पर हमें बिना आपके अतिरिक्त खर्च के छोटा कमीशन मिल सकता है।"], ["शुल्क और परमिट बदलते हैं", "परमिट, पर्यावरण शुल्क और टैक्सी किराए बिना सूचना बदल सकते हैं। निकलने से पहले स्थानीय नियम और सड़क की स्थिति जांचें।"], ["आपातकालीन नकद रखें", "10–20% अतिरिक्त बजट रखें, खासकर दूरदराज़ इलाकों में जहां UPI और ATM भरोसेमंद नहीं होते।"], ["अपने विवेक से यात्रा करें", "योजनाएं केवल जानकारी और तैयारी के लिए हैं। खुलने के समय, रास्ते और सुरक्षा की गारंटी नहीं दी जा सकती।"]],
};
export const translations: Record<Language, Copy> = { hinglish, en: english, hi: hindi };
const LanguageContext = createContext({ language: "hinglish" as Language, setLanguage: (_value: Language) => {}, t: hinglish });
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("hinglish");
  useEffect(() => {
    clearTranslateCookies();
    try {
      localStorage.removeItem("pmy-lang");
      const saved = localStorage.getItem("kifayati-language");
      if (saved === "hinglish" || saved === "en" || saved === "hi") setLanguage(saved);
    } catch {}
  }, []);
  useEffect(() => { document.documentElement.lang = language === "hi" ? "hi" : "en"; }, [language]);
  const changeLanguage = (value: Language) => {
    setLanguage(value);
    try { localStorage.setItem("kifayati-language", value); } catch {}
  };
  return <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, t: translations[language] }}>{children}</LanguageContext.Provider>;
}
export const useLanguage = () => useContext(LanguageContext);
export function useWelcomeCopy() { const { language } = useLanguage(); return welcomeCopy[language]; }
