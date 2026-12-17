import { Link, useLocation } from "@tanstack/react-router";

export function SiteFooter() {
  const { pathname } = useLocation();
  const onTerms = pathname.startsWith("/terms");
  const onPrivacy = pathname.startsWith("/privacy");

  return (
    <footer className="ticket-stripe mt-4 border-t border-border glass-shine">
      <div className="mx-auto max-w-5xl px-5 py-6 flex flex-wrap items-center justify-between gap-3">
        <span className="font-display text-lg">
          Kifayati <span className="text-primary">Trip</span>
        </span>
        <nav className="flex flex-wrap items-center gap-5 text-xs uppercase tracking-[0.2em]">
          {onTerms || onPrivacy ? (
            <Link
              to="/"
              className="text-muted-foreground hover:text-foreground"
            >
              ← Welcome
            </Link>
          ) : null}
          {!onTerms ? (
            <Link
              to="/terms"
              className="text-muted-foreground hover:text-foreground"
            >
              Terms of Service
            </Link>
          ) : null}
          {!onPrivacy ? (
            <Link
              to="/privacy"
              className="text-muted-foreground hover:text-foreground"
            >
              Privacy Policy
            </Link>
          ) : null}
        </nav>
        <p className="w-full text-center text-xs text-muted-foreground sm:w-auto">
          © {new Date().getFullYear()} Kifayati Trip · Plans for guidance, bookings at your own discretion.
        </p>
      </div>
    </footer>
  );
}
