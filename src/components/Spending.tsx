import { useState } from "react";
import type { Pricing } from "../../supabase/functions/_shared/trip-pricing";
import { plannerCopy, useLanguage } from "@/lib/language";
import { paidStays, type spendingRows } from "@/lib/spending";
import type { StayTier, TransportMode } from "@/lib/trip-tools";

const money = (amount: number) => "₹" + amount.toLocaleString("en-IN");
function Amount({ value, label, name, change }: {
  value: number; label: string; name: keyof Pricing; change: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string>();
  const count = name === "cars" || name === "bikes";
  const min = count || paidStays.some(key => key === name) || name.endsWith("Mileage") || name === "fuelPrice" ? 1 : 0;
  const max = count ? 20 : name.endsWith("Mileage") ? 200 : 1000000;
  return (
    <label className="grid content-end gap-1 text-xs text-muted-foreground">{label}
      <input type="number" inputMode={count ? "numeric" : "decimal"} step={count ? 1 : 0.01}
        min={min} max={max} value={draft ?? value} className="field min-w-0 text-foreground"
        onBlur={() => setDraft(undefined)}
        onChange={event => {
          setDraft(event.target.value);
          if (event.target.value && event.target.validity.valid) change(event.target.valueAsNumber);
        }} />
    </label>
  );
}

export function Spending({ p, mode, stay, days, rows, base, buffer, onEdit, reset }: {
  p: Pricing; mode: TransportMode; stay: StayTier; days: number; rows: ReturnType<typeof spendingRows>;
  base: number; buffer: number; onEdit: (key: keyof Pricing, value: number) => void; reset: () => void;
}) {
  const { language } = useLanguage();
  const t = plannerCopy[language].spending;
  const vehicle = mode === "car" || mode === "bike";
  const fields: [Exclude<keyof Pricing, "trainNights" | "localTransit">, string][] = [];
  if (vehicle) {
    fields.push(["outboundKm", t.outboundKm], ["returnKm", t.returnKm], ["localKm", t.localKm],
      ["fuelPrice", t.fuelPrice], mode === "car" ? ["cars", t.cars] : ["bikes", t.bikes],
      mode === "car" ? ["carMileage", t.carMileage] : ["bikeMileage", t.bikeMileage],
      [mode === "car" ? "carTolls" : "bikeTolls", t.tolls + " ₹"],
      [mode === "car" ? "carParking" : "bikeParking", t.parking + " ₹"], ["transfers", t.transfers + " ₹"]);
  } else if (mode !== "custom") fields.push([mode === "train" || mode === "route" ? "transport" : mode, t.fare]);
  if (days > 1 && stay !== "friends") fields.push([stay, stay === "hostel" || stay === "tent" ? t.bed : t.room]);
  for (const key of ["breakfast", "lunch", "dinner", "snacks", "activities", "permits"] as const) fields.push([key, t[key] + " ₹"]);
  return (
    <section className="ticket liquid-glass grid gap-4 p-5 md:p-6">
      <h2 className="font-display text-xl">{t.title}</h2>
      <details key={mode} open={vehicle} className="rounded-2xl border border-border p-4">
        <summary className="cursor-pointer font-semibold text-primary">{t.edit}</summary>
        <p className="my-3 text-sm text-muted-foreground">{t.hint} {vehicle && t.vehicle}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {fields.map(([key, label]) => <Amount key={key} name={key} label={label} value={p[key]} change={v => onEdit(key, v)} />)}
        </div>
        <button type="button" onClick={reset} className="mt-4 text-sm text-primary underline">{t.reset}</button>
      </details>
      <dl className="divide-y divide-border text-sm tabular-nums">
        {[...rows, { key: "subtotal", label: t.subtotal, amount: base, detail: "" },
          { key: "buffer", label: t.buffer, amount: buffer, detail: "" }].map(row => (
          <div key={row.key} className="flex items-center justify-between gap-3 py-2">
            <dt>{row.label}{row.detail && <span className="block text-xs text-muted-foreground">{row.detail}</span>}</dt>
            <dd>{money(row.amount)}</dd>
          </div>
        ))}
      </dl>
      <div className="flex justify-between font-semibold text-primary"><span>{t.group}</span><span>{money(base + buffer)}</span></div>
      <p className="text-sm text-muted-foreground">{t.perDay} · {money(Math.round((base + buffer) / days))}</p>
    </section>
  );
}
