import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { gsap } from "gsap";
import { useState, useRef, useEffect } from "react";
import { ArrowRight, ArrowDown, Sparkles, MapPin, CalendarDays, Wallet, MessageCircle, Route as RouteIcon, Zap, Check, Share2, Compass, ChevronLeft, ChevronRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { useWelcomeCopy } from "@/lib/language";
import backwaters from "@/assets/india-backwaters.jpg";
import mountains from "@/assets/himalayas.jpg";
import taj from "@/assets/taj-mahal.jpg";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Kifayati Trip — Explore India Smarter" },
    { name: "description", content: "Explore India with personalized itineraries, hidden gems and transparent travel budget estimates. Start planning for free with Kifayati Trip." },
    { property: "og:title", content: "Kifayati Trip — Explore India Smarter" },
    { property: "og:description", content: "Your next Indian adventure starts here. Plan your route, day-by-day itinerary and budget for free." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Home,
});
const circuits = [
  { image: mountains, destination: "Manali", days: 5, tag: "HIMACHAL PRADESH" },
  { image: taj, destination: "Agra", days: 4, tag: "DELHI · AGRA · JAIPUR" },
  { image: backwaters, destination: "Kerala", days: 5, tag: "GOD’S OWN COUNTRY" },
];
function Home() {
  const c = useWelcomeCopy();
  const navigate = useNavigate();
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState("5");
  const [scene, setScene] = useState(0);
  const deck = useRef<HTMLDivElement>(null);
  const previousScene = useRef(0);

  useEffect(() => {
    const active = deck.current?.querySelector('[data-depth="0"]');
    if (!active) return;
    const direction = (scene - previousScene.current + circuits.length) % circuits.length === 2 ? -1 : 1;
    previousScene.current = scene;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(active, { xPercent: direction * 28, y: -24, rotation: direction * 13, scale: 0.9 },
        { xPercent: 0, y: 0, rotation: -3, scale: 1, duration: 0.85, ease: "back.out(1.25)", clearProps: "transform" });
    });
    return () => media.revert();
  }, [scene]);
  const [copied, setCopied] = useState(false);
  const popular = useRef<HTMLElement>(null);
  const icons = [RouteIcon, Wallet, MessageCircle];
  async function shareSite() {
    try {
      if (navigator.share) await navigator.share({ title: "Kifayati Trip", url: new URL(import.meta.env.BASE_URL, window.location.origin).href });
      else { await navigator.clipboard.writeText(new URL(import.meta.env.BASE_URL, window.location.origin).href); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* Cancelled share leaves the page unchanged. */ }
  }
  return (
    <main className="welcome-page min-h-screen">
      <SiteHeader />
      <section className="welcome-hero" aria-labelledby="welcome-title">
        <div className="hero-inner mx-auto max-w-6xl px-6">
          <div className="welcome-enter max-w-2xl">
            <p className="hero-eyebrow"><Compass className="size-4" /> {c.eyebrow}</p>
            <h1 id="welcome-title" className="hero-title font-display">{c.title}<span>{c.titleEnd}</span></h1>
            <p className="hero-subtitle">{c.subtitle}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button asChild className="welcome-cta h-12 px-6 text-sm"><Link to="/planner" search={{ destination: "", days: 5 }}>{c.start}<ArrowRight /></Link></Button>
              <Button variant="ghost" className="hero-secondary h-12 px-3" onClick={() => popular.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>{c.explore}<ArrowDown /></Button>
            </div>
            <p className="hero-reassurance mt-5"><Check className="size-4" /> {c.noLogin}</p>
          </div>
          <div className="postcards">
            <div ref={deck} className="postcard-deck">
              {circuits.map((trip, i) => (
                <figure key={trip.destination} data-depth={(i - scene + circuits.length) % circuits.length}
                  className="postcard" aria-hidden={scene !== i}>
                  <div className="postcard-image">
                    <img src={trip.image} alt={c.circuitNames[i]} fetchPriority={i === 0 ? "high" : "low"} />
                    <span className="postcard-place" translate="no">{trip.destination}</span>
                  </div>
                  <figcaption><MapPin size={15} />{c.routes[i]}</figcaption>
                </figure>
              ))}
            </div>
            <div className="postcard-controls">
              <span aria-live="polite">{c.circuitNames[scene]}</span>
              <button type="button" aria-label={c.previous} onClick={() => setScene((scene + 2) % 3)}><ChevronLeft /></button>
              <button type="button" aria-label={c.next} onClick={() => setScene((scene + 1) % 3)}><ChevronRight /></button>
            </div>
          </div>
        </div>
      </section>
      <section className="quick-section mx-auto max-w-5xl px-5" aria-label={c.quickTitle}>
        <form className="quick-bar" onSubmit={(e) => { e.preventDefault(); navigate({ to: "/planner", search: { destination: destination.trim(), days: Number(days) } }); }}>
          <div className="quick-field"><MapPin className="size-5 text-welcome-teal" /><div className="min-w-0 flex-1"><label htmlFor="quick-destination">{c.where}</label><input id="quick-destination" required maxLength={100} value={destination} onChange={(e) => setDestination(e.target.value)} placeholder={c.placeholder} /></div></div>
          <div className="quick-field quick-days"><CalendarDays className="size-5 text-welcome-teal" /><div><label htmlFor="quick-days">{c.days}</label><select id="quick-days" value={days} onChange={(e) => setDays(e.target.value)}>{[3,4,5,7,10,14].map((n) => <option key={n} value={n}>{n} {c.nights}</option>)}</select></div></div>
          <Button type="submit" className="welcome-cta h-12 px-6"><Sparkles />{c.generate}<ArrowRight /></Button>
        </form>
        <div className="quick-trust"><span><Zap className="size-4" />{c.free}</span><span><Check className="size-4" />{c.estimated}</span></div>
      </section>
      <section ref={popular} className="welcome-circuits scroll-mt-32 px-5 py-14 md:py-16">
        <div className="mx-auto max-w-6xl"><div className="mb-8"><h2 className="mt-2 font-display text-3xl md:text-4xl">{c.circuits}</h2><p className="mt-3 text-welcome-muted">{c.circuitsSub}</p></div>
          <div className="grid gap-6 md:grid-cols-3">{circuits.map((trip, i) => <article className="circuit-card group" key={trip.destination}><div className="circuit-image"><img src={trip.image} width={1024} height={768} loading="lazy" alt={c.circuitNames[i]} /><span><CalendarDays className="size-3.5" />{trip.days} {c.nights}</span></div><div className="p-5"><p className="text-xs font-semibold text-welcome-teal">{trip.tag}</p><h3 className="mt-2 font-display text-2xl">{c.circuitNames[i]}</h3><p className="mt-2 text-sm text-welcome-muted">{c.routes[i]}</p><Button asChild variant="ghost" className="mt-5 w-full justify-between border-t border-welcome-line rounded-none px-0 text-welcome-teal hover:bg-transparent"><Link to="/planner" search={{ destination: trip.destination, days: trip.days }}>{c.planCircuit}<ArrowRight /></Link></Button></div></article>)}</div>
        </div>
      </section>
      <section className="welcome-features mx-auto max-w-6xl px-5 py-14 md:py-16">
        <div className="mb-8 text-center"><h2 className="mt-2 font-display text-3xl md:text-4xl">{c.featuresTitle}</h2><p className="mt-3 text-welcome-muted">{c.featuresSubtitle}</p></div>
        <div className="grid gap-5 md:grid-cols-3">{icons.map((Icon, i) => <article key={i} className="welcome-feature"><div className={`feature-icon feature-icon-${i}`}><Icon className="size-6" /></div><h3 className="mt-5 font-display text-xl">{c.featureTitles[i]}</h3><p className="mt-3 text-sm leading-7 text-welcome-muted">{c.featureBodies[i]}</p></article>)}</div>
      </section>
      <footer className="welcome-footer px-5 pb-24 pt-9"><div className="mx-auto max-w-6xl"><div className="flex flex-wrap items-center justify-between gap-6"><div><Link to="/" className="font-display text-2xl" translate="no">Kifayati <span className="text-primary">Trip</span></Link><p className="mt-2 text-sm text-welcome-muted">{c.footer}</p></div><nav aria-label="Footer" className="flex items-center gap-5 text-sm"><Link to="/terms">{c.terms}</Link><Link to="/privacy">{c.privacy}</Link><Button variant="ghost" size="icon" onClick={shareSite} aria-label={copied ? c.copied : c.share} title={copied ? c.copied : c.share}>{copied ? <Check /> : <Share2 />}</Button></nav></div><p className="mt-7 border-t border-welcome-line pt-5 text-xs text-welcome-muted">© {new Date().getFullYear()} Kifayati Trip</p></div></footer>
    </main>
  );
}
