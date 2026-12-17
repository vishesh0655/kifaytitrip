// Checklists, never individualized clearance or exemption decisions.
type Language = "en" | "hi" | "hinglish";
const guidance: [RegExp, Record<Language, string>][] = [
  [/ladakh|\bleh\b|nubra|pangong|लद्दाख|लेह/i, {
    en: "Leh and Ladakh — check the environmental fee and the rules for each protected area, including Nubra and Pangong, for your nationality.",
    hi: "लेह और लद्दाख में पर्यावरण शुल्क और नुब्रा व पैंगोंग जैसे संरक्षित क्षेत्रों के नियम अपनी नागरिकता के अनुसार जाँचें।",
    hinglish: "Leh aur Ladakh ka environment fee aur Nubra, Pangong jaise protected areas ke rules apni nationality ke hisaab se check karein.",
  }],
  [/manali|rohtang|मनाली|रोहतांग/i, {
    en: "If visiting Rohtang Pass, check the Kullu district vehicle permit, quota and road status for your travel date.",
    hi: "रोहतांग दर्रे के लिए कुल्लू ज़िले का वाहन परमिट, कोटा और यात्रा की तारीख पर सड़क की स्थिति जाँचें।",
    hinglish: "Rohtang Pass ke liye Kullu district ka vehicle permit, quota aur road status check karein.",
  }],
  [/sikkim|gangtok|nathu.?la|tsomgo|lachung|lachen|सिक्किम|गंगटोक/i, {
    en: "Sikkim — check restricted and protected area permits, route eligibility and vehicle permissions before visiting border areas.",
    hi: "सिक्किम के सीमावर्ती क्षेत्रों के लिए संरक्षित व प्रतिबंधित क्षेत्र परमिट, पात्रता और वाहन अनुमति जाँचें।",
    hinglish: "Sikkim ke border areas ke liye PAP, RAP, route eligibility aur vehicle permits check karein.",
  }],
  [/arunachal|tawang|ziro|itanagar|nagaland|kohima|dimapur|manipur|imphal|mizoram|aizawl|अरुणाचल|तवांग|नागालैंड|मणिपुर|मिजोरम/i, {
    en: "Check the state’s Inner Line Permit rules for domestic visitors and Protected Area Permit rules for foreign visitors, including route and stay limits.",
    hi: "राज्य के घरेलू यात्रियों के लिए इनर लाइन परमिट और विदेशी यात्रियों के लिए संरक्षित क्षेत्र परमिट, मार्ग व अवधि की शर्तें जाँचें।",
    hinglish: "Domestic travellers ke liye ILP aur foreign visitors ke liye PAP, route aur stay limits state se check karein.",
  }],
  [/kedarnath|badrinath|gangotri|yamunotri|hemkund|char.?dham|केदारनाथ|बद्रीनाथ|गंगोत्री|यमुनोत्री/i, {
    en: "Check Uttarakhand Yatra registration, shrine opening dates and entry slots before booking.",
    hi: "उत्तराखंड यात्रा पंजीकरण, मंदिर खुलने की तारीख और दर्शन का समय जाँचें।",
    hinglish: "Uttarakhand Yatra registration, opening dates aur entry slots check karein.",
  }],
  [/lakshadweep|agatti|kavaratti|minicoy|लक्षद्वीप/i, {
    en: "Lakshadweep — check entry permit eligibility and which islands you may visit.",
    hi: "लक्षद्वीप के प्रवेश परमिट की पात्रता और अनुमत द्वीप जाँचें।",
    hinglish: "Lakshadweep entry permit aur allowed islands check karein.",
  }],
];
const general = {
  en: "Confirm park, trek, camping and vehicle permissions locally. For border crossings, verify passport validity, entry and transit visas and arrival forms for every traveller and stop.",
  hi: "पार्क, ट्रेक, कैंपिंग और वाहन की अनुमति स्थानीय स्तर पर जाँचें। सीमा पार करने से पहले हर यात्री और पड़ाव के लिए पासपोर्ट की वैधता, प्रवेश व ट्रांज़िट वीज़ा और आगमन फ़ॉर्म जाँचें।",
  hinglish: "Park, trek, camping aur vehicle permissions locally check karein. Border cross karne se pehle har traveller aur stop ke liye passport validity, entry aur transit visa aur arrival forms verify karein.",
};
export function permitChecklist(context: string, language: Language) {
  return [...guidance.filter(([test]) => test.test(context)).map(([, copy]) => copy[language]), general[language]].join(" ");
}
