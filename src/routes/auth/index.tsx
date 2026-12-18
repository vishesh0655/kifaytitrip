import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { rememberDestination } from "@/lib/session";

export const Route = createFileRoute("/auth/")({
  beforeLoad: () => {
    if (import.meta.env.MODE === "pages") throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Sign in — Kifayati Trip" },
      { name: "description", content: "Sign in to read the notes visitors left for Kifayati Trip." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Sign in — Kifayati Trip" },
      { property: "og:description", content: "Owner sign-in for the Kifayati Trip note box." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SignIn,
});

function SignIn() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session?.user) void navigate({ to: "/notes", replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function start() {
    setError(null);
    setBusy(true);
    rememberDestination("/notes");
    const result = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (result.error) {
      setError(result.error.message || "Sign-in didn't finish. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col">
      <SiteHeader />
      <section className="mx-auto w-full max-w-5xl px-5 py-14 flex-1 grid place-items-center">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="ticket liquid-glass w-full max-w-md p-8"
        >
          <span className="chip">Note box</span>
          <h1 className="mt-6 font-display text-4xl leading-[1.05]">
            Open the <span className="text-primary">note box</span>
          </h1>
          <p className="mt-4 text-muted-foreground">
            Visitor notes are kept private. Sign in with one of the owner accounts to read what
            people left you.
          </p>

          <div className="mt-8 flex flex-col gap-3">
            <button
              type="button"
              onClick={start}
              disabled={busy}
              className="btn-board btn-shine w-full"
            >
              {busy ? "Opening Google…" : "Continue with Google"}
            </button>
          </div>

          {error && (
            <p className="mt-5 rounded-xl border-2 border-foreground bg-secondary px-4 py-3 text-sm font-semibold">
              {error}
            </p>
          )}

          <p className="mt-6 text-xs text-muted-foreground">
            Not on the owner list? Ask the site owner to add your email.
          </p>
        </motion.div>
      </section>
      <SiteFooter />
    </main>
  );
}
