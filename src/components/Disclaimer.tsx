import { PhoneSection } from "./PhoneSection";
import { useLanguage } from "@/lib/language";

export function Disclaimer() {
  const { t } = useLanguage();
  return <footer className="mx-auto max-w-5xl px-5 pb-14"><div className="ticket disclaimer p-6 md:p-8"><h2 className="font-display text-2xl md:text-3xl">{t.important}</h2><p className="mt-1 text-sm text-muted-foreground">{t.finePrint}</p><PhoneSection title={t.important}><div className="note-grid mt-5">{t.notes.map(([title, body]) => <div key={title} className="note-item"><strong>{title}</strong><p>{body}</p></div>)}</div></PhoneSection></div></footer>;
}
