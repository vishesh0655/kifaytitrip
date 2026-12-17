import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useScroll, useSpring } from "motion/react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Kifayati Trip" },
      { name: "description", content: "Terms of Service for Kifayati Trip, an AI-assisted trip planning and expense estimation platform. Estimates only — we are not a booking operator." },
      { property: "og:title", content: "Terms of Service — Kifayati Trip" },
      { property: "og:description", content: "What Kifayati Trip does, what it doesn't, and what you agree to by using it." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "index, follow" },
    ],
  }),
  component: Terms,
});

const summary =
  "This platform is an automated, AI-assisted trip planning and budget advisory tool. We do not provide direct transportation, accommodation, or tour operations. All pricing and itineraries are indicative approximations.";

const sections: {
  n: string;
  title: string;
  intro?: string;
  points?: { head: string; body: string }[];
  paras?: string[];
}[] = [
  {
    n: "1",
    title: "Agreement to Terms",
    paras: [
      'By accessing or using our website, services, and itinerary planning tools (collectively referred to as the "Platform", "we", "our", or "us"), you acknowledge that you have read, understood, and agree to be legally bound by these Terms of Service. If you do not agree to these terms, please do not use the Platform.',
    ],
  },
  {
    n: "2",
    title: "Nature of Services (Advisory & Itinerary Planning Only)",
    points: [
      {
        head: "Informational & Planning Purpose",
        body: "The Platform generates automated travel plans, point-to-point itineraries, route calculations, and estimated budget ranges based on automated models and user inputs.",
      },
      {
        head: "Not a Direct Booking Operator",
        body: "We are not an Online Travel Agency (OTA), direct booking portal, tour operator, passenger transport carrier, or hospitality provider. We do not directly issue flight or train tickets, hold hotel room blocks, or dispatch taxi cabs.",
      },
      {
        head: "Direct Supplier Contract",
        body: "Any final transaction, reservation, purchase, or contract made by you is conducted solely with the respective third-party provider (e.g., airline, hotel, state road transport corporation, booking aggregator, or local operator).",
      },
    ],
  },
  {
    n: "3",
    title: "Budget Estimates, Extra Expenses & Dynamic Pricing Disclaimer",
    points: [
      {
        head: "Approximation of Expenses",
        body: "Budget calculations—including accommodation, food, local transit, toll taxes, state road taxes, parking fees, and entry passes—are indicative approximations based on standard estimates and algorithmic projections.",
      },
      {
        head: "Dynamic Ground Realities",
        body: "Ground travel costs vary continuously based on season, holiday surges, inflation, fuel revisions, union taxi regulations, high-altitude transit mandates, and personal negotiation. We do not guarantee that your realized expenditure will match the generated estimate.",
      },
      {
        head: "Recommended Emergency Cash Buffer",
        body: "Users are strictly advised to maintain an additional contingency buffer of at least 15% to 25% in cash, particularly when visiting remote, rural, or Himalayan destinations where UPI networks and digital payments may be temporarily unavailable.",
      },
    ],
  },
  {
    n: "4",
    title: "Third-Party Integrations & Affiliate Disclosure",
    points: [
      {
        head: "",
        body: "The Platform may feature links, search redirects, or widgets pointing to third-party travel aggregators, accommodation search tools, and activity providers.",
      },
      {
        head: "",
        body: "Certain recommendations are affiliate links. If you complete a reservation through these links, we may receive an affiliate referral commission at no additional charge to you.",
      },
      {
        head: "",
        body: "We exercise no operational control over third-party platforms and accept no liability for their pricing discrepancies, booking cancellations, refund disputes, service quality, or property safety conditions.",
      },
    ],
  },
  {
    n: "5",
    title: "Traveler Responsibility & Inherent Travel Risks",
    points: [
      {
        head: "",
        body: "Travel entails inherent environmental, climatic, health, and logistical hazards. You assume full personal responsibility for your travel choices.",
      },
      {
        head: "",
        body: "You are solely responsible for obtaining and verifying Inner Line Permits (ILP), Protected Area Permits (PAP), local green tribunal passes, valid driver's licenses, identity documents, and regional weather or road condition advisories prior to commencement of travel.",
      },
      {
        head: "",
        body: "We strongly recommend that all travelers procure comprehensive personal medical and travel insurance prior to departure.",
      },
    ],
  },
  {
    n: "6",
    title: "Limitation of Liability",
    intro:
      "To the fullest extent permitted by applicable Indian law, the Platform, its developers, operators, and partners shall not be held liable for any direct, indirect, incidental, punitive, or consequential damages, losses, or expenses resulting from:",
    points: [
      {
        head: "",
        body: "Omissions, pricing variances, algorithmic errors, or outdated recommendations in generated itineraries;",
      },
      {
        head: "",
        body: "Travel delays, road blockages, missed transit connections, or hotel overbooking by third parties;",
      },
      {
        head: "",
        body: "Personal physical injury, illness, altitude sickness, loss of luggage, vehicle breakdowns, or property damage sustained during travel.",
      },
    ],
  },
  {
    n: "7",
    title: "Intellectual Property",
    paras: [
      "All original interface designs, software workflows, text, layout structures, and proprietary branding elements on this website are the intellectual property of the Platform operator and are protected under Indian copyright and intellectual property legislation. Unauthorized crawling, scraping, automated parsing, or reproduction of content is strictly prohibited.",
    ],
  },
  {
    n: "8",
    title: "Governing Law & Dispute Resolution",
    paras: [
      "These Terms shall be construed and governed in accordance with the laws of the Republic of India. In the event of any legal dispute or proceeding arising out of or related to these Terms or the Platform, the parties submit to the exclusive jurisdiction of the competent courts in India.",
    ],
  },
];

