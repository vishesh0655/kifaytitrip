import { PhoneSection } from "@/components/PhoneSection";
import { Spending } from "@/components/Spending";
import { withRates, spendingRows } from "@/lib/spending";
import type { Pricing } from "../../supabase/functions/_shared/trip-pricing";
import { TravelChecks } from "@/components/TravelChecks";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useState } from "react";
import { motion } from "motion/react";
import { Minus, Plus, Sparkles, Copy, Pencil, Share2, Check, Lock, History } from "lucide-react";
import { toast } from "sonner";
import { UnlockCheckout } from "@/components/UnlockCheckout";
import { AnimatedInr } from "@/components/AnimatedNumber";
import { Magnetic } from "@/components/Magnetic";
import { StaySuggestions } from "@/components/StaySuggestions";
import { RouteTimeline } from "@/components/RouteTimeline";
import { BudgetAdjusterAndSplit, PackingChecklist, RouteModeStrip } from "@/components/TripEnhancements";
import { PDF_UPGRADE_PRICE, type Grant, UNLOCK_PRICES, type UnlockPlan } from "@/lib/trip-unlock";
import { forgetOpenTrip, openTripOnReload, restorePurchase, tripsWithOrders } from "@/lib/checkout";
import { DailySchedule } from "@/components/DailySchedule";
import { adjustPlanBudget, defaultTripOptions, stayAvailable, clearRecentTrips, readRecentTrips, saveRecentTrip, type StayTier, type TransportMode } from "@/lib/trip-tools";
import { SiteHeader } from "@/components/SiteHeader";
import { Disclaimer } from "@/components/Disclaimer";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { TRAVEL_STYLES, whatsappSummary, type MockPlan, type Scope, type TravelStyle, type TripInput } from "@/lib/mock-plan";
import { plannerSearch } from "@/lib/planner-search";
import { generateTripPlan, prepareItinerary, PlanWithheld, UnknownPlace } from "@/lib/trip-planner";
import { plannerCopy, useLanguage } from "@/lib/language";

