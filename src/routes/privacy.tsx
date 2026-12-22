import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useScroll, useSpring } from "motion/react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Kifayati Trip" },
      { name: "description", content: "Privacy Policy for Kifayati Trip: what trip and device data we collect, why we process it, how it is stored and protected, and the rights you hold over it." },
      { property: "og:title", content: "Privacy Policy — Kifayati Trip" },
      { property: "og:description", content: "User data protection and privacy standards for the Kifayati Trip trip planning and budget estimation platform." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "index, follow" },
    ],
  }),
  component: Privacy,
});

const commitment =
  "We respect your privacy. This policy outlines how information is collected, utilized, and protected when you access our travel planning and budget estimation platform.";

const sections: {
  n: string;
  title: string;
  intro?: string;
  points?: { head: string; body: string }[];
  paras?: string[];
}[] = [
  {
    n: "1",
    title: "Introduction",
    paras: [
      'This Privacy Policy explains how our travel advisory platform ("we", "our", or "Platform") collects, processes, and protects your information in compliance with relevant data protection principles, including India\'s Information Technology Act and applicable Digital Personal Data Protection provisions.',
    ],
  },
  {
    n: "2",
    title: "Information We Collect",
    points: [
      {
        head: "Trip Input Preferences",
        body: "When you generate a plan or reopen a recent trip, we send your origin, destination, stopover, trip length, group size, budget, travel style, selected transport and accommodation, optional passport country, travel month and trip preferences and language through Supabase to Google for AI-generated itinerary suggestions and cost estimates. When map lookup is enabled and a place is missing from our directories, we send only that place and its geographic qualifiers to the configured Photon service for an OpenStreetMap lookup. Your browser saves recent trip inputs locally.",
      },
      {
        head: "Technical & Device Telemetry",
        body: "Standard diagnostic logs, including IP address, operating system, browser model, device type, approximate geographic region (city/state level), time stamps, and referral pages.",
      },
      {
        head: "Visitor notes and checkout",
        body: "Notes submitted on the public site are delivered to the team through Telegram. Please avoid sensitive information. Razorpay handles payment details. To verify a purchase we use the plan, amount, a trip identifier and transaction references.",
      },
      {
        head: "Communication Records",
        body: "If you correspond with our team via email or support channels, we collect your name, email address, and message details solely for resolving your inquiry.",
      },
    ],
  },
  {
    n: "3",
    title: "Purpose and Legal Basis for Processing",
    intro: "We process collected data strictly for the following operational needs:",
    points: [
      {
        head: "",
        body: "To generate customized itineraries and dynamic expense estimates requested by you;",
      },
      {
        head: "",
        body: "To optimize platform stability, responsive layouts, and calculation performance across mobile and desktop devices;",
      },
      {
        head: "",
        body: "To detect and prevent denial-of-service attempts, fraudulent crawling, or malicious abuse;",
      },
      {
        head: "",
        body: "To fulfill legal obligations under applicable Indian regulatory directives.",
      },
    ],
  },
  {
    n: "4",
    title: "Cookies and Web Tracking",
    points: [
      {
        head: "Functional Local Storage",
        body: "Before checkout, your browser stores an encrypted copy of the itinerary. It also saves a signed reference for each live order and the trip inputs for up to five recent searches and five purchases. We recheck payment with Razorpay before restoring access. Once unlocked, the itinerary is cached in this tab. Clearing recent trips removes the lists of trip inputs. Clearing site data also removes the order references and encrypted plans and can prevent recovery. We do not store your card details or UPI PIN.",
      },
      {
        head: "Third-Party Analytics",
        body: "We may employ privacy-oriented analytics solutions to understand user flow and identify bottlenecks without logging personally identifying credentials.",
      },
      {
        head: "Affiliate Tracking Cookies",
        body: "If you navigate to an external stay or travel partner via a link on our platform, third-party affiliate networks may drop attribution cookies according to their independent privacy guidelines.",
      },
    ],
  },
  {
    n: "5",
    title: "Information Sharing and Disclosure",
    points: [
      {
        head: "No Selling of Personal Data",
        body: "We do not sell, rent, commercialize, or trade your personal data to marketing brokers or data aggregation syndicates.",
      },
      {
        head: "Infrastructure Service Providers",
        body: "We may process data via verified cloud hosting, database, and content delivery network providers who adhere to rigorous data security agreements.",
      },
      {
        head: "Legal Compliance",
        body: "We may disclose information if required to do so by court order, law enforcement investigation, or valid governmental request under Indian law.",
      },
    ],
  },
  {
    n: "6",
    title: "Data Storage & Security Measures",
    paras: [
      "We apply industry-standard security safeguards—including HTTPS encryption, TLS transport protocols, and access privilege controls—to safeguard data transmission. While we strive to maintain comprehensive safeguards, no electronic transmission over the web can guarantee absolute invulnerability.",
    ],
  },
  {
    n: "7",
    title: "User Rights",
    paras: [
      "You have the right to request access to any personal correspondence retained by us, to request rectification of inaccurate contact data, or to request the deletion of your communication logs. Inquiries can be submitted directly to our support desk.",
    ],
  },
  {
    n: "8",
    title: "Policy Amendments",
    paras: [
      "We may update this Privacy Policy periodically to reflect enhancements to our toolset or changes in statutory standards. The revised document will be published on the Platform alongside an updated effective date. Continued access following revisions indicates acceptance of the updated terms.",
    ],
  },
];

function Privacy() {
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
          Privacy <span className="text-primary">Policy</span>
        </h1>
        <p className="mt-3 text-muted-foreground">
          User Data Protection &amp; Privacy Standards
        </p>
        <p className="mt-1 text-sm text-muted-foreground">Effective Date: October 2026</p>

        <div className="ticket mt-7 p-6 md:p-7">
          <h2 className="font-display text-xl">Our Commitment</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{commitment}</p>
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
              Data Privacy Office &amp; Contact
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              For privacy inquiries, rights enforcement, or feedback regarding data practices, reach
              us at{" "}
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
            Also read our Terms of Service, or go straight to building your trip.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Link to="/terms" className="btn-ghost">
              Terms of Service
            </Link>
            <Link to="/" className="btn-board btn-shine inline-flex">
              Plan my yatra →
            </Link>
          </div>
        </div>
      </motion.article>

      <SiteFooter />
    </main>
  );
}
