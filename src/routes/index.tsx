import { useLiquidGlass } from "@/hooks/use-liquid-glass";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { ArrowRight, ArrowDown, Sparkles, MapPin, CalendarDays, Wallet, MessageCircle, Route as RouteIcon, Zap, Check, Share2 } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { BackwaterPhoto } from "@/components/BackwaterPhoto";
import { Magnetic } from "@/components/Magnetic";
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
  const [copied, setCopied] = useState(false);
  const pageRef = useRef<HTMLElement>(null);
  const [scene, setScene] = useState(0);
  const lens = useRef<HTMLDivElement>(null);
  useLiquidGlass(lens, { scale: -32, borderRadius: 26, blur: 8, saturation: 1.4 });
  const views = [backwaters, mountains, taj];
  const popular = useRef<HTMLElement>(null);
  const icons = [RouteIcon, Wallet, MessageCircle];

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (window.matchMedia("(max-width: 767px)").matches) return;
    let disposed = false;
    let ctx: gsap.Context | undefined;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(() => {
        // Staggered blur-rise hero choreography
        gsap.from("[data-hero-stagger]", {
          opacity: 0,
          y: 26,
          filter: "blur(10px)",
          duration: 0.95,
          stagger: 0.09,
          ease: "power3.out",
          clearProps: "transform,opacity,filter",
        });

        gsap.from("[data-hero-meta]", {
          opacity: 0,
          scale: 0.92,
          y: 14,
          duration: 0.9,
          delay: 0.35,
          stagger: 0.12,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });

        // Scroll-scrubbed hero photo parallax
        gsap.to(".hero-photo", {
          yPercent: 14,
          scale: 1.07,
          ease: "none",
          scrollTrigger: {
            trigger: ".welcome-hero",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        // Scroll-triggered feature cards
        gsap.from("[data-feature-card]", {
          opacity: 0,
          y: 28,
          duration: 0.85,
          stagger: 0.12,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: "[data-features-grid]",
            start: "top 86%",
            once: true,
          },
        });

        // Scroll-triggered circuit cards
        gsap.from("[data-circuit-card]", {
          opacity: 0,
          y: 32,
          scale: 0.97,
          duration: 0.9,
          stagger: 0.14,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: "[data-circuits-grid]",
            start: "top 86%",
            once: true,
          },
        });
      }, pageRef);
    }).catch(() => ctx?.revert());
    return () => { disposed = true; ctx?.revert(); };
  }, []);

  async function shareSite() {
    try {
      if (navigator.share) await navigator.share({ title: "Kifayati Trip", url: new URL(import.meta.env.BASE_URL, window.location.origin).href });
      else { await navigator.clipboard.writeText(new URL(import.meta.env.BASE_URL, window.location.origin).href); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* Cancelled share leaves the page unchanged. */ }
  }
  return (
    <main ref={pageRef} className="welcome-page min-h-screen">
      <motion.div className="scroll-progress-bar" style={{ scaleX }} aria-hidden="true" />
      <SiteHeader />
      <section className="welcome-hero" aria-labelledby="welcome-title">
        <div className="scene-layer" aria-hidden={scene !== 0} data-active={scene === 0}><BackwaterPhoto active={scene === 0} /></div>
        {views.slice(1).map((photo, i) => (
          <div key={photo} className="scene-layer" data-active={scene === i + 1}>
            <img src={photo} fetchPriority={scene === i + 1 ? "high" : "low"} decoding="async" alt="" className="hero-photo" />
          </div>
        ))}
        <div className="hero-shade" />
        <div className="hero-inner mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <p data-hero-stagger className="hero-eyebrow"> {c.eyebrow}</p>
            <h1 data-hero-stagger id="welcome-title" className="hero-title">{c.title} <span>{c.titleEnd}</span></h1>
            <p data-hero-stagger className="hero-subtitle">{c.subtitle}</p>
            <button type="button" data-hero-stagger className="explore-link" onClick={() => popular.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}>
              <ArrowDown size={18} />{c.explore}
            </button>
          </div>
          <div data-hero-meta className="scene-picker" ref={lens}
            onPointerMove={event => {
              if (event.pointerType !== "mouse") return;
              const box = event.currentTarget.getBoundingClientRect();
              event.currentTarget.style.setProperty("--glint", (event.clientX - box.left) + "px");
            }} role="group" aria-label={c.scenes}>
            <div className="scene-caption" aria-live="polite"><MapPin size={16} />{c.views[scene]}<span>0{scene+1} / 03</span></div>
            <div className="scene-strip">
              {views.map((photo, i) => (
                <button key={photo} type="button" aria-label={c.views[i]} aria-pressed={scene === i} onClick={() => setScene(i)}>
                  <img src={photo} fetchPriority="low" alt="" />
                </button>
              ))}
            </div>
          </div>
        </div>
        <section className="quick-section mx-auto max-w-6xl px-5" aria-label={c.quickTitle}>
          <motion.form
            initial={{ y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="quick-bar"
            onSubmit={(e) => { e.preventDefault(); navigate({ to: "/planner", search: { destination: destination.trim(), days: Number(days) } }); }}
          >
            <div className="quick-field"><MapPin className="size-5 text-welcome-teal" /><div className="min-w-0 flex-1"><label htmlFor="quick-destination">{c.where}</label><input id="quick-destination" name="destination" enterKeyHint="go" autoCapitalize="words" required maxLength={100} value={destination} onChange={(e) => setDestination(e.target.value)} placeholder={c.placeholder} /></div></div>
            <div className="quick-field quick-days"><CalendarDays className="size-5 text-welcome-teal" /><div><label htmlFor="quick-days">{c.days}</label><select id="quick-days" name="days" value={days} onChange={(e) => setDays(e.target.value)}>{[3,4,5,7,10,14].map((n) => <option key={n} value={n}>{n} {c.nights}</option>)}</select></div></div>
            <Magnetic className="w-full md:w-auto">
              <Button type="submit" className="welcome-cta btn-shine h-12 w-full px-6 md:w-auto"><Sparkles />{c.generate}<ArrowRight /></Button>
            </Magnetic>
          </motion.form>
          <div className="quick-trust"><span><Zap className="size-4" />{c.free}</span><span><Check className="size-4" />{c.estimated}</span></div>
        </section>
      </section>
      <section className="welcome-features mx-auto max-w-6xl px-5 py-14 md:py-16">
        <div className="mb-8 text-center"><h2 className="mt-2 font-display text-3xl md:text-4xl">{c.featuresTitle}</h2><p className="mt-3 text-welcome-muted">{c.featuresSubtitle}</p></div>
        <div data-features-grid className="grid gap-5 md:grid-cols-3">
          {icons.map((Icon, i) => (
            <motion.article
              key={i}
              data-feature-card
              whileHover={{ y: -5 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="welcome-feature glass-shine rounded-2xl"
            >
              <div className={`feature-icon feature-icon-${i}`}><Icon className="size-6" /></div>
              <h3 className="mt-5 font-display text-xl">{c.featureTitles[i]}</h3>
              <p className="mt-3 text-sm leading-7 text-welcome-muted">{c.featureBodies[i]}</p>
            </motion.article>
          ))}
        </div>
      </section>
      <section ref={popular} className="welcome-circuits scroll-mt-32 px-5 py-14 md:py-16">
        <div className="mx-auto max-w-6xl"><div className="mb-8"><p className="welcome-kicker"><MapPin className="size-3.5" /> INDIA, UNFILTERED</p><h2 className="mt-2 font-display text-3xl md:text-4xl">{c.circuits}</h2><p className="mt-3 text-welcome-muted">{c.circuitsSub}</p></div>
          <div data-circuits-grid className="grid gap-6 md:grid-cols-3">
            {circuits.map((trip, i) => (
              <motion.article
                data-circuit-card
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 260, damping: 22 }}
                className="circuit-card glass-shine group rounded-2xl"
                key={trip.destination}
              >
                <div className="circuit-image"><img src={trip.image} width={1024} height={768} loading="lazy" alt={c.circuitNames[i]} /><span><CalendarDays className="size-3.5" />{trip.days} {c.nights}</span></div>
                <div className="p-5"><p className="text-xs font-semibold text-welcome-teal">{trip.tag}</p><h3 className="mt-2 font-display text-2xl">{c.circuitNames[i]}</h3><p className="mt-2 text-sm text-welcome-muted">{c.routes[i]}</p><Button asChild variant="ghost" className="mt-5 w-full justify-between border-t border-welcome-line rounded-none px-0 text-welcome-teal hover:bg-transparent"><Link aria-label={c.planCircuit + " · " + c.circuitNames[i]} to="/planner" search={{ destination: trip.destination, days: trip.days }}><span>{c.planCircuit}</span><ArrowRight /></Link></Button></div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>
      <footer className="welcome-footer px-5 pb-24 pt-9"><div className="mx-auto max-w-6xl"><div className="flex flex-wrap items-center justify-between gap-6"><div><Link to="/" className="font-display text-2xl" translate="no">Kifayati <span className="text-primary">Trip</span></Link><p className="mt-2 text-sm text-welcome-muted">{c.footer}</p></div><nav aria-label="Footer" className="flex items-center gap-5 text-sm"><Link to="/terms">{c.terms}</Link><Link to="/privacy">{c.privacy}</Link><Button variant="ghost" size="icon" onClick={shareSite} aria-label={copied ? c.copied : c.share} title={copied ? c.copied : c.share}>{copied ? <Check /> : <Share2 />}</Button></nav></div><p className="mt-7 border-t border-welcome-line pt-5 text-xs text-welcome-muted">© {new Date().getFullYear()} Kifayati Trip</p></div></footer>
    </main>
  );
}
