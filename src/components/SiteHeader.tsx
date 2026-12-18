import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, Compass, Home as HomeIcon } from "lucide-react";
import { SessionActions } from "./SessionActions";
import { LanguageSelect } from "./LanguageSelect";
import { useLanguage } from "@/lib/language";

const TOGGLE_CLASS =
  "inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-foreground px-3 py-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-secondary";

export function SiteHeader() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const onHome = pathname === "/";

  return (
    <header className="ticket-stripe sticky top-0 z-20 bg-background/85 backdrop-blur">
      <div className="site-header-inner mx-auto max-w-5xl px-5 py-4">
        <Link to="/" translate="no" className="site-brand notranslate font-display text-2xl shrink-0">
          <Compass aria-hidden="true" /> Kifayati <span className="text-primary">Trip</span>
        </Link>
        <LanguageSelect />
        <div className="header-actions flex items-center justify-end gap-4 min-w-0">
          {import.meta.env.MODE !== "pages" && <SessionActions />}
          {onHome ? (
            <Link to="/planner" search={{ destination: "", days: 5 }} className={TOGGLE_CLASS}>
              {t.tripPlanner} <ArrowRight className="size-3.5" />
            </Link>
          ) : (
            <Link to="/" className={TOGGLE_CLASS}>
              <HomeIcon className="size-3.5" /> {t.home}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
