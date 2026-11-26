import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Clock, ChevronRight, Siren } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/history")({ component: HistoryPage });

type Event = { id: string; status: string; started_at: string; ended_at: string | null; start_lat: number | null; start_lng: number | null };

function HistoryPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("sos_events")
      .select("id,status,started_at,ended_at,start_lat,start_lng")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
      .limit(50)
      .then(({ data }) => {
        setEvents((data ?? []) as Event[]);
        setLoading(false);
      });
  }, [user]);

  return (
    <AppShell>
      <div className="px-6 pt-6">
        <h1 className="font-display text-2xl font-bold">Emergency history</h1>
        <p className="mt-1 text-xs text-muted-foreground">Every SOS you've triggered.</p>

        <div className="mt-6 space-y-2">
          {loading ? (
            <div className="text-center text-muted-foreground">Loading…</div>
          ) : events.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/30 p-8 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
                <Siren className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-semibold">No emergencies recorded</p>
              <p className="mt-1 text-xs text-muted-foreground">That's a good thing.</p>
            </div>
          ) : events.map((e) => (
            <Link
              key={e.id}
              to="/track/$eventId"
              params={{ eventId: e.id }}
              className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card/60 p-4 transition hover:border-primary/40"
            >
              <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                e.status === "active" ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
              }`}>
                <Siren className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">SOS Event</span>
                  <StatusBadge status={e.status} />
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {new Date(e.started_at).toLocaleString()}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: "bg-primary/15 text-primary",
    resolved: "bg-success/15 text-success",
    cancelled: "bg-muted text-muted-foreground",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${map[status] ?? "bg-muted"}`}>
      {status}
    </span>
  );
}
