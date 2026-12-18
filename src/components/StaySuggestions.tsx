import { Phone } from "lucide-react";
import { plannerCopy, useLanguage } from "@/lib/language";
import type { TripInput } from "@/lib/mock-plan";
import { stayGroups } from "@/lib/stay-suggestions";

export function StaySuggestions({ input }: { input: TripInput }) {
  const { language } = useLanguage();
  const { lodging, choices } = plannerCopy[language];
  if (input.days < 2) return null;
  const groups = stayGroups(input.stopover, input.destination);
  return (
    <section data-stay-suggestions className="ticket liquid-glass grid gap-5 p-5 md:p-6">
      <div>
        <h2 className="font-display text-2xl">{lodging.title}</h2>
        {groups.some(group => group.stays.length > 0) &&
          <p className="mt-2 text-sm text-muted-foreground">{lodging.note}</p>}
      </div>
      {groups.map(({ place, stays }) => (
        <div key={place} className="grid gap-3">
          <h3 className="font-semibold">{place}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {stays.map(item => (
              <article key={item.name} className="rounded-2xl border border-border bg-secondary/30 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>{choices[item.type]}</span>
                  <strong className="text-lg text-primary">₹{item.rate.toLocaleString("en-IN")}</strong>
                </div>
                <h4 className="font-semibold">{item.name}</h4>
                <a className="inline-flex items-center gap-2 py-3 text-primary" href={"tel:" + item.phone.replaceAll(" ", "")}>
                  <Phone className="size-4" />{item.phone}
                </a>
                <div className="flex flex-wrap gap-3 text-xs underline">
                  <a href={item.contact} target="_blank" rel="noreferrer">{lodging.contact} ↗</a>
                  <a href={item.source} target="_blank" rel="noreferrer">{lodging.rate} ↗</a>
                </div>
              </article>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <span>{lodging.maps}</span>
            {(["homestay", "hotel"] as const).map(type => (
              <a key={type} className="text-primary underline" target="_blank" rel="noreferrer"
                href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(type + " in " + place)}>
                {choices[type]} ↗
              </a>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
