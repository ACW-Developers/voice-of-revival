import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { supabase } from "@/integrations/supabase/client";
import { liveLinkSchema } from "@/lib/bookings";

const blank = { title: "", url: "", is_active: true };

export function AdminLiveLinks() {
  const qc = useQueryClient();
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ["admin-live-links"],
    queryFn: async () => {
      const { data, error } = await supabase.from("live_links").select("*").order("created_at", { ascending: false }).order("id");
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin-live-links"] });
    void qc.invalidateQueries({ queryKey: ["live-link"] });
  };
  const reset = () => { setForm(blank); setEditId(null); };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const r = liveLinkSchema.safeParse(form);
    if (!r.success) { toast.error(r.error.issues[0]?.message ?? "Check the link"); return; }
    const row = { ...r.data, is_active: form.is_active, updated_at: new Date().toISOString() };
    const { error } = editId ? await supabase.from("live_links").update(row).eq("id", editId) : await supabase.from("live_links").insert(row);
    if (error) { toast.error(error.message); return; }
    toast.success(editId ? "Live link updated" : "Live link added");
    reset(); refresh();
  }
  async function setActive(id: string, is_active: boolean) {
    const { error } = await supabase.from("live_links").update({ is_active, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error(error.message); else refresh();
  }
  async function remove(id: string) {
    if (!confirm("Delete this live link?")) return;
    const { error } = await supabase.from("live_links").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    if (editId === id) reset();
    toast.success("Live link deleted"); refresh();
  }

  const input = "w-full rounded-lg border border-input bg-muted/40 px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30";
  return (
    <section className="mt-12 border-t border-border pt-8">
      <h2 className="font-display text-2xl uppercase">Watch Live link</h2>
      <p className="mt-1 text-sm text-muted-foreground">The Watch Live button on the website opens the link marked Active. With no active link, the button is hidden.</p>
      <form onSubmit={save} className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto_auto] sm:items-center" noValidate>
        <input aria-label="Live link title" placeholder="Title (e.g. Sunday service)" maxLength={150} className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input aria-label="Livestream link" type="url" placeholder="https://youtube.com/live/..." maxLength={500} className={input} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" className="h-4 w-4 accent-primary" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active
        </label>
        <div className="flex gap-2">
          <Button type="submit">{editId ? "Save link" : "Add link"}</Button>
          {editId && <Button type="button" variant="outline" onClick={reset}>Cancel</Button>}
        </div>
      </form>
      {q.isError && <p role="alert" className="mt-4 text-destructive">Live links could not load.</p>}
      <ul className="mt-5 grid gap-3">
        {q.data?.map((l) => (
          <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card p-4">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-bold">
                <span className="truncate">{l.title || "Livestream"}</span>
                <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${l.is_active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{l.is_active ? "Active" : "Inactive"}</span>
              </p>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="block truncate text-sm text-muted-foreground underline">{l.url}</a>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => void setActive(l.id, !l.is_active)}>{l.is_active ? "Deactivate" : "Set active"}</Button>
              <Button variant="outline" size="icon" aria-label={`Edit ${l.title || "live link"}`} title="Edit" onClick={() => { setEditId(l.id); setForm({ title: l.title, url: l.url, is_active: l.is_active }); }}><Pencil /></Button>
              <Button variant="outline" size="icon" aria-label={`Delete ${l.title || "live link"}`} title="Delete" className="text-destructive" onClick={() => void remove(l.id)}><Trash2 /></Button>
            </div>
          </li>
        ))}
      </ul>
      {!q.isLoading && !q.data?.length && <p className="mt-5 text-muted-foreground">No live link yet - add one above.</p>}
    </section>
  );
}
