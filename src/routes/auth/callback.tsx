import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { takeDestination } from "@/lib/session";

export const Route = createFileRoute("/auth/callback")({
  beforeLoad: () => {
    if (import.meta.env.MODE === "pages") throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Signing you in — Kifayati Trip" },
      { name: "description", content: "Completing sign in to the Kifayati Trip note box." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Signing you in — Kifayati Trip" },
      { property: "og:description", content: "Completing sign in to the Kifayati Trip note box." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Callback,
});

function Callback() {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    async function land() {
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        if (data.session?.user) {
          const dest = takeDestination();
          if (dest === "/notes") await navigate({ to: "/notes", replace: true });
          else await navigate({ to: "/", replace: true });
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
      if (active) setFailed(true);
    }

    void land();
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <main className="min-h-screen grid place-items-center px-5">
      <div className="ticket w-full max-w-md p-8 text-center">
        <span className="chip">One moment</span>
        {failed ? (
          <>
            <h1 className="mt-6 font-display text-3xl">Sign-in didn't finish</h1>
            <p className="mt-3 text-muted-foreground">
              We couldn't find a session for this browser. Try signing in again.
            </p>
            <a href="/auth" className="btn-board mt-7 inline-block">
              Try again
            </a>
          </>
        ) : (
          <>
            <h1 className="mt-6 font-display text-3xl">Signing you in…</h1>
            <p className="mt-3 text-muted-foreground">
              Almost there — this takes a second and then you're in.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