export const Route = createFileRoute("/planner")({
  validateSearch: plannerSearch,
  head: () => ({
    meta: [
      { title: "Trip Planner — Kifayati Trip" },
      { name: "description", content: "Tell Kifayati Trip your destination, days, travellers and budget to get the route, day-by-day plan and expense breakdown instantly." },
      { property: "og:title", content: "Trip Planner — Kifayati Trip" },
      { property: "og:description", content: "Route, day-wise plan and every rupee — instantly." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Planner,
});

const inr = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN");

function FareInput({ value, change }: { value: string; change: (value: string) => void }) {
  const { language } = useLanguage();
  const labels = plannerCopy[language];
  return <label className="grid gap-2 text-sm">
    {labels.ownFare}
    <input className="field" inputMode="numeric" type="text" value={value} placeholder="₹"
      onChange={e => {
        const raw = e.target.value.replace(/[,₹\s]/g, "");
        if (/^\d{0,9}$/.test(raw) && Number(raw) <= 100000000) change(raw);
      }} />
    <span className="text-xs text-muted-foreground">{labels.fareHint}</span>
  </label>;
}

function reviewMessage(error: PlanWithheld, labels: (typeof plannerCopy)[keyof typeof plannerCopy]) {
  if (error.reason === "prices") return labels.priceIssue;
  if (error.reason === "schedule") return labels.timeIssue;
  if (error.reason === "transport" || error.reason === "preferences") return labels.modeIssue;
  return labels.withheld;
}

type LandChoice = "" | "bus" | "train";

function Planner() {
  const { language, t } = useLanguage();
  const labels = plannerCopy[language];
  const [suggestions, setSuggestions] = useState<Record<string, string[]>>({});
  const [preferred, setPreferred] = useState<LandChoice>("");
  const [fare, setFare] = useState("");
  const [notes, setNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const search = Route.useSearch();
  const [form, setForm] = useState({ scope: "place" as Scope, destination: search.destination, origin: "", stopover: "", days: String(search.days), travellers: "2", budget: "40000", style: "Comfort" as TravelStyle });
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    if (Object.keys(errors).length && Object.values(errors).every(Boolean)) {
      const field = document.querySelector<HTMLElement>('.trip-form [aria-invalid="true"]');
      field?.focus({ preventScroll: true });
      (field ?? document.querySelector(".trip-form [role=alert]"))?.scrollIntoView({ block: "center" });
    }
  }, [errors]);
  const [result, setResult] = useState<{ input: TripInput; plan: MockPlan; restored: Grant | undefined } | null>(null);
  const [recentTrips, setRecentTrips] = useState<TripInput[]>([]);
  const [orders, setOrders] = useState<TripInput[]>([]);
  const [retryTrip, setRetryTrip] = useState<TripInput | null>(null);
  useEffect(() => {
    let active = true;
    if (!result) void tripsWithOrders(recentTrips).then(trips => { if (active) setOrders(trips); });
    return () => { active = false; };
  }, [recentTrips, result]);
  const set = (k: keyof typeof form, v: string) => {
    setForm(f => ({ ...f, [k]: v }));
    if (k === "scope") setSuggestions({});
    else setSuggestions(prev => ({ ...prev, [k]: [] }));
    setErrors(prev => ({ ...prev, [k]: "" }));
  };

  const reopenAfterReload = useEffectEvent((trip: TripInput) => loadRecent(trip));
  useEffect(() => {
    const trips = readRecentTrips();
    setRecentTrips(trips);
    let active = true;
    void openTripOnReload(trips).then(trip => { if (active && trip) reopenAfterReload(trip); });
    return () => { active = false; };
  }, []);

  function loadRecent(trip: TripInput) {
    setForm({
      scope: trip.scope,
      destination: trip.destination,
      origin: trip.origin,
      stopover: trip.stopover,
      days: String(trip.days),
      travellers: String(trip.travellers),
      budget: String(trip.budget),
      style: trip.style,
    });
    setFare("");
    setNotes("");
    setPreferred("");
    void generate(trip, "", "", "");
  }

  async function generate(input: TripInput, amount = fare, request = notes, mode = preferred) {
    if (generating) return;
    const shortNames = (["origin", "destination", "stopover"] as const).filter(field =>
      !(field === "stopover" && !input.stopover) && (input[field].match(/\p{L}/gu)?.length ?? 0) < 2
    );
    if (shortNames.length) {
      setErrors(Object.fromEntries(shortNames.map(field => [field, plannerCopy[language].invalidPlace])));
      return;
    }
    setErrors({});
    setRetryTrip(null);
    setSuggestions({});
    setGenerating(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    let restored: Grant | undefined;
    try {
      restored = await restorePurchase(input);
    } catch {
      setErrors({ route: labels.checkout.recovery });
      setRetryTrip(input);
      setGenerating(false);
      return;
    }
    try {
      const plan = await generateTripPlan(input, language, restored, mode || amount || request.trim() ? {
        ...(mode ? { transport: mode } : amount ? { transport: "custom" as const } : {}),
        ...(amount ? { customFare: Number(amount) } : {}), notes: request.trim(),
      } : undefined, !!restored && !mode && !amount && !request.trim());
      setRecentTrips(saveRecentTrip(input));
      setResult({ input, plan, restored });
    } catch (error) {
      if (restored) {
        setRetryTrip(input);
        setErrors({ route: labels.verifiedRetry + (error instanceof PlanWithheld ? " " + reviewMessage(error, labels) : "") });
      } else if (error instanceof UnknownPlace) {
        setSuggestions(error.suggestions);
        setErrors(Object.fromEntries(error.fields.map(field => [field, plannerCopy[language].invalidPlace])));
      } else {
        setErrors({ route: error instanceof PlanWithheld ? reviewMessage(error, labels) : labels.lookupFailed });
      }
    } finally {
      setGenerating(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const err: Partial<Record<"destination" | "origin" | "days" | "travellers" | "budget", string>> = {};
    const days = Number(form.days), travellers = Number(form.travellers), budget = Number(form.budget);
    if (!form.destination.trim()) err.destination = labels.form.needDestination;
    if (!form.origin.trim()) err.origin = labels.form.needOrigin;
    if (!Number.isInteger(days) || days < 1 || days > 30) err.days = "Days must be 1–30.";
    if (!Number.isInteger(travellers) || travellers < 1 || travellers > 20) err.travellers = "Travellers must be 1–20.";
    if (!Number.isFinite(budget) || budget < 1 || !Number.isInteger(budget)) err.budget = labels.budgetError;
    setErrors(err);
    if (Object.keys(err).length) return;
    const input: TripInput = { ...form, destination: form.destination.trim().slice(0, 100), origin: form.origin.trim().slice(0, 100), stopover: form.stopover.trim().slice(0, 100), days, travellers, budget };
    void generate(input);
  }

  const Err = ({ k }: { k: string }) => errors[k] ? <div role="alert" className="mt-2 text-sm text-rose-200">
    {errors[k]}
    {suggestions[k]?.length ? <div className="mt-2 flex flex-wrap gap-2 text-foreground">
      <span className="w-full">{labels.pickPlace}</span>
      {suggestions[k]?.map(place => <button key={place} type="button" className="rounded-xl border border-primary/50 px-3 py-2 text-left"
        onClick={() => set(k as keyof typeof form, place)}>{place}</button>)}
    </div> : null}
  </div> : null;

  return (
    <main className="planner-page min-h-screen">
      <SiteHeader />
      <section className="mx-auto max-w-3xl px-5 pt-10 pb-14">
        {generating ? (
          <div role="status" className="ticket p-8 text-center">
            <p className="font-display text-2xl">{t.loading}</p>
            <p className="mt-3 text-muted-foreground">{plannerCopy[language].intro}</p>
          </div>
        ) : !result ? (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="chip hidden-phone">{t.tripPlanner}</span>
            <h1 className="mt-6 font-display text-5xl md:text-6xl leading-[0.95]">{plannerCopy[language].heading}</h1>
            <p className="hidden-phone mt-4 text-muted-foreground text-lg">{plannerCopy[language].intro}</p>
            {(retryTrip || orders.length > 0) && (
              <div className="ticket mt-5 grid gap-2 p-4">
                <h2 className="font-display text-lg">{labels.schedule.restore}</h2>
                {retryTrip && <p role="alert" className="text-sm">{errors["route"]}</p>}
                {(retryTrip ? [retryTrip] : orders).map((trip, i) =>
                  <Button key={i} type="button" variant="outline" onClick={() => loadRecent(trip)}
                    className="h-auto min-h-12 justify-start whitespace-normal text-left">
                    <History /><span>{[trip.origin, trip.stopover, trip.destination].filter(Boolean).join(" → ")} · {trip.days} {labels.form.days}
                      <span className="block text-xs text-muted-foreground">{trip.travellers} {labels.spending.people} · {inr(trip.budget)} · {trip.style}</span>
                    </span>
                  </Button>)}
              </div>
            )}
            {recentTrips.length > 0 && (
              <PhoneSection title={labels.form.recent}>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="hidden-phone inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                  <History className="size-3.5 text-primary" /> {labels.form.recent}
                </span>
                {recentTrips.map((trip, i) => (
                  <button
                    key={`${trip.destination}-${trip.origin}-${i}`}
                    type="button"
                    onClick={() => loadRecent(trip)}
                    className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium hover:border-primary hover:text-primary transition-colors"
                  >
                    {trip.origin} → {trip.destination} ({trip.days}d)
                  </button>
                ))}
                <button type="button" className="text-xs underline" onClick={() => {
                  clearRecentTrips();
                  setRecentTrips([]);
                }}>{labels.clearTrips}</button>
              </div>
              </PhoneSection>
            )}
            <form noValidate onSubmit={submit} className="trip-form ticket mt-8 p-5 md:p-8 grid gap-5">
              {!retryTrip && <Err k="route" />}
              <div role="radiogroup" aria-label={labels.form.scope}
                onKeyDown={event => {
                  const step = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 :
                    ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 0;
                  if (!step) return;
                  event.preventDefault();
                  const items = Array.from(event.currentTarget.querySelectorAll("button"));
                  const next = items[(items.indexOf(event.target as HTMLButtonElement) + step + items.length) % items.length];
                  next?.focus();
                  next?.click();
                }} className="flex gap-2">
                {(["place", "state", "country"] as Scope[]).map((s) => {
                  const active = form.scope === s;
                  return (
                    <button key={s} type="button" role="radio" tabIndex={active ? 0 : -1} aria-checked={active} onClick={() => set("scope", s)}
                      className={`relative flex-1 rounded-full border px-4 py-2 text-sm font-medium capitalize transition-colors ${active ? "border-primary text-primary-foreground" : "border-border hover:bg-secondary"}`}>
                      {active && (
                        <motion.span
                          layoutId="planner-scope-pill"
                          transition={{ type: "spring", stiffness: 380, damping: 28 }}
                          className="absolute inset-0 -z-10 rounded-full bg-primary"
                        />
                      )}
                      {labels.form[s]}
                    </button>
                  );
                })}
              </div>
              <div>
                <label htmlFor="destination" className="field-label">{form.scope === "place" ? labels.form.destination : labels.form[form.scope]}</label>
                <input id="destination" name="destination" enterKeyHint="next" autoCapitalize="words" aria-invalid={!!errors["destination"]} className="field" maxLength={100} value={form.destination} onChange={(e) => set("destination", e.target.value)} placeholder={form.scope === "place" ? "Manali" : form.scope === "state" ? "Rajasthan" : "Vietnam"} />
                <Err k="destination" />
                <p className="village-tip mt-2 text-sm text-muted-foreground">
                  {plannerCopy[language].villageTip}
                </p>
              </div>
              <div>
                  <label htmlFor="origin" className="field-label">{labels.form.from}</label>
                  <input id="origin" name="origin" enterKeyHint="next" autoCapitalize="words" aria-invalid={!!errors["origin"]} className="field" maxLength={100} value={form.origin} onChange={(e) => set("origin", e.target.value)} placeholder="Delhi" />
                  <Err k="origin" />
              </div>
              <div className="trip-numbers grid gap-5 sm:grid-cols-3" data-tight={form.style === "Very Tight Budget"}>
                {(["days", "travellers"] as const).map(key => {
                  const label = key === "days" ? labels.form.days : labels.form.people;
                  const max = key === "days" ? 30 : 20;
                  const count = Number(form[key]);
                  const step = (by: number) => set(key, String(Math.min(max, Math.max(1, Math.trunc(count) + by))));
                  return (
                    <div key={key}>
                      <label htmlFor={key} className="field-label">{label}</label>
                      <div className="count-field">
                        <button type="button" disabled={count <= 1} onClick={() => step(-1)}
                          aria-label={labels.form.less + " · " + label}><Minus size={17} /></button>
                        <input id={key} className="field" inputMode="numeric" type="number" min={1} max={max}
                          value={form[key]} aria-invalid={!!errors[key]} onChange={e => set(key, e.target.value)} />
                        <button type="button" disabled={count >= max} onClick={() => step(1)}
                          aria-label={labels.form.more + " · " + label}><Plus size={17} /></button>
                      </div>
                      <Err k={key} />
                    </div>
                  );
                })}
                <div>
                  <label htmlFor="budget" className="field-label">{labels.form.budget}</label>
                  <input id="budget" aria-invalid={!!errors["budget"]} className="field" inputMode="numeric" type="number" min={1} max={100000000} step={1} value={form.budget} onChange={(e) => set("budget", e.target.value)} />
                  <Err k="budget" />
                </div>
                <div className="trip-style">
                <label htmlFor="style" className="field-label">{labels.form.style}</label>
                <select id="style" className="field" value={form.style} onChange={(e) => set("style", e.target.value)}>
                  {TRAVEL_STYLES.map((s) => <option key={s} value={s}>{s === "Very Tight Budget" ? labels.tight : s}</option>)}
                </select>
                </div>
              </div>
              {form.style === "Very Tight Budget" && <p className="text-sm text-primary">{labels.tightHint}</p>}
              <label className="grid gap-2 text-sm">{labels.modes}
                <select id="preferred-mode" className="field" value={preferred} onChange={e => setPreferred(e.target.value as LandChoice)}>
                  <option value="">{labels.autoMode}</option>
                  <option value="bus">{labels.busOnly}</option>
                  <option value="train">{labels.railMode}</option>
                </select>
                {preferred && <span className="text-xs text-muted-foreground">{labels.landHint}</span>}
              </label>
              <PhoneSection title={labels.form.extra} initial={!!(form.stopover || fare || notes || errors["stopover"])} hint={form.stopover} requiredOpen={!!errors["stopover"]}>
                <div>
                  <label htmlFor="stopover" className="field-label">{labels.form.stop}</label>
                  <input id="stopover" autoCapitalize="words" aria-invalid={!!errors["stopover"]} className="field" maxLength={100} value={form.stopover} onChange={(e) => set("stopover", e.target.value)} placeholder="Chandigarh" />
                  <Err k="stopover" />
                </div>
              <FareInput value={fare} change={setFare} />
              <label className="grid gap-2 text-sm">{labels.otherPreferences}
                <textarea className="field h-auto py-3" rows={2} maxLength={300} value={notes}
                  onChange={e => setNotes(e.target.value)} placeholder={labels.preferencesExample} />
              </label>
              </PhoneSection>
              <Magnetic className="w-full">
                <Button type="submit" className="btn-shine h-auto min-h-12 w-full py-3 text-base">{t.generate}</Button>
              </Magnetic>
            </form>
          </motion.div>
        ) : (
          <Result {...result} preferred={preferred} fare={fare} setFare={setFare} notes={notes} setNotes={setNotes} onEdit={() => { forgetOpenTrip(); setResult(null); window.scrollTo(0, 0); }} />
        )}
      </section>
      <Disclaimer />
      <SiteFooter />
    </main>
  );
}

function Result({ input, plan: preview, restored, onEdit, fare, setFare, notes, setNotes, preferred }: { restored: Grant | undefined; preferred: LandChoice; fare: string; setFare: (s: string) => void; notes: string; setNotes: (s: string) => void; input: TripInput; plan: MockPlan; onEdit: () => void }) {
  const { language, t } = useLanguage();
  const [chosenTransport, setTransport] = useState<TransportMode | undefined>(fare ? "custom" : preferred || undefined);
  const [chosenStay, setStay] = useState<StayTier>();
  const labels = plannerCopy[language];
  const [original, setPlan] = useState(preview);
  const [edits, setEdits] = useState<Partial<Pricing>>({});
  const plan = withRates(original, input, edits);
  if (fare !== "") {
    plan.customFare = Number(fare);
    plan.routes = { ...plan.routes, custom: (preferred && plan.routes?.[preferred]) || labels.choices.custom };
  }
  const [grant, setGrant] = useState<Grant | null>(restored ?? null);
  const [passportCountry, setPassportCountry] = useState("");
  const [month, setMonth] = useState("");
  const [updating, setUpdating] = useState(false);
  const [pendingGrant, setPendingGrant] = useState<Grant | null>(null);
  useEffect(() => {
    if (!grant && !pendingGrant) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(pendingGrant ? "retry-itinerary" : "paid-itinerary");
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [grant, pendingGrant]);
  const [failure, setFailure] = useState("");
  const defaults = defaultTripOptions(original, input.style);
  const transport = chosenTransport && plan.routes?.[chosenTransport] ? chosenTransport : defaults.transport;
  const stay = chosenStay && stayAvailable(plan, chosenStay) ? chosenStay : defaults.stay;
  const adjusted = adjustPlanBudget(plan, transport, stay);
  const perDay = Math.round(adjusted.total / input.days);
  const choices = plan.routes?.train?.includes("🚌") ? { ...labels.choices, train: labels.mixedMode } : labels.choices;
  const rows = plan.pricing ? spendingRows(plan.pricing, input, transport, stay, labels.spending, choices, plan.customFare) : [];
  const expenses = rows.length ? [...rows, { key: "buffer", label: labels.spending.buffer, amount: adjusted.buffer }] : adjusted.expenses;
  const preferences = { transport: transport === "custom" && preferred ? preferred : transport, ...(transport === "custom" ? { customFare: Number(fare) } : {}), ...(month ? { month } : {}), passportCountry: passportCountry.trim(), ...(input.days > 1 ? { stay } : {}), notes: notes.trim() };
  const selection = JSON.stringify(preferences);
  const [applied, setApplied] = useState(selection);
  const [modeChanged, setModeChanged] = useState(false);
  const stale = applied !== selection || !!pendingGrant || modeChanged;
  async function updateItinerary() {
    setUpdating(true);
    setFailure("");
    try {
      const next = await generateTripPlan(input, language, pendingGrant ?? grant ?? undefined, preferences, false, !!pendingGrant && selection === applied);
      if (pendingGrant) {
        setGrant(pendingGrant);
        setPendingGrant(null);
      }
      setPlan(next);
      setTransport(transport);
      setStay(stay);
      setModeChanged(false);
      setApplied(selection);
    } catch (error) {
      setFailure(error instanceof PlanWithheld ? reviewMessage(error, labels) : labels.refreshError);
    } finally {
      setUpdating(false);
    }
  }
  async function unlock(proof: Grant) {
    if (!grant) {
      try {
        const next = await generateTripPlan(input, language, proof, preferences, false, true);
        setPlan(next);
      } catch (error) {
        setFailure(error instanceof PlanWithheld ? reviewMessage(error, labels) : labels.verifiedRetry);
        setPendingGrant(proof);
        return;
      }
      setTransport(transport);
      setStay(stay);
      setModeChanged(false);
      setApplied(selection);
      setFailure("");
    }
    setGrant(proof);
  }
  const ratio = Math.min(adjusted.total / input.budget, 1.5);
  const over = adjusted.total > input.budget;
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="trip-result grid gap-8"
    >
      <div className="ticket p-5 md:p-7">
        <p role="status" className="text-sm text-primary">{pendingGrant ? labels.verifiedRetry : plan.summary ? labels.generated : labels.previewOnly}</p>
        {pendingGrant && <Button id="retry-itinerary" className="mt-3 scroll-mt-44" disabled={updating} onClick={updateItinerary}>
          {updating ? labels.refreshingTrip : labels.schedule.retry}
        </Button>}
        {!stale && plan.summary && <p className="mt-3 text-sm leading-relaxed">{plan.summary}</p>}
        <h1 className="mt-2 font-display text-3xl md:text-4xl leading-tight">{plan.route.join(" → ")}</h1>
        {transport === "train" && !!plan.pricing?.trainNights && plan.checks && (
          <div className="mt-4 grid gap-2 rounded-2xl border border-primary/30 bg-secondary/60 p-4 text-sm leading-relaxed">
            <p>{plan.checks.access}</p>
            <a className="text-primary underline" href="https://www.irctc.co.in/nget/train-search" target="_blank" rel="noreferrer">{labels.checkTrains}</a>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          {[`${input.days} Days`, `${input.travellers} Travellers`, input.style].map((b) => (
            <span key={b} className="rounded-full border border-border bg-secondary px-3 py-1">{b}</span>
          ))}
        </div>
        <div className="mt-6">
          <div className="flex justify-between text-sm">
            <span>Estimated <strong><AnimatedInr value={adjusted.total} /></strong></span>
            <span className="text-muted-foreground">Your budget {inr(input.budget)}</span>
          </div>
          <div className="mt-2 h-3 rounded-full bg-secondary overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-700 ${over ? "bg-destructive" : "bg-primary"}`} style={{ width: `${(ratio / 1.5) * 100}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Includes 12% contingency/local buffer · {over ? `${inr(adjusted.total - input.budget)} over budget` : `${inr(input.budget - adjusted.total)} under budget`}</p>
        </div>
      </div>

      <fieldset disabled={updating} aria-busy={updating} className="min-w-0">
      <Unlockable stale={stale} grant={grant} unlock={unlock} input={input} prepare={() => prepareItinerary(input, language, preferences)}
        plan={{ ...plan, ...adjusted, expenses, perDay, dayList: plan.dayList.map(d => ({ ...d, spend: perDay })) }} onEdit={onEdit}>
        <PhoneSection title={labels.compare} hint={[choices[transport], input.days > 1 && choices[stay]].filter(Boolean).join(" · ")}>
        <div className="ticket liquid-glass p-5">
          <FareInput value={fare} change={v => { setFare(v); setTransport(v ? "custom" : preferred || undefined); }} />
        </div>
        <BudgetAdjusterAndSplit
          input={input}
          plan={plan}
          total={adjusted.total}
          explicit={!!chosenTransport}
          transport={transport}
          stay={stay}
          onTransportChange={mode => { if (!chosenTransport && mode === transport) setModeChanged(true); setTransport(mode); }}
          onStayChange={setStay}
        />
        </PhoneSection>
        {plan.pricing && <PhoneSection title={labels.spending.title} hint={inr(adjusted.total / input.travellers) + " · " + t.perPerson}><Spending p={plan.pricing} mode={transport} stay={stay} days={input.days}
          rows={rows} base={adjusted.base} buffer={adjusted.buffer}
          onEdit={(key, value) => setEdits(prev => ({ ...prev, [key]: value }))} reset={() => setEdits({})} /></PhoneSection>}
        <PhoneSection title={labels.form.preferences}>
        <div className="ticket liquid-glass grid gap-3 p-5 md:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid min-w-0 gap-2 text-sm">{labels.passport}
              <input className="field" maxLength={60} value={passportCountry} autoComplete="off"
                onChange={event => setPassportCountry(event.target.value.replace(/[^\p{L}\p{M} .()-]/gu, ""))} />
            </label>
            <label className="grid min-w-0 gap-2 text-sm">{labels.month}
              <input type="month" className="field min-w-0" value={month} onChange={event => setMonth(event.target.value)} />
            </label>
          </div>
          <label htmlFor="trip-notes" className="font-display text-xl">{labels.otherPreferences}</label>
          <textarea id="trip-notes" rows={3} maxLength={300} className="field h-auto resize-y py-3"
            value={notes} onChange={event => setNotes(event.target.value)}
            placeholder={labels.preferencesExample} aria-describedby="update-hint" />
          <p id="update-hint" className="text-sm text-muted-foreground">{labels.refreshHint}</p>
        </div>
        </PhoneSection>
        <div className="trip-update grid gap-3" data-stale={stale}>
          <Button type="button" className="btn-shine min-h-11" onClick={updateItinerary}
            disabled={updating || !stale}>
            <Sparkles />{updating ? labels.refreshingTrip : labels.refreshTrip}
          </Button>
          {stale && failure && <p role="alert" className="text-sm text-rose-200">{failure}</p>}
          {stale && <p role="status" className="text-sm text-amber-200">{pendingGrant ? labels.verifiedRetry : labels.changed}</p>}
        </div>
        {!stale && plan.checks && <PhoneSection title={labels.beforeTravel} hint={labels.permits}><TravelChecks checks={plan.checks} context={[...plan.route, ...plan.dayList.map(day => day.title)].join(" ")} /></PhoneSection>}
        {!stale && grant && <RouteModeStrip input={input} />}
      </Unlockable>
      </fieldset>
    </motion.div>
  );
}

type Day = MockPlan["dayList"][number];
const mapLink = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

function DayCard({ d, where }: { d: Day; where: string }) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min((d.day - 1) * 0.06, 0.35), ease: [0.16, 1, 0.3, 1] }}
      className="ticket p-5 flex gap-4"
    >
      <div className="day-badge">{d.day}</div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-lg">{d.title}</h3>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-mono">~{inr(d.spend)}/day</span>
        </div>
        <ul className="mt-3 grid gap-1 text-sm">
          <li><strong>🌅 Morning:</strong> {d.morning}</li>
          <li><strong>☀️ Afternoon:</strong> {d.afternoon}</li>
          {d.evening && <li><strong>🌙 Evening:</strong> {d.evening}</li>}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          {d.tip && <span className="inline-block rounded-full border border-primary/40 px-3 py-1 text-xs text-primary">💡 {d.tip}</span>}
          <a className="unlock-link text-xs underline" href={mapLink(where)} target="_blank" rel="noopener noreferrer">📍 Open in Maps</a>
        </div>
      </div>
    </motion.li>
  );
}

function printPdf(input: TripInput, plan: MockPlan) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const where = plan.route[plan.route.length - 1] ?? input.destination;
  const html = `<!doctype html><html><head><title>Kifayati Trip – ${esc(plan.route.join(" → "))}</title><style>body{font-family:system-ui,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#111}h1{margin:0 0 4px}table{width:100%;border-collapse:collapse;margin:12px 0}td{border-bottom:1px solid #ddd;padding:6px}td:last-child{text-align:right}.day{border:1px solid #ddd;border-radius:8px;padding:10px 14px;margin:10px 0}a{color:#0a6}</style></head><body>
<h1>${esc(plan.route.join(" → "))}</h1><p>${input.days} days · ${input.travellers} travellers · ${esc(input.style)}</p>
<h2>Travel costs</h2><table>${plan.expenses.map((e) => `<tr><td>${esc(e.label)}</td><td>${inr(e.amount)}</td></tr>`).join("")}<tr><td><b>Total</b></td><td><b>${inr(plan.total)}</b></td></tr></table>
<p>${esc(plan.checks ? [plan.checks.access, plan.checks.permits, plan.checks.seasonal].join(" ") : "")}</p>
<h2>Itinerary</h2><p>Suggested local times. Confirm departures and opening hours.</p>${plan.dayList.map(d => `<div class="day"><b>Day ${d.day} · ${esc(d.title)}</b>
${d.stops?.map(s => `<p>${esc(s.time)} · <a href="${mapLink(s.place)}">${esc(s.place)}</a> — ${esc(s.activity)}</p>`).join("") ?? [d.morning, d.afternoon, d.evening].map(esc).join("<br>")}
<p>Food · ${esc(d.meal ?? "")}<br>${d.day === input.days ? "Trip ends" : "Overnight"} · ${esc(d.stay ?? "")}<br>Tip · ${esc(d.tip)}</p></div>`).join("")}
<h2>Local food spots</h2><ul>${(plan.food ?? []).map((f) => `<li>${esc(f)} – <a href="${mapLink(`${f} ${where}`)}">Map</a></li>`).join("")}</ul>
<script>window.onload=()=>window.print()</script></body></html>`;
  const w = window.open("", "_blank");
  if (!w) return;
  w.opener = null;
  w.document.write(html);
  w.document.close();
}

function Unlockable({ input, plan, onEdit, children, grant, unlock, stale, prepare }: {
  stale: boolean;
  prepare: () => Promise<void>;
  grant: Grant | null;
  unlock: (grant: Grant) => Promise<void>;
  input: TripInput;
  plan: MockPlan;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  const { language } = useLanguage();
  const labels = plannerCopy[language];
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(whatsappSummary(input, plan));
    } catch {
      return share();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function share() {
    const text = whatsappSummary(input, plan);
    if (navigator.share) {
      try { await navigator.share({ title: "My Kifayati Trip plan", text }); return; } catch (error) { if (error instanceof Error && error.name === "AbortError") return; }
    }
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url; a.download = "kifayati-trip-plan.txt"; a.click();
    URL.revokeObjectURL(url);
  }

  const where = input.destination;
  const unlocked = grant?.tier;
  const [checkout, setCheckout] = useState<{ plan: UnlockPlan; amount: number } | null>(null);


  const open = (p: UnlockPlan) => setCheckout({ plan: p, amount: UNLOCK_PRICES[p] });
  async function verified(proof: Grant) {
    if (!checkout) throw new Error("Unexpected checkout");
    await unlock(proof);
    setCheckout(null);

  }


  if (stale) return <div className="unlock-zone grid gap-8">{children}
    {grant && <><p role="status">{labels.schedule.previous}</p><DailySchedule days={plan.dayList} /></>}
    <Button variant="outline" onClick={onEdit}>{labels.edit}</Button></div>;
  return (
    <div className="unlock-zone grid gap-8">
      {unlocked && <DailySchedule days={plan.dayList} />}
      {children}
      {!unlocked && <div>
        <h2 className="section-title">
          {input.days === 1 ? labels.halfDay : labels.previewDays
            .replace("{shown}", String(plan.dayList.length)).replace("{total}", String(input.days))}
        </h2>
        <RouteTimeline>{plan.dayList.map((d) => <DayCard key={d.day} d={d} where={where} />)}</RouteTimeline>
      </div>}
      {input.days > 1 && <PhoneSection title={labels.lodging.title}><StaySuggestions input={input} /></PhoneSection>}
      {!unlocked && (
        <div className="unlock-bar p-5 md:p-6">
          <h2 className="font-display text-2xl md:text-3xl">{labels.unlock}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => open("starter")} className="unlock-plan p-4 text-left">
              <p className="font-semibold">{labels.full}</p>
              <p className="unlock-amount font-display text-3xl">{inr(UNLOCK_PRICES.starter)}</p>
              <p className="unlock-muted text-sm">{labels.details}</p>
            </button>
            <button type="button" onClick={() => open("vip")} className="unlock-plan unlock-plan-hot relative p-4 text-left">
              <span className="unlock-badge absolute -top-3 right-3 px-2 py-0.5 text-xs font-bold">VIP</span>
              <p className="font-semibold">{labels.vip}</p>
              <p className="unlock-amount font-display text-3xl">{inr(UNLOCK_PRICES.vip)}</p>
              <p className="unlock-muted text-sm">{labels.exports}</p>
            </button>
          </div>
        </div>
      )}

      {unlocked && (
        <div className="grid gap-8">
          <div>
            <h2 className="section-title">{labels.schedule.food}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {(plan.food ?? []).map((f) => (
                <li key={f} className="ticket p-4 text-sm flex justify-between gap-3">
                  <span>🍛 {f}</span>
                  <a className="unlock-link shrink-0 underline" href={mapLink(`${f} ${where}`)} target="_blank" rel="noopener noreferrer">Map</a>
                </li>
              ))}
            </ul>
          </div>
          <PackingChecklist destination={where} />
        </div>
      )}

      <div data-preview={!unlocked} className="result-actions sticky bottom-4 z-10 ticket p-3 flex flex-wrap gap-2 bg-background/95 backdrop-blur">
        {unlocked === "vip" ? (
          <>
            <Button onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? labels.copied : labels.copy}</Button>
            <Button variant="outline" onClick={share}><Share2 />{labels.share}</Button>
            <Button variant="outline" onClick={() => printPdf(input, plan)}>{labels.pdf}</Button>
          </>
        ) : unlocked === "starter" ? (
          <Button onClick={() => setCheckout({ plan: "vip", amount: PDF_UPGRADE_PRICE })}>
            <Share2 />{labels.upgrade} · {inr(PDF_UPGRADE_PRICE)}
          </Button>
        ) : (
          <>
            <Button onClick={() => open("starter")}><Lock />{labels.full} · {inr(UNLOCK_PRICES.starter)}</Button>
            <Button variant="outline" onClick={() => open("vip")}><Share2 />{labels.vip} · {inr(UNLOCK_PRICES.vip)}</Button>
          </>
        )}
        <Button variant="ghost" onClick={onEdit}><Pencil />{labels.edit}</Button>
      </div>

      <UnlockCheckout
        prepare={prepare}
        open={!!checkout}
        plan={checkout?.plan ?? null}
        amount={checkout?.amount ?? 0}
        input={input}
        previous={grant}
        upgrade={unlocked === "starter" && checkout?.plan === "vip"}
        onClose={() => setCheckout(null)}
        onVerified={verified}
      />
    </div>
  );
}