function Terms() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 28, restDelta: 0.001 });

  return (
    <main className="min-h-screen">
      <motion.div className="scroll-progress-bar" style={{ scaleX }} aria-hidden="true" />
      <SiteHeader />

      <motion.article
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-3xl px-5 pt-10 pb-14"
      >
        <span className="chip">Legal</span>
        <h1 className="mt-5 font-display text-4xl md:text-5xl leading-[0.95]">
          Terms of <span className="text-primary">Service</span>
        </h1>
        <p className="mt-3 text-muted-foreground">
          Travel Planning &amp; Expense Estimation Platform
        </p>
        <p className="mt-1 text-sm text-muted-foreground">Effective Date: October 2026</p>

        <div className="ticket mt-7 p-6 md:p-7">
          <h2 className="font-display text-xl">Important Summary</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{summary}</p>
        </div>

        <div className="mt-8 space-y-8">
          {sections.map((s) => (
            <section key={s.n}>
              <h2 className="font-display text-2xl md:text-[1.7rem] leading-tight">
                <span className="text-primary">{s.n}.</span> {s.title}
              </h2>
              {s.intro && (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.intro}</p>
              )}
              {s.paras?.map((p, i) => (
                <p key={i} className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {p}
                </p>
              ))}
              {s.points && (
                <ul className="mt-3 space-y-2">
                  {s.points.map((p, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed">
                      <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      <span className="text-muted-foreground">
                        {p.head && <strong className="text-foreground">{p.head}: </strong>}
                        {p.body}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <section>
            <h2 className="font-display text-2xl md:text-[1.7rem] leading-tight">
              Inquiries &amp; Contact
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              For questions regarding these Terms of Service or official notices, please contact us
              via email at{" "}
              <a
                href="mailto:pmyyatra@gmail.com"
                className="text-primary underline underline-offset-4"
              >
                pmyyatra@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        <div className="ticket mt-10 p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Questions about a plan? Start fresh and check the notes at the bottom of the planner.
          </p>
          <Link to="/" className="btn-board btn-shine mt-4 inline-flex">
            Plan my yatra →
          </Link>
        </div>
      </motion.article>

      <SiteFooter />
    </main>
  );
}
