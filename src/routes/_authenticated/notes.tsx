import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { listNotes } from "@/lib/notes.functions";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/_authenticated/notes")({
  head: () => ({
    meta: [
      { title: "Notes — Kifayati Trip" },
      { name: "description", content: "Private inbox of notes left by Kifayati Trip visitors." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Notes — Kifayati Trip" },
      { property: "og:description", content: "Private inbox of notes left by Kifayati Trip visitors." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotesInbox,
});

function SignedInAs() {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setEmail(data.session?.user.email ?? null);
    });
    return () => {
      active = false;
    };
  }, []);
  if (!email) return null;
  return <p className="mt-2 text-xs text-muted-foreground">Signed in as {email}</p>;
}

function NotesInbox() {
  const fetchNotes = useServerFn(listNotes);
  const { data, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: ["note-inbox"],
    gcTime: 0,
    retry: false,
    queryFn: () => fetchNotes(),
  });

  return (
    <main className="min-h-screen flex flex-col">
      <SiteHeader />
      <section className="mx-auto w-full max-w-3xl px-5 py-12 flex-1">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="chip">Private</span>
            <h1 className="mt-5 font-display text-4xl leading-[1.05]">
              Notes from <span className="text-primary">travellers</span>
            </h1>
            <SignedInAs />
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="btn-ghost text-sm"
          >
            {isFetching ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        <div className="mt-9">
          {isPending && <p className="text-muted-foreground">Loading notes…</p>}

          {isError && (
            <div className="ticket p-6">
              <h2 className="font-display text-2xl">Notes didn't load</h2>
              <p className="mt-2 text-muted-foreground">
                Something went wrong reaching the note box. Try again.
              </p>
              <button type="button" onClick={() => refetch()} className="btn-board mt-5 text-base">
                Try again
              </button>
            </div>
          )}

          {data?.forbidden && (
            <div className="ticket p-6">
              <h2 className="font-display text-2xl">This account can't open the box</h2>
              <p className="mt-2 text-muted-foreground">
                You're signed in, but this email isn't on the owner list yet. Ask the site owner to
                add it, or sign out and use the owner account.
              </p>
            </div>
          )}

          {data && !data.forbidden && data.notes.length === 0 && (
            <div className="ticket p-6">
              <h2 className="font-display text-2xl">Nothing here yet</h2>
              <p className="mt-2 text-muted-foreground">
                Notes visitors leave with the “leave us a note” button will show up here.
              </p>
            </div>
          )}

          {data && !data.forbidden && data.notes.length > 0 && (
            <ul className="flex flex-col gap-5">
              {data.notes.map((note, idx) => (
                <motion.li
                  key={note.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.3), ease: [0.16, 1, 0.3, 1] }}
                  className="ticket p-6"
                >
                  <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                    {new Date(note.created_at).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                  <p className="mt-3 whitespace-pre-wrap text-lg leading-relaxed">{note.message}</p>
                </motion.li>
              ))}
            </ul>
          )}
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
