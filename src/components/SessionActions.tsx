import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const linkClass = "text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground";

export function SessionActions() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setEmail(data.session?.user.email ?? null);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setEmail(null);
    await navigate({ to: "/", replace: true });
  }

  if (!email) return null;

  return (
    <div className="flex items-center gap-4">
      <Link to="/notes" className={`${linkClass} font-bold text-primary hover:opacity-80`}>
        Notes
      </Link>
      <button
        type="button"
        onClick={handleSignOut}
        title={email}
        className={`${linkClass} cursor-pointer hover:opacity-80`}
      >
        Sign out
      </button>
    </div>
  );
}
