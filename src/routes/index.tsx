import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Shield, Siren, MapPin, Users } from "lucide-react";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) navigate({ to: "/sos" });
  }, [loading, user, navigate]);

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-10">
      <header className="flex items-center gap-2">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/20 text-primary">
          <Shield className="h-5 w-5" />
        </div>
        <div>
          <div className="font-display text-lg font-semibold">Lifeline AI</div>
          <div className="-mt-0.5 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            Emergency Response
          </div>
        </div>
      </header>

      <section className="mt-14 flex-1">
        <p className="text-xs uppercase tracking-[0.25em] text-primary">When seconds matter</p>
        <h1 className="mt-3 font-display text-4xl font-bold leading-tight">
          One tap. <br />
          <span className="text-primary">Everyone who matters</span> knows where you are.
        </h1>
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
          Lifeline AI sends your live GPS, identity and medical profile to your trusted contacts the instant you trigger SOS.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-3">
          {[
            { icon: Siren, t: "One-tap SOS", d: "Hold for 3 seconds. Alert goes out immediately." },
            { icon: MapPin, t: "Live GPS tracking", d: "Contacts can follow you in real time." },
            { icon: Users, t: "Emergency contacts", d: "Pre-set who to reach when help is needed." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex gap-3 rounded-2xl border border-border/60 bg-card/60 p-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold">{t}</div>
                <div className="text-xs text-muted-foreground">{d}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-10 space-y-3">
        <Link
          to="/signup"
          className="block w-full rounded-xl bg-primary py-4 text-center text-sm font-semibold text-primary-foreground shadow-[0_10px_40px_-10px_oklch(0.66_0.24_25/0.7)] transition active:scale-[0.99]"
        >
          Create your Lifeline
        </Link>
        <Link
          to="/login"
          className="block w-full rounded-xl border border-border bg-card/60 py-4 text-center text-sm font-medium text-foreground transition hover:bg-card"
        >
          I already have an account
        </Link>
      </footer>
    </div>
  );
}
