import { BedDouble, Flag, Lightbulb, MapPin, Utensils } from "lucide-react";
import { plannerCopy, useLanguage } from "@/lib/language";
import type { MockPlan } from "@/lib/mock-plan";

export function DailySchedule({ days }: { days: MockPlan["dayList"] }) {
  const { language } = useLanguage();
  const copy = plannerCopy[language].schedule;

  return (
    <section id="paid-itinerary" tabIndex={-1} aria-labelledby="itinerary-title" className="min-w-0 scroll-mt-28">
      <h2 id="itinerary-title" className="font-display text-2xl font-bold sm:text-3xl">{copy.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{copy.times}</p>
      {days.length > 1 && (
        <nav aria-label={copy.title} className="mt-4 flex gap-2 overflow-x-auto pb-2">
          {days.map(d => (
            <a key={d.day} href={"#trip-day-" + d.day}
              className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-primary/40 bg-secondary/70 px-4 text-sm font-semibold text-primary hover:bg-secondary">
              {copy.day} {d.day}
            </a>
          ))}
        </nav>
      )}
      <ol className="mt-4 grid min-w-0 gap-5">
        {days.map((d, i) => {
          const last = i === days.length - 1;
          const End = last ? Flag : BedDouble;
          return (
            <li key={d.day} id={"trip-day-" + d.day} className="ticket min-w-0 scroll-mt-28 p-6">
              <div className="flex items-center gap-3 border-b border-white/15 pb-4">
                <span className="shrink-0 rounded-xl bg-primary/15 px-3 py-2 text-sm font-bold text-primary">{copy.day} {d.day}</span>
                <h3 className="font-display text-lg font-bold leading-tight sm:text-xl">{d.title}</h3>
              </div>
              <ol className="mt-4">
                {d.stops?.map(s => (
                  <li key={s.time} className="group grid grid-cols-[3rem_1fr] gap-3 sm:grid-cols-[4rem_1fr]">
                    <time className="pt-2.5 text-sm font-semibold tabular-nums text-primary" dateTime={s.time}>{s.time}</time>
                    <div className="relative min-w-0 border-l border-primary/35 pb-3 pl-4 group-last:border-transparent">
                      <span aria-hidden className="absolute -left-1 top-4 size-[7px] rounded-full bg-primary" />
                      <a href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(s.place)}
                        aria-label={copy.maps + " · " + s.place} target="_blank" rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-1.5 font-semibold leading-snug hover:underline">
                        {s.place}<MapPin aria-hidden size={15} className="shrink-0 text-primary" />
                      </a>
                      <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{s.activity}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="grid gap-3 border-t border-white/15 pt-4 text-sm leading-relaxed">
                {([[Utensils, copy.meal, d.meal], [End, last ? copy.end : copy.stay, d.stay],
                  [Lightbulb, copy.tip, d.tip]] as const).map(([Icon, label, detail]) => (
                  <div key={label} className="flex items-start gap-2.5">
                    <Icon aria-hidden size={17} className="mt-0.5 shrink-0 text-primary" />
                    <p><strong className="mr-2 text-primary">{label}</strong>{detail}</p>
                  </div>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
