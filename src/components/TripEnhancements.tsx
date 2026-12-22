import { lodgingNights } from "../../supabase/functions/_shared/trip-pricing";
import { paidStays } from "@/lib/spending";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Bike, Car, Bus, Check, CheckSquare, Copy, ExternalLink, MapPin, Plane, Square, Train, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AnimatedInr } from "@/components/AnimatedNumber";
import type { MockPlan, TripInput } from "@/lib/mock-plan";
import { plannerCopy, useLanguage } from "@/lib/language";
import {
  stayAvailable, adjustPlanBudget, defaultTripOptions, buildGroupSplitMessage,
  getPackingItems,
  readPackedSet,
  savePackedSet,
  STAY_LABELS,
  TRANSPORT_LABELS,
  type StayTier,
  type TransportMode,
} from "@/lib/trip-tools";

export function RouteModeStrip({ input }: { input: TripInput }) {
  const stops = [input.origin.trim() || "Origin", input.stopover.trim(), input.destination.trim()].filter(Boolean);
  const mapsRouteUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(input.origin || input.destination)}&destination=${encodeURIComponent(input.destination)}${input.stopover ? "&waypoints=" + encodeURIComponent(input.stopover) : ""}`;

  return (
    <div className="ticket liquid-glass p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Journey Route &amp; Transit</p>
        <div className="flex flex-wrap gap-2 text-xs">
          <a href={mapsRouteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 hover:border-primary hover:text-primary transition-colors">
            Maps <ExternalLink className="size-3" />
          </a>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3">
        {stops.map((stop, idx) => (
          <div key={`${stop}-${idx}`} className="flex items-center gap-2 sm:gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-secondary px-3 py-1.5 text-sm font-semibold">
              <MapPin className="size-3.5 text-primary" />
              <span>{stop}</span>
            </div>
            {idx < stops.length - 1 && (
              <motion.span
                initial={{ scaleX: 0.4, opacity: 0.4 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: idx * 0.12 }}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground"
              >
                <span className="h-0.5 w-5 sm:w-8 rounded-full bg-primary/60" />
                <span>→</span>
              </motion.span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function BudgetAdjusterAndSplit({
  input,
  plan,
  total,
  transport,
  stay,
  explicit,
  onTransportChange,
  onStayChange,
}: {
  input: TripInput;
  plan: MockPlan;
  total: number;
  transport: TransportMode;
  stay: StayTier;
  explicit: boolean;
  onTransportChange: (t: TransportMode) => void;
  onStayChange: (s: StayTier) => void;
}) {
  const [within, setWithin] = useState(input.style === "Very Tight Budget");
  const cheapest = defaultTripOptions(plan, "Budget");
  const bestMode = explicit || transport === "custom" || transport === "bike" || transport === "car" ? transport : cheapest.transport;
  const bestStay = stay === "friends" ? stay : cheapest.stay;
  const saving = total - adjustPlanBudget(plan, bestMode, bestStay).total;
  const [copiedSplit, setCopiedSplit] = useState(false);
  const { t, language } = useLanguage();
  const labels = plannerCopy[language];
  const mixed = plan.routes?.train?.includes("🚌");
  const choices = mixed ? { ...labels.choices, train: labels.mixedMode } : labels.choices;
  const price = (key: TransportMode | StayTier) => {
    if (key === "custom") return "₹" + plan.customFare?.toLocaleString("en-IN");
    const amount = key === "route" || key === "train" || key === "hotel"
      ? plan.expenses.find(e => e.key === (key !== "hotel" ? "transport" : "stays"))?.amount
      : plan.options?.[key];
    return amount == null ? "" : "₹" + amount.toLocaleString("en-IN");
  };
  const perPerson = Math.round(total / Math.max(1, input.travellers));

  const transportIcons: Record<TransportMode, typeof Train> = {
    custom: MapPin,
    train: Train,
    route: MapPin,
    bus: Bus,
    flight: Plane,
    car: Car,
    bike: Bike,
  };

  async function copySplit() {
    try {
      await navigator.clipboard.writeText(buildGroupSplitMessage(input, total, transport, stay, choices[transport]));
      setCopiedSplit(true);
      toast.success("Group split copied for WhatsApp!");
      setTimeout(() => setCopiedSplit(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }

  return (
    <div className="ticket liquid-glass p-5 md:p-6 grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="hidden-phone font-display text-xl">{labels.compare}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {labels.estimateNote}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-primary/40 bg-secondary px-4 py-2">
          <Users className="size-4 text-primary" />
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              {t.perPerson} ({input.travellers})
            </p>
            <p className="font-display text-xl text-primary">
              <AnimatedInr value={perPerson} />
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-2 text-sm">
        {(input.style === "Budget" || input.style === "Very Tight Budget") &&
          transport === cheapest.transport && stay === cheapest.stay && input.days > 1 && (
            <p className="text-primary" data-lowest-estimate>
              {labels.lowestEstimate} · {choices[transport]} + {labels.choices[stay]}
            </p>
          )}
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={within} onChange={e => setWithin(e.target.checked)} />
          {labels.filterBudget}
        </label>
        {within && total > input.budget && <p className="text-amber-200">{labels.aboveFilter}</p>}
        {saving > 0 ? <button type="button" className="text-left text-primary underline"
          onClick={() => { onTransportChange(bestMode); onStayChange(bestStay); }}>
          {labels.saveBy} ₹{saving.toLocaleString("en-IN")} · {choices[bestMode]}{input.days > 1 && " + " + labels.choices[bestStay]}
        </button> : total > input.budget && <p>{labels.suggestCut}</p>}
      </div>
      <div className="grid gap-5">
        <div>
          <p className="field-label">{labels.modes} · {labels.group}</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TRANSPORT_LABELS) as TransportMode[]).map((mode) => {
              if (!plan.routes?.[mode] || (explicit && (transport === "train" || transport === "bus") && mode === "flight")) return null;
              const Icon = transportIcons[mode];
              const active = transport === mode;
              if (within && !active && adjustPlanBudget(plan, mode, stay).total > input.budget) return null;
              return (
                <button
                  key={mode}
                  aria-pressed={active}
                  type="button"
                  onClick={() => onTransportChange(mode)}
                  className={`relative isolate inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${
                    active ? "border-primary text-primary-foreground" : "border-border hover:bg-secondary"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="transport-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 28 }}
                      className="absolute inset-0 -z-10 rounded-full bg-primary"
                    />
                  )}
                  <Icon className="size-3.5" />
                  <span>{choices[mode]} · {price(mode)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-1 text-sm" aria-live="polite">
          <p className="font-medium text-primary">{plan.routes?.[transport]}</p>
          <p className="text-muted-foreground">{transport === "bus" && explicit ? labels.landHint : !plan.routes?.train ? labels.noTrain : transport === "train" ? (mixed ? labels.mixedNote : plan.pricing?.trainNights ? labels.checkTrains : labels.railNote) : ""}</p>
          {(transport === "bus" || (mixed && transport === "train")) && /manali|dharamshala|मनाली|धर्मशाला/i.test(plan.route.join(" ")) &&
            <a className="underline" href="https://online.hrtchp.com/oprs-web/" target="_blank" rel="noreferrer">HRTC ↗</a>}
          {transport === "train" && (
            <div className="flex flex-wrap gap-3">
              <a className="underline" href="https://www.irctc.co.in/nget/train-search" target="_blank" rel="noreferrer">IRCTC ↗</a>
              <a className="underline" href="https://rb.indianrailways.gov.in/uploads/directorate/coaching/TAG_2026/Train_Name_Index.pdf" target="_blank" rel="noreferrer">Indian Railways · 2026 PDF ↗</a>
            </div>
          )}
        </div>
        {input.days === 1 ? <p className="text-sm">{labels.overnight}</p> : <div>
          <p className="field-label">{labels.stays} · {labels.group} · {lodgingNights(plan.pricing, input.days)} {labels.spending.nights}</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(STAY_LABELS) as StayTier[]).map((tier) => {
              if (tier === "friends" || !stayAvailable(plan, tier)) return null;
              const active = stay === tier;
              if (within && !active && adjustPlanBudget(plan, transport, tier).total > input.budget) return null;
              return (
                <button
                  key={tier}
                  aria-pressed={active}
                  type="button"
                  onClick={() => onStayChange(tier)}
                  className={`relative isolate inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${
                    active ? "border-primary text-primary-foreground" : "border-border hover:bg-secondary"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="stay-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 28 }}
                      className="absolute inset-0 -z-10 rounded-full bg-primary"
                    />
                  )}
                  <span>{labels.choices[tier]} · {price(tier)}</span>
                </button>
              );
            })}
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={stay === "friends"}
              onChange={event => onStayChange(event.target.checked ? "friends" : defaultTripOptions(plan, input.style).stay)} />
            {labels.lodging.hosted}
          </label>
          {within && paidStays.some(tier => tier !== stay && stayAvailable(plan, tier) &&
            adjustPlanBudget(plan, transport, tier).total > input.budget) && (
            <button type="button" className="mt-2 text-left text-sm text-primary underline" onClick={() => setWithin(false)}>
              {labels.lodging.more}
            </button>
          )}
        </div>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-sm">
          {labels.group} <strong className="font-display text-lg"><AnimatedInr value={total} /></strong>
        </p>
        <Button type="button" size="sm" variant="outline" onClick={() => void copySplit()}>
          {copiedSplit ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />}
          {copiedSplit ? labels.copied : labels.split}
        </Button>
      </div>
    </div>
  );
}

export function PackingChecklist({ destination }: { destination: string }) {
  const items = getPackingItems(destination);
  const [packed, setPacked] = useState<string[]>([]);

  useEffect(() => {
    setPacked(readPackedSet(destination));
  }, [destination]);

  function toggle(item: string) {
    const next = packed.includes(item) ? packed.filter((x) => x !== item) : [...packed, item];
    setPacked(next);
    savePackedSet(destination, next);
  }

  return (
    <div className="ticket p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title mb-0">Packing checklist</h2>
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-mono">
          {packed.length}/{items.length} packed
        </span>
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const checked = packed.includes(item);
          return (
            <li key={item}>
              <button
                type="button"
                onClick={() => toggle(item)}
                className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                  checked ? "border-primary/50 bg-primary/10 text-muted-foreground line-through" : "border-border hover:bg-secondary"
                }`}
              >
                {checked ? <CheckSquare className="size-4 shrink-0 text-primary" /> : <Square className="size-4 shrink-0 text-muted-foreground" />}
                <span>{item}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
