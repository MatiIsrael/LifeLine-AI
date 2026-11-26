import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Heart } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

type Profile = {
  full_name: string | null; phone: string | null; blood_type: string | null;
  allergies: string | null; medical_notes: string | null; date_of_birth: string | null;
};

function ProfilePage() {
  const { user } = useAuth();
  const [p, setP] = useState<Profile>({
    full_name: "", phone: "", blood_type: "", allergies: "", medical_notes: "", date_of_birth: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data) setP({
        full_name: data.full_name ?? "",
        phone: data.phone ?? "",
        blood_type: data.blood_type ?? "",
        allergies: data.allergies ?? "",
        medical_notes: data.medical_notes ?? "",
        date_of_birth: data.date_of_birth ?? "",
      });
      setLoading(false);
    });
  }, [user]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      ...p,
      date_of_birth: p.date_of_birth || null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
  };

  return (
    <AppShell>
      <div className="px-6 pt-6">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/15 text-primary">
            <Heart className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">Emergency profile</h1>
            <p className="text-xs text-muted-foreground">Shared with responders when SOS is triggered.</p>
          </div>
        </div>

        {loading ? (
          <div className="mt-10 text-center text-muted-foreground">Loading…</div>
        ) : (
          <form onSubmit={save} className="mt-8 space-y-4">
            <Field label="Full name" value={p.full_name ?? ""} onChange={(v) => setP({ ...p, full_name: v })} />
            <Field label="Phone" type="tel" value={p.phone ?? ""} onChange={(v) => setP({ ...p, phone: v })} />
            <Field label="Date of birth" type="date" value={p.date_of_birth ?? ""} onChange={(v) => setP({ ...p, date_of_birth: v })} />
            <Field label="Blood type" value={p.blood_type ?? ""} onChange={(v) => setP({ ...p, blood_type: v })} placeholder="e.g. O+" />
            <Field label="Allergies" value={p.allergies ?? ""} onChange={(v) => setP({ ...p, allergies: v })} placeholder="e.g. Penicillin" />
            <TextArea label="Medical notes" value={p.medical_notes ?? ""} onChange={(v) => setP({ ...p, medical_notes: v })} placeholder="Conditions, medications, implants…" />
            <button disabled={saving} className="w-full rounded-xl bg-primary py-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">
              {saving ? "Saving…" : "Save profile"}
            </button>
          </form>
        )}
      </div>
    </AppShell>
  );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">{props.label}</span>
      <input
        type={props.type ?? "text"}
        value={props.value}
        placeholder={props.placeholder}
        onChange={(e) => props.onChange(e.target.value)}
        className="w-full rounded-xl border border-border bg-input px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/40"
      />
    </label>
  );
}
function TextArea(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">{props.label}</span>
      <textarea
        rows={3}
        value={props.value}
        placeholder={props.placeholder}
        onChange={(e) => props.onChange(e.target.value)}
        className="w-full resize-none rounded-xl border border-border bg-input px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/40"
      />
    </label>
  );
}
