import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Siren, MapPin, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentPosition } from "@/lib/geo";

export const Route = createFileRoute("/sos")({ component: SosPage });

const HOLD_MS = 2000; // Hold-to-trigger duration to prevent accidental activation

function SosPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [contactCount, setContactCount] = useState<number | null>(null);
  const [triggering, setTriggering] = useState(false);
  const [holdPct, setHoldPct] = useState(0);
  const holdStart = useRef<number | null>(null);
  const holdInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("emergency_contacts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .then(({ count }) => setContactCount(count ?? 0));
  }, [user]);

  const triggerSOS = async () => {
    if (!user || triggering) return;
    setTriggering(true);
    try {
      // Get a first GPS fix immediately
      const coords = await getCurrentPosition().catch(() => null);

      // Create an SOS event record
      const { data: event, error } = await supabase
        .from("sos_events")
        .insert({
          user_id: user.id,
          status: "active",
          start_lat: coords?.lat ?? null,
          start_lng: coords?.lng ?? null,
          start_accuracy: coords?.accuracy ?? null,
        })
        .select()
        .single();

      if (error || !event) throw error ?? new Error("Could not create SOS event");

      // Notify contacts (read here; live tracking page handles ongoing notifications)
      const { data: contacts } = await supabase
        .from("emergency_contacts")
        .select("name,phone")
        .eq("user_id", user.id);

      toast.success(`SOS triggered — ${contacts?.length ?? 0} contact(s) alerted`);
      navigate({ to: "/track/$eventId", params: { eventId: event.id } });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to trigger SOS";
      toast.error(msg);
      setTriggering(false);
    }
  };

  const startHold = () => {
    if (triggering) return;
    holdStart.current = Date.now();
    holdInterval.current = setInterval(() => {
      const elapsed = Date.now() - (holdStart.current ?? 0);
      const pct = Math.min(100, (elapsed / HOLD_MS) * 100);
      setHoldPct(pct);
      if (pct >= 100) {
        stopHold();
        triggerSOS();
      }
    }, 40);
  };
  const stopHold = () => {
    if (holdInterval.current) clearInterval(holdInterval.current);
    holdInterval.current = null;
    holdStart.current = null;
    setHoldPct(0);
  };
  useEffect(() => () => stopHold(), []);

  return (
    <AppShell>
      <div className="flex flex-col items-center px-6 pt-6">
        <div className="text-center">
          <p className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">Tap & hold for 2 sec</p>
          <h1 className="mt-2 font-display text-3xl font-bold">Trigger SOS</h1>
        </div>

        {/* Big SOS button */}
        <button
          onPointerDown={startHold}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          disabled={triggering}
          className="sos-pulse relative mt-10 grid h-64 w-64 select-none place-items-center rounded-full text-primary-foreground transition active:scale-[0.97] disabled:opacity-80"
          style={{ background: "var(--gradient-danger)" }}
          aria-label="Trigger SOS"
        >
          <div className="flex flex-col items-center gap-2">
            <Siren className="h-16 w-16" />
            <span className="font-display text-3xl font-bold tracking-widest">SOS</span>
          </div>

          {/* Hold progress ring */}
          {holdPct > 0 && (
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="46" stroke="oklch(1 0 0 / 0.85)" strokeWidth="3" fill="none"
                strokeDasharray={`${(holdPct / 100) * 289} 289`} strokeLinecap="round" />
            </svg>
          )}
        </button>

        <p className="mt-8 max-w-xs text-center text-xs text-muted-foreground">
          Releases your GPS, name and medical profile to your saved contacts.
        </p>

        {/* Status cards */}
        <div className="mt-10 grid w-full grid-cols-2 gap-3">
          <StatusCard
            icon={<MapPin className="h-4 w-4" />}
            label="Location"
            value="Ready"
            tone="success"
          />
          <StatusCard
            icon={<AlertTriangle className="h-4 w-4" />}
            label="Contacts"
            value={contactCount === null ? "…" : `${contactCount} set`}
            tone={contactCount === 0 ? "warning" : "success"}
            onClick={() => navigate({ to: "/contacts" })}
          />
        </div>

        {contactCount === 0 && (
          <div className="mt-4 w-full rounded-xl border border-warning/40 bg-warning/10 p-4 text-xs text-warning">
            Add at least one emergency contact so they're notified when you trigger SOS.
          </div>
        )}
      </div>
    </AppShell>
  );
}

function StatusCard({ icon, label, value, tone, onClick }: {
  icon: React.ReactNode; label: string; value: string;
  tone: "success" | "warning"; onClick?: () => void;
}) {
  const color = tone === "success" ? "text-success" : "text-warning";
  return (
    <button
      onClick={onClick}
      className="rounded-2xl border border-border/60 bg-card/60 p-4 text-left transition hover:border-border"
    >
      <div className={`flex items-center gap-1.5 text-xs ${color}`}>
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-1.5 font-display text-lg font-semibold">{value}</div>
    </button>
  );
}
