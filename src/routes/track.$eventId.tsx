import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { MapPin, Phone, CheckCircle2, Share2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { mapsLink, osmEmbed, watchPosition, type Coords } from "@/lib/geo";

export const Route = createFileRoute("/track/$eventId")({ component: TrackPage });

type Event = {
  id: string;
  status: "active" | "resolved" | "cancelled";
  started_at: string;
  ended_at: string | null;
  start_lat: number | null;
  start_lng: number | null;
};
type Contact = { name: string; phone: string };

function TrackPage() {
  const { eventId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const stopWatch = useRef<(() => void) | null>(null);

  // Load event + contacts
  useEffect(() => {
    if (!user) return;
    supabase.from("sos_events").select("*").eq("id", eventId).single().then(({ data, error }) => {
      if (error || !data) { toast.error("Event not found"); navigate({ to: "/history" }); return; }
      setEvent(data as Event);
      if (data.start_lat && data.start_lng) {
        setCoords({ lat: data.start_lat, lng: data.start_lng, accuracy: data.start_accuracy ?? 0 });
      }
    });
    supabase.from("emergency_contacts").select("name,phone").eq("user_id", user.id).then(({ data }) => {
      setContacts(data ?? []);
    });
  }, [eventId, user, navigate]);

  // Stream live location while event is active
  useEffect(() => {
    if (!event || event.status !== "active" || !user) return;
    stopWatch.current = watchPosition(
      async (c) => {
        setCoords(c);
        // Push to database for realtime tracking
        await supabase.from("location_pings").insert({
          event_id: event.id,
          user_id: user.id,
          lat: c.lat,
          lng: c.lng,
          accuracy: c.accuracy,
        });
      },
      (e) => toast.error(e.message),
    );
    return () => { stopWatch.current?.(); stopWatch.current = null; };
  }, [event, user]);

  const resolve = async () => {
    if (!event) return;
    const { error } = await supabase
      .from("sos_events")
      .update({ status: "resolved", ended_at: new Date().toISOString() })
      .eq("id", event.id);
    if (error) return toast.error(error.message);
    stopWatch.current?.();
    toast.success("Emergency marked as resolved");
    setEvent({ ...event, status: "resolved", ended_at: new Date().toISOString() });
  };

  const share = async () => {
    if (!coords) return;
    const link = mapsLink(coords.lat, coords.lng);
    const text = `I need help. My live location: ${link}`;
    if (navigator.share) {
      try { await navigator.share({ title: "Lifeline SOS", text, url: link }); } catch {}
    } else {
      await navigator.clipboard.writeText(text);
      toast.success("Location copied — share with anyone");
    }
  };

  if (!event) {
    return (
      <AppShell>
        <div className="flex h-full items-center justify-center pt-20 text-muted-foreground">Loading…</div>
      </AppShell>
    );
  }

  const active = event.status === "active";

  return (
    <AppShell>
      <div className="px-5 pt-5">
        {/* Status banner */}
        <div className={`rounded-2xl border p-4 ${
          active ? "border-primary/50 bg-primary/10" : "border-success/30 bg-success/10"
        }`}>
          <div className="flex items-center gap-2">
            {active ? (
              <span className="grid h-2.5 w-2.5 place-items-center rounded-full bg-primary blink-dot" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-success" />
            )}
            <span className={`text-xs font-semibold uppercase tracking-wider ${active ? "text-primary" : "text-success"}`}>
              {active ? "SOS Active · Live tracking" : "Resolved"}
            </span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Started {new Date(event.started_at).toLocaleString()}
          </div>
        </div>

        {/* Map */}
        <div className="mt-4 overflow-hidden rounded-2xl border border-border/60 bg-card">
          {coords ? (
            <iframe
              title="Live location"
              src={osmEmbed(coords.lat, coords.lng)}
              className="h-72 w-full"
              loading="lazy"
            />
          ) : (
            <div className="grid h-72 place-items-center text-sm text-muted-foreground">
              <div className="text-center">
                <MapPin className="mx-auto h-6 w-6 opacity-50" />
                <p className="mt-2">Acquiring GPS signal…</p>
              </div>
            </div>
          )}
          {coords && (
            <div className="flex items-center justify-between border-t border-border/60 p-3 text-xs text-muted-foreground">
              <span>
                {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                <span className="ml-2 opacity-60">±{Math.round(coords.accuracy)}m</span>
              </span>
              <a href={mapsLink(coords.lat, coords.lng)} target="_blank" rel="noreferrer" className="font-medium text-primary">
                Open in Maps →
              </a>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button onClick={share} className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-3 text-sm font-medium">
            <Share2 className="h-4 w-4" /> Share location
          </button>
          {active ? (
            <button onClick={resolve} className="flex items-center justify-center gap-2 rounded-xl bg-success py-3 text-sm font-semibold text-background">
              <CheckCircle2 className="h-4 w-4" /> Mark safe
            </button>
          ) : (
            <button onClick={() => navigate({ to: "/sos" })} className="rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground">
              Back to SOS
            </button>
          )}
        </div>

        {/* Contacts notified */}
        <div className="mt-6">
          <h2 className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">
            {active ? "Contacts being notified" : "Contacts that were notified"}
          </h2>
          {contacts.length === 0 ? (
            <div className="rounded-xl border border-warning/40 bg-warning/10 p-4 text-xs text-warning">
              No contacts on file. Add some so future SOS alerts reach the right people.
            </div>
          ) : (
            <div className="space-y-2">
              {contacts.map((c) => (
                <div key={c.phone} className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 p-3">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-primary">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold">{c.name}</div>
                    <a href={`tel:${c.phone}`} className="text-xs text-muted-foreground hover:text-primary">{c.phone}</a>
                  </div>
                  {active && <span className="blink-dot text-[10px] uppercase tracking-wider text-primary">Live</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
