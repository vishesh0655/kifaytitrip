import type { TravelChecks as Checks } from "@/lib/mock-plan";
import { plannerCopy, useLanguage } from "@/lib/language";

const sources: [RegExp, string, string][] = [
  [/ladakh|\bleh\b|nubra|pangong|लद्दाख|लेह/i, "LAHDC Leh · Permits", "https://www.lahdclehpermit.in/"],
  [/manali|rohtang|मनाली|रोहतांग/i, "Himachal Tourism · Rohtang Pass", "https://himachaltourism.gov.in/destination/manali/"],
  [/sikkim|gangtok|nathu.?la|tsomgo|lachung|lachen|सिक्किम|गंगटोक/i, "Sikkim · PAP", "https://www.sikkimtourism.gov.in/pap"],
  [/sikkim|gangtok|nathu.?la|tsomgo|lachung|lachen|सिक्किम|गंगटोक/i, "Sikkim · RAP", "https://www.sikkimtourism.gov.in/rap"],
  [/arunachal|tawang|ziro|itanagar|अरुणाचल|तवांग/i, "Arunachal · ILP", "https://arunachaltourism.com/ilp/"],
  [/arunachal|tawang|ziro|itanagar|अरुणाचल|तवांग/i, "Arunachal · PAP", "https://arunachaltourism.com/protected-area-permit/"],
  [/kedarnath|badrinath|gangotri|yamunotri|hemkund|char.?dham|केदारनाथ|बद्रीनाथ|गंगोत्री|यमुनोत्री/i, "Uttarakhand · Yatra", "https://registrationandtouristcare.uk.gov.in/"],
  [/lakshadweep|agatti|kavaratti|minicoy|लक्षद्वीप/i, "Lakshadweep · Entry Permit", "https://lakshadweep.gov.in/tourism/entry-permit/"],
  [/nagaland|kohima|dimapur|नागालैंड/i, "Nagaland · ILP", "https://ilp.nagaland.gov.in/"],
  [/mizoram|aizawl|मिजोरम/i, "Mizoram · ILP", "https://ilp.mizoram.gov.in/"],
  [/manipur|imphal|मणिपुर/i, "Manipur Tourism", "https://manipur.gov.in/department-of-tourism/"],
  [/thailand|bangkok|phuket|pattaya|chiang mai|थाईलैंड|बैंकॉक/i, "Thailand · eVisa", "https://www.thaievisa.go.th/"],
  [/nepal|kathmandu|pokhara|नेपाल|काठमांडू/i, "Nepal · Immigration", "https://immigration.gov.np/visa-information"],
  [/united kingdom|london|scotland|edinburgh|लंदन/i, "UK · Visa & ETA", "https://www.gov.uk/check-uk-visa"],
  [/india|भारत/i, "India · Visa", "https://indianvisaonline.gov.in/evisa/"],
  [/.*/, "IATA Travel Centre", "https://www.iata.org/travel-centre"],
];

export function TravelChecks({ checks, context }: { checks: Checks; context: string }) {
  const { language } = useLanguage();
  const labels = plannerCopy[language];
  const places = [context, checks.locations, checks.access, checks.permits].join(" ");
  return (
    <section className="ticket liquid-glass grid gap-4 p-5 md:p-6">
      <h2 className="font-display text-xl">{labels.beforeTravel}</h2>
      {(["access", "permits", "seasonal"] as const).map(key => (
        <div key={key}>
          <h3 className="text-sm font-semibold text-primary">{labels[key]}</h3>
          <p className="mt-1 text-sm leading-relaxed">{checks[key]}</p>
        </div>
      ))}
      <div className="grid gap-2 border-t border-border pt-4">
        <p className="text-sm font-semibold">{labels.sources}</p>
        <p className="text-sm text-muted-foreground">{labels.guidanceDisclaimer}</p>
        <div className="flex flex-wrap gap-3">
          {sources.filter(([pattern]) => pattern.test(places)).map(([, name, href]) => (
            <a className="text-sm text-primary underline underline-offset-4" key={href} href={href} target="_blank" rel="noreferrer">{name} ↗</a>
          ))}
        </div>
      </div>
    </section>
  );
}
