import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Phone, UserPlus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/contacts")({ component: ContactsPage });

type Contact = { id: string; name: string; phone: string; relationship: string | null; priority: number };

function ContactsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", relationship: "" });

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("emergency_contacts")
      .select("id,name,phone,relationship,priority")
      .eq("user_id", user.id)
      .order("priority")
      .order("created_at");
    setItems(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("Name and phone are required");
      return;
    }
    const { error } = await supabase.from("emergency_contacts").insert({
      user_id: user.id,
      name: form.name.trim(),
      phone: form.phone.trim(),
      relationship: form.relationship.trim() || null,
      priority: items.length + 1,
    });
    if (error) return toast.error(error.message);
    setForm({ name: "", phone: "", relationship: "" });
    setAdding(false);
    toast.success("Contact added");
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("emergency_contacts").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setItems((p) => p.filter((c) => c.id !== id));
  };

  return (
    <AppShell>
      <div className="px-6 pt-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold">Emergency contacts</h1>
            <p className="mt-1 text-xs text-muted-foreground">These people get notified instantly during SOS.</p>
          </div>
          {!adding && (
            <button
              onClick={() => setAdding(true)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"
              aria-label="Add contact"
            >
              <Plus className="h-5 w-5" />
            </button>
          )}
        </div>

        {adding && (
          <form onSubmit={add} className="mt-6 space-y-3 rounded-2xl border border-border/60 bg-card/60 p-4">
            <Input placeholder="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
            <Input placeholder="Phone number" type="tel" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
            <Input placeholder="Relationship (e.g. Spouse)" value={form.relationship} onChange={(v) => setForm({ ...form, relationship: v })} />
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setAdding(false)} className="flex-1 rounded-lg border border-border py-2.5 text-sm">Cancel</button>
              <button className="flex-1 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground">Save</button>
            </div>
          </form>
        )}

        <div className="mt-6 space-y-2">
          {loading ? (
            <div className="text-center text-muted-foreground">Loading…</div>
          ) : items.length === 0 && !adding ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/30 p-8 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
                <UserPlus className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-semibold">No contacts yet</p>
              <p className="mt-1 text-xs text-muted-foreground">Add the people you trust most.</p>
            </div>
          ) : items.map((c) => (
            <div key={c.id} className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card/60 p-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                <Phone className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{c.name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {c.phone}{c.relationship ? ` · ${c.relationship}` : ""}
                </div>
              </div>
              <button
                onClick={() => remove(c.id)}
                className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                aria-label="Remove"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

function Input(p: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <input
      type={p.type ?? "text"}
      placeholder={p.placeholder}
      value={p.value}
      onChange={(e) => p.onChange(e.target.value)}
      className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/40"
    />
  );
}
