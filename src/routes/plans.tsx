import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check, LockKeyhole, Compass, ArrowRight, Circle, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/SiteHeader";
import { Disclaimer } from "@/components/Disclaimer";
import { SiteFooter } from "@/components/SiteFooter";
import { useLanguage } from "@/lib/language";
import { DEFAULT_PLAN, PASS_PRICES, type SelectedPlan } from "@/lib/trip-passes";
import { readTripDraft, saveSelectedTier, type TripDraft } from "@/lib/trip-draft";

export const Route = createFileRoute("/plans")({
  head: () => ({
    meta: [
      { title: "Choose your trip pass — Kifayati Trip" },
      { name: "description", content: "Pick a free or premium trip pass and unlock your day-by-day itinerary, stay suggestions and budget breakdown with Kifayati Trip." },
      { property: "og:title", content: "Choose your trip pass — Kifayati Trip" },
      { property: "og:description", content: "Free, Solo Hustler or The Gang Pass — pick the pass that fits your trip." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChoosePass,
});

const inr = (value: number) => "₹" + Math.round(value).toLocaleString("en-IN");
const passes: SelectedPlan[] = ["free", "solo", "gang"];

function ChoosePass() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<SelectedPlan>(DEFAULT_PLAN);

  useEffect(() => {
    const saved = readTripDraft();
    setDraft(saved);
    setReady(true);
    if (!saved) void navigate({ to: "/", replace: true });
  }, [navigate]);

  function continueToItinerary() {
    saveSelectedTier(selected);
    void navigate({ to: "/itinerary" });
  }

  return (
    <main className="min-h-screen">
      <SiteHeader />
      {ready && draft && (
        <section className="pass-zone px-5 py-10 md:px-10 md:py-12" aria-labelledby="pass-title">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-5xl"
          >
            <p className="text-sm font-semibold pz-amber">02 / {t.choose}</p>
            <h1 id="pass-title" className="mt-3 font-display text-3xl md:text-4xl leading-tight">{t.headline}</h1>
            <p className="mt-3 pz-muted">{t.subtitle}</p>
            <p className="mt-4 text-sm">
              <span className="font-semibold">{t.yourTrip}:</span> {draft.region} · {draft.days} {t.days.toLowerCase()} · {inr(draft.budget)}{" "}
              <Link to="/" className="pz-amber underline underline-offset-2">{t.editTrip}</Link>
            </p>
            <div className="mt-8 grid gap-5 md:grid-cols-3" role="group" aria-label={t.choose}>
              {passes.map((pass, index) => (
                <motion.div
                  key={pass}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.08 * index, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -5 }}
                  className={`pz-card liquid-glass relative flex flex-col p-5 md:p-6 ${pass === "gang" ? "pz-premium" : ""} ${selected === pass ? "pz-selected" : ""}`}
                >
                  {selected === pass && (
                    <motion.span
                      layoutId="plans-selected-ring"
                      aria-hidden="true"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="pointer-events-none absolute inset-0 rounded-[inherit] ring-2 ring-[var(--pz-amber)]"
                    />
                  )}
                  <span className="text-xs font-semibold pz-amber min-h-5">{t.badges[index]}</span>
                  <h2 className="mt-3 font-display text-2xl">{t.names[index]}</h2>
                  <p className="mt-3 flex items-baseline flex-wrap gap-2">
                    <span className="font-display text-4xl">{inr(PASS_PRICES[pass])}</span>
                    <span className="text-xs pz-muted">{pass === "free" ? t.free : t.oneTime}</span>
                  </p>
                  <ul className="mt-6 flex-1 space-y-3 text-sm">
                    {t.features[index]?.map((feature) => (
                      <li key={feature} className="flex gap-2"><Check className="h-4 w-4 shrink-0 pz-amber mt-0.5" /><span>{feature}</span></li>
                    ))}
                    {t.missing[index]?.map((feature) => (
                      <li key={feature} className="flex gap-2 pz-muted"><LockKeyhole className="h-4 w-4 shrink-0 mt-0.5" /><span>{feature}</span></li>
                    ))}
                  </ul>
                  <Button type="button" variant="pass" aria-pressed={selected === pass} onClick={() => setSelected(pass)} className="mt-6 h-auto py-3 w-full whitespace-normal">
                    {selected === pass ? <CircleCheck /> : <Circle />}{selected === pass ? t.selected : t.select}
                  </Button>
                </motion.div>
              ))}
            </div>
            <div className="mt-6 flex gap-3 border-t border-[var(--pz-line)] pt-6">
              <Compass className="h-5 w-5 pz-amber shrink-0 mt-1" />
              <div>
                <p className="font-semibold">{t.noteTitle}</p>
                <p className="mt-1 text-sm leading-relaxed pz-muted">{t.note}</p>
              </div>
            </div>
            <Button variant="passPrimary" onClick={continueToItinerary} className="btn-shine mt-7 h-auto min-h-12 w-full md:w-auto px-6 py-3 whitespace-normal">
              {t.seePlan}<ArrowRight />
            </Button>
          </motion.div>
        </section>
      )}
      <Disclaimer />
      <SiteFooter />
    </main>
  );
}
