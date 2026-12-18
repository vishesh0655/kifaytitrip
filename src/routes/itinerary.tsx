import { TravelChecks } from "@/components/TravelChecks";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { generateTripPlan, type Plan } from "@/lib/trip-planner";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { LockKeyhole, Printer, Share2, CreditCard } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { PASS_PRICES, passFeatures, type SelectedPlan } from "@/lib/trip-passes";
import { readSelectedTier, readTripDraft, type TripDraft } from "@/lib/trip-draft";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SiteHeader } from "@/components/SiteHeader";
import { AnimatedInr } from "@/components/AnimatedNumber";
import { RouteTimeline } from "@/components/RouteTimeline";
import { Disclaimer } from "@/components/Disclaimer";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/itinerary")({
  head: () => ({
    meta: [
      { title: "Your itinerary — Kifayati Trip" },
      { name: "description", content: "Your day-by-day itinerary, budget breakdown and travel tips from Kifayati Trip." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Your itinerary — Kifayati Trip" },
      { property: "og:description", content: "Your day-by-day itinerary and budget breakdown." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ItineraryPage,
});

const inr = (value: number) => "₹" + Math.round(value).toLocaleString("en-IN");
const passes: SelectedPlan[] = ["free", "solo", "gang"];

function ItineraryPage() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const started = useRef(false);
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const [tier, setTier] = useState<SelectedPlan>("free");
  const [ready, setReady] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutConfirmed, setCheckoutConfirmed] = useState(false);

  async function generate(d: TripDraft, confirmed: boolean) {
    setCheckoutConfirmed(confirmed);
    setLoading(true);
    setError(null);
    setPlan(null);
    try {
      const result = await generateTripPlan({
        scope: "place", destination: d.region, origin: "", stopover: "",
        days: d.days, travellers: 2, budget: d.budget, style: "Comfort",
      }, language);
      setPlan({
        checks: result.checks,
        summary: result.summary,
        bestDestinations: result.spots,
        itinerary: result.dayList.map(({ day, title, morning, afternoon, evening, stay }) => ({
          day, title, activities: [morning, afternoon, evening], stay,
        })),
        expenses: result.expenses.map(({ label, amount }) => ({ category: label, amount, note: "" })),
        total: result.total,
        tips: result.dayList.map((day) => day.tip),
      });
    } catch {
      setError(t.error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const saved = readTripDraft();
    if (!saved) {
      void navigate({ to: "/", replace: true });
      return;
    }
    const selected = readSelectedTier();
    setDraft(saved);
    setTier(selected);
    setReady(true);
    if (selected === "free") void generate(saved, false);
    else setCheckoutOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const features = passFeatures(tier, checkoutConfirmed && !!plan?.itinerary.length);
  const passName = t.names[passes.indexOf(tier)];
  const summary = plan && draft ? `${draft.region}: ${draft.days} days\n${plan.summary}\nTotal estimate: ${inr(plan.total)}\n${plan.itinerary.map((day) => `Day ${day.day}: ${day.title}`).join("\n")}` : "";

  return (
    <main className="min-h-screen trip-flow">
      <SiteHeader />
      <section className="mx-auto max-w-5xl px-5 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-primary">03 / {t.itinerary}</p>
          <div className="flex gap-3">
            <Button variant="outline" asChild><Link to="/plans">{t.change}</Link></Button>
            <Button variant="outline" asChild><Link to="/">{t.editTrip}</Link></Button>
          </div>
        </div>
        {ready && draft && (
          <h1 className="mt-3 font-display text-3xl md:text-4xl">{draft.region} · {passName}</h1>
        )}
        {loading && <p className="mt-8 text-muted-foreground">{t.loading}</p>}
        {error && <p role="alert" className="mt-6 text-destructive font-medium">{error}</p>}
        {plan && draft && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="trip-results mt-10 grid gap-8"
          >
            <TravelChecks checks={plan.checks} context={draft.region} />
            {checkoutConfirmed && <p className="text-sm text-muted-foreground">{t.previewBadge}</p>}
            {features.itinerary && <p className="text-lg leading-relaxed">{plan.summary}</p>}
            <div>
              <h3 className="section-title">{t.expenses}</h3>
              <div className="ticket divide-y divide-border">
                {plan.expenses.map((expense) => (
                  <div key={expense.category} className="flex justify-between gap-4 p-4">
                    <div>
                      <p className="font-medium">{expense.category}</p>
                      {features.itinerary && <p className="text-xs text-muted-foreground">{expense.note}</p>}
                    </div>
                    <p className="font-mono shrink-0">{inr(expense.amount)}</p>
                  </div>
                ))}
                <div className="flex justify-between p-4 bg-secondary">
                  <p className="font-display text-xl">{t.total}</p>
                  <p className="font-display text-xl"><AnimatedInr value={plan.total} /></p>
                </div>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{t.perPerson}: {inr(plan.total / 2)}</p>
            </div>
            <div>
              <h3 className="section-title">{t.spots}</h3>
              <div className="grid gap-4 md:grid-cols-3">
                {plan.bestDestinations.slice(0, features.spotLimit).map((destination, i) => (
                  <motion.div
                    key={destination.name}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                    whileHover={{ y: -4 }}
                    className="ticket p-5"
                  >
                    <h4 className="font-display text-2xl">{destination.name}</h4>
                    <p className="mt-2 text-sm text-muted-foreground">{destination.why}</p>
                    <p className="mt-3 text-xs text-primary">{t.bestTime}: {destination.bestTime}</p>
                  </motion.div>
                ))}
              </div>
            </div>
            {features.itinerary && (
              <div>
                <h3 className="section-title">{t.itinerary}</h3>
                <RouteTimeline>
                  {plan.itinerary.map((day, idx) => (
                    <motion.li
                      key={day.day}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, delay: Math.min(idx * 0.06, 0.35), ease: [0.16, 1, 0.3, 1] }}
                      className="ticket p-5 flex gap-4"
                    >
                      <div className="day-badge">{day.day}</div>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-lg">{day.title}</h4>
                        <ul className="mt-2 list-disc pl-5 text-sm space-y-1">
                          {day.activities.map((activity, index) => <li key={index}>{activity}</li>)}
                        </ul>
                        <p className="mt-3 text-sm text-muted-foreground">{features.stays ? t.stay : t.features[1]?.[2]}: {day.stay}</p>
                      </div>
                    </motion.li>
                  ))}
                </RouteTimeline>
              </div>
            )}
            {(!features.pdf || !features.stays) && (
              <div className="flex flex-wrap items-center gap-3">
                {!features.itinerary && <span className="locked-teaser"><LockKeyhole />{t.lockedRoute}</span>}
                {!features.pdf && <span className="locked-teaser"><LockKeyhole />{t.lockedPdf}</span>}
                {!features.stays && <span className="locked-teaser"><LockKeyhole />{t.lockedStays}</span>}
                <Button variant="outline" asChild><Link to="/plans">{t.unlock}</Link></Button>
              </div>
            )}
            {features.pdf && (
              <div className="result-actions flex flex-wrap gap-3">
                <Button className="btn-shine" onClick={() => window.print()}><Printer />{t.print}</Button>
                <Button variant="outline" asChild>
                  <a href={`https://wa.me/?text=${encodeURIComponent(summary)}`} target="_blank" rel="noopener noreferrer"><Share2 />{t.share}</a>
                </Button>
              </div>
            )}
            {features.itinerary && (
              <div>
                <h3 className="section-title">{t.tips}</h3>
                <ul className="space-y-2">{plan.tips.map((tip, index) => <li key={index} className="text-sm">• {tip}</li>)}</ul>
              </div>
            )}
          </motion.div>
        )}
      </section>
      <div className="mt-10"><Disclaimer /></div>
      <SiteFooter />
      <Dialog open={checkoutOpen} onOpenChange={(open) => { setCheckoutOpen(open); if (!open && !checkoutConfirmed) void navigate({ to: "/plans" }); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t.checkout}</DialogTitle>
            <DialogDescription>{t.checkoutNote}</DialogDescription>
          </DialogHeader>
          <div className="mock-payment flex flex-col items-center gap-3 py-5">
            <CreditCard className="h-12 w-12" />
            <span className="text-sm">{t.payment}</span>
          </div>
          <div className="flex justify-between gap-3 border-y py-4">
            <span>{passName}</span>
            <strong>{inr(PASS_PRICES[tier])}</strong>
          </div>
          <Button className="h-auto py-3 whitespace-normal" onClick={() => { setCheckoutOpen(false); if (draft) void generate(draft, true); }}>
            {t.preview}
          </Button>
          <Button variant="ghost" onClick={() => { setCheckoutOpen(false); void navigate({ to: "/plans" }); }}>{t.cancel}</Button>
        </DialogContent>
      </Dialog>
    </main>
  );
}
