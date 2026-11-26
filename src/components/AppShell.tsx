import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Shield, Siren, Users, History, User as UserIcon, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";

// Mobile-first shell with top bar + bottom nav. Guards protected routes.
export function AppShell({ children, requireAuth = true }: { children: ReactNode; requireAuth?: boolean }) {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    if (requireAuth && !loading && !user) {
      navigate({ to: "/login" });
    }
  }, [requireAuth, loading, user, navigate]);

  if (requireAuth && (loading || !user)) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const nav = [
    { to: "/sos", label: "SOS", icon: Siren },
    { to: "/contacts", label: "Contacts", icon: Users },
    { to: "/history", label: "History", icon: History },
    { to: "/profile", label: "Profile", icon: UserIcon },
  ];

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-background pb-24">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border/60 bg-background/80 px-5 py-4 backdrop-blur-md">
        <Link to="/sos" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/15 text-primary">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-base font-semibold tracking-tight">Lifeline AI</div>
            <div className="-mt-0.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Emergency Ready</div>
          </div>
        </Link>
        <button
          onClick={async () => { await signOut(); navigate({ to: "/login" }); }}
          aria-label="Sign out"
          className="rounded-lg p-2 text-muted-foreground transition hover:bg-card hover:text-foreground"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </header>

      <main className="flex-1">{children}</main>

      <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-border/60 bg-background/95 backdrop-blur-md">
        <ul className="grid grid-cols-4">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = loc.pathname === to || (to !== "/sos" && loc.pathname.startsWith(to));
            return (
              <li key={to}>
                <Link
                  to={to}
                  className={`flex flex-col items-center gap-1 py-3 text-[10px] uppercase tracking-wider transition ${
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? "drop-shadow-[0_0_10px_oklch(0.66_0.24_25/0.7)]" : ""}`} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
