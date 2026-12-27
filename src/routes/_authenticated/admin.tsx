import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, LogOut, Pencil, Plus, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { formatDate, formatPrice } from "@/components/events-section";
import logo from "@/assets/vor_logo.png";
import { AdminAnalytics } from "@/components/admin-analytics";
import { PosterLightbox } from "@/components/poster-lightbox";
import { ThemeToggle } from "@/components/theme-toggle";
import { AdminReceipts } from "@/components/admin-receipts";
import { TicketScanner } from "@/components/ticket-scanner";
import { AdminTickets } from "@/components/admin-tickets";
import { AdminBookings } from "@/components/admin-bookings";
import { AdminLiveLinks } from "@/components/admin-live-links";
import { DEFAULT_ZELLE, zelleSrc } from "@/lib/bookings";
import { TICKET_TYPES, TICKET_LABELS, type TicketType } from "@/lib/ticket-types";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard - Voice of Revival" },
      { name: "description", content: "Manage Voice of Revival events and tickets." },
      { property: "og:title", content: "Admin Dashboard - Voice of Revival" },
      { property: "og:description", content: "Manage events and tickets." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

type Ev = Tables<"events">;
const schema = z.object({
  title: z.string().trim().min(1, "Title is required").max(150),
  description: z.string().trim().max(3000),
  poster_url: z.string(),
  starts_at: z.string().min(1, "Date is required"),
  venue: z.string().trim().min(1, "Venue is required").max(200),
  price: z.coerce.number().min(0).max(100000),
  price_honorable: z.string(),
  price_sponsor: z.string(),
  price_student: z.string(),
  price_couple: z.string(),
  price_honorable_couple: z.string(),
  hidden: z.array(z.string()),
  zelle_qr_url: z.string(),
  currency: z.string().trim().length(3),
  capacity: z.coerce.number().int().min(0).max(1000000),
  published: z.boolean(),
});
type Form = Omit<z.input<typeof schema>, "price" | "capacity"> & {
  price: number | string;
  capacity: number | string;
};
const empty: Form = {
  title: "",
  description: "",
  poster_url: "",
  starts_at: "",
  venue: "",
  price: 0,
  price_honorable: "",
  price_sponsor: "",
  price_student: "",
  price_couple: "",
  price_honorable_couple: "",
  hidden: [],
  zelle_qr_url: DEFAULT_ZELLE,
  currency: "usd",
  capacity: 100,
  published: false,
};

const PRICE_FIELD = {
  student: "price_student",
  general: "price",
  couple: "price_couple",
  honorable: "price_honorable",
  honorable_couple: "price_honorable_couple",
  sponsor: "price_sponsor",
} as const satisfies Record<TicketType, keyof Form>;
const dollars = (c: number | null) => (c == null ? "" : String(c / 100));

const toLocal = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function Admin() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<{ id?: string; form: Form } | null>(null);

  const role = useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return { isAdmin: false };
      const { data } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
      return { isAdmin: !!data, email: u.user?.email };
    },
  });
  const events = useQuery({
    queryKey: ["admin-events"],
    enabled: !!role.data?.isAdmin,
    queryFn: async () =>
      (await supabase.from("events").select("*").order("starts_at", { ascending: false })).data ??
      [],
  });
  const tickets = useQuery({
    queryKey: ["admin-tickets"],
    enabled: !!role.data?.isAdmin,
    queryFn: async () => {
      const rows = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase
          .from("tickets")
          .select("*, events(title)")
          .order("created_at", { ascending: false })
          .order("id")
          .range(offset, offset + 499);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 500) return rows;
      }
    },
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-events"] });
    qc.invalidateQueries({ queryKey: ["public-events"] });
  };

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  async function save() {
    if (!editing) return;
    const r = schema.safeParse(editing.form);
    if (!r.success) return toast.error(r.error.issues[0]?.message ?? "Check your event details");
    const { price, price_honorable, price_sponsor, price_student, price_couple, price_honorable_couple, hidden, ...rest } = r.data;
    const opt = (v: string) => {
      if (!v.trim()) return null;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.round(n * 100) : NaN;
    };
    const ph = opt(price_honorable), ps = opt(price_sponsor), pst = opt(price_student), pc = opt(price_couple), phc = opt(price_honorable_couple);
    if ([ph, ps, pst, pc, phc].some((n) => Number.isNaN(n))) return toast.error("Enter valid category prices");
    const row = {
      ...rest,
      poster_url: rest.poster_url || null,
      zelle_qr_url: rest.zelle_qr_url || null,
      currency: rest.currency.toLowerCase(),
      price_cents: Math.round(price * 100),
      price_honorable_cents: ph,
      price_sponsor_cents: ps,
      price_student_cents: pst,
      price_couple_cents: pc,
      price_honorable_couple_cents: phc,
      hidden_ticket_types: hidden,
      starts_at: new Date(rest.starts_at).toISOString(),
      updated_at: new Date().toISOString(),
    };
    const { error } = editing.id
      ? await supabase.from("events").update(row).eq("id", editing.id)
      : await supabase.from("events").insert(row);
    if (error) return toast.error(error.message);
    toast.success("Event saved");
    setEditing(null);
    refresh();
    return undefined;
  }
  async function togglePublish(ev: Ev) {
    const { error } = await supabase
      .from("events")
      .update({ published: !ev.published })
      .eq("id", ev.id);
    error ? toast.error(error.message) : refresh();
  }
  async function remove(ev: Ev) {
    if (!confirm(`Delete "${ev.title}"? This also removes its ticket records.`)) return;
    const { error } = await supabase.from("events").delete().eq("id", ev.id);
    error ? toast.error(error.message) : (toast.success("Deleted"), refresh());
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) =>
    setEditing((e) => e && { ...e, form: { ...e.form, [k]: v } });
  const input =
    "w-full rounded-lg border border-input bg-muted/40 px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-3">
            <img src={logo} alt="Voice of Revival" className="h-9 w-auto" />
            <span className="hidden font-display uppercase sm:inline">Admin</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <ThemeToggle />
            <span className="hidden text-muted-foreground md:inline">{role.data?.email}</span>
            <button
              onClick={signOut}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 hover:bg-muted"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10">
        {role.isLoading ? null : !role.data?.isAdmin ? (
          <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-8 text-center">
            <h1 className="font-display text-3xl uppercase">No admin access</h1>
            <p className="mt-3 text-muted-foreground">
              Your account isn't an administrator. Contact the Voice of Revival team for access.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Dashboard</p>
                <h1 className="mt-2 font-display text-4xl uppercase">Events & Tickets</h1>
              </div>
              <button
                onClick={() => setEditing({ form: empty })}
                className="inline-flex items-center gap-2 rounded-lg bg-red-gradient px-5 py-3 text-sm font-bold uppercase tracking-widest text-primary-foreground shadow-glow"
              >
                <Plus className="h-4 w-4" /> New Event
              </button>
            </div>

            <AdminAnalytics />
            <TicketScanner />
            <AdminBookings />
            <AdminReceipts />
            <div className="mt-8 grid gap-4">
              {events.data?.length === 0 && (
                <p className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
                  No events yet - create your first one.
                </p>
              )}
              {events.data?.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center"
                >
                  {ev.poster_url ? (
                    <div className="h-20 w-full shrink-0 overflow-hidden rounded-md sm:w-32">
                      <PosterLightbox src={ev.poster_url} title={ev.title} />
                    </div>
                  ) : (
                    <div className="h-20 w-full rounded-md bg-muted sm:w-32" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-bold">{ev.title}</h3>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${ev.published ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                      >
                        {ev.published ? "Published" : "Draft"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatDate(ev.starts_at)} · {ev.venue}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatPrice(ev.price_cents, ev.currency)} · {ev.tickets_sold}/{ev.capacity}{" "}
                      sold
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      title={ev.published ? "Unpublish" : "Publish"}
                      onClick={() => togglePublish(ev)}
                      className="rounded-md border border-border p-2.5 hover:bg-muted"
                    >
                      {ev.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button
                      title="Edit"
                      onClick={() =>
                        setEditing({
                          id: ev.id,
                          form: {
                            title: ev.title,
                            description: ev.description,
                            poster_url: ev.poster_url ?? "",
                            starts_at: toLocal(ev.starts_at),
                            venue: ev.venue,
                            price: ev.price_cents / 100,
                            price_honorable: ev.price_honorable_cents == null ? "" : String(ev.price_honorable_cents / 100),
                            price_sponsor: dollars(ev.price_sponsor_cents),
                            price_student: dollars(ev.price_student_cents),
                            price_couple: dollars(ev.price_couple_cents),
                            price_honorable_couple: dollars(ev.price_honorable_couple_cents),
                            hidden: ev.hidden_ticket_types,
                            zelle_qr_url: ev.zelle_qr_url ?? "",
                            currency: ev.currency,
                            capacity: ev.capacity,
                            published: ev.published,
                          },
                        })
                      }
                      className="rounded-md border border-border p-2.5 hover:bg-muted"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      title="Delete"
                      onClick={() => remove(ev)}
                      className="rounded-md border border-border p-2.5 text-destructive hover:bg-muted"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <AdminTickets events={events.data ?? []} tickets={tickets.data ?? []} />
            <AdminLiveLinks />
          </>
        )}
      </main>

      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur-md"
          onClick={() => setEditing(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl animate-rise overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl uppercase">
                {editing.id ? "Edit event" : "New event"}
              </h2>
              <button aria-label="Close" onClick={() => setEditing(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2 text-sm font-semibold">
                Title
                <input
                  className={`${input} mt-1.5`}
                  value={editing.form.title}
                  onChange={(e) => set("title", e.target.value)}
                />
              </label>
              <label className="sm:col-span-2 text-sm font-semibold">
                Description
                <textarea
                  rows={4}
                  className={`${input} mt-1.5`}
                  value={editing.form.description}
                  onChange={(e) => set("description", e.target.value)}
                />
              </label>
              <label className="sm:col-span-2 text-sm font-semibold">
                Poster image
                <input
                  type="file"
                  accept="image/*"
                  className={`${input} mt-1.5`}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      try {
                        set("poster_url", await shrinkImage(f));
                      } catch {
                        toast.error("Could not read that image");
                      }
                    }
                  }}
                />
                {editing.form.poster_url && (
                  <span className="mt-2 flex items-center gap-3">
                    <img
                      src={editing.form.poster_url}
                      alt=""
                      className="h-20 w-32 rounded-md object-cover"
                    />
                    <button
                      type="button"
                      className="text-xs underline"
                      onClick={() => set("poster_url", "")}
                    >
                      Remove
                    </button>
                  </span>
                )}
              </label>
              <label className="text-sm font-semibold">
                Date & time
                <input
                  type="datetime-local"
                  className={`${input} mt-1.5`}
                  value={editing.form.starts_at}
                  onChange={(e) => set("starts_at", e.target.value)}
                />
              </label>
              <label className="text-sm font-semibold">
                Venue
                <input
                  className={`${input} mt-1.5`}
                  value={editing.form.venue}
                  onChange={(e) => set("venue", e.target.value)}
                />
              </label>
              <fieldset className="sm:col-span-2 rounded-lg border border-border p-4">
                <legend className="px-1 text-sm font-semibold">Ticket types & prices</legend>
                <p className="text-xs text-muted-foreground">Leave a price empty if the type is not sold. Untick Visible to hide it from buyers.</p>
                <div className="mt-3 grid gap-3">
                  {TICKET_TYPES.map((t) => {
                    const f = PRICE_FIELD[t];
                    const visible = !editing.form.hidden.includes(t);
                    return (
                      <div key={t} className="grid grid-cols-[minmax(0,1fr)_7rem_auto] items-center gap-3 text-sm">
                        <span className="min-w-0 font-semibold">{TICKET_LABELS[t]}</span>
                        <input type="number" min={0} step="0.01" aria-label={`${TICKET_LABELS[t]} price`} placeholder="Price" className={input} value={String(editing.form[f])} onChange={(e) => set(f, e.target.value)} />
                        <label className="flex items-center gap-2 text-xs font-semibold">
                          <input type="checkbox" aria-label={`${TICKET_LABELS[t]} visible`} className="h-4 w-4 accent-primary" checked={visible}
                            onChange={(e) => set("hidden", e.target.checked ? editing.form.hidden.filter((h) => h !== t) : [...editing.form.hidden, t])} />
                          Visible
                        </label>
                      </div>
                    );
                  })}
                </div>
              </fieldset>
              <fieldset className="sm:col-span-2 rounded-lg border border-border p-4">
                <legend className="px-1 text-sm font-semibold">Zelle QR code</legend>
                <p className="text-xs text-muted-foreground">Shown to buyers who choose Pay with Zelle for this event. Remove it to switch Zelle off for this event.</p>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  {zelleSrc(editing.form.zelle_qr_url) ? (
                    <img src={zelleSrc(editing.form.zelle_qr_url) ?? ""} alt="Zelle QR code for this event" className="h-28 w-28 rounded-md border border-border bg-white object-contain p-1" />
                  ) : (
                    <span className="text-sm text-muted-foreground">No Zelle code - Zelle is off for this event.</span>
                  )}
                  <div className="grid gap-2 text-sm">
                    <input
                      type="file"
                      accept="image/*"
                      aria-label="Upload Zelle QR code"
                      className={input}
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          try {
                            set("zelle_qr_url", await shrinkImage(f));
                          } catch {
                            toast.error("Could not read that image");
                          }
                        }
                      }}
                    />
                    <span className="flex gap-4">
                      <button type="button" className="text-xs underline" onClick={() => set("zelle_qr_url", DEFAULT_ZELLE)}>Use Voice of Revival code</button>
                      <button type="button" className="text-xs underline" onClick={() => set("zelle_qr_url", "")}>Remove</button>
                    </span>
                  </div>
                </div>
              </fieldset>
              <label className="text-sm font-semibold">
                Currency
                <input
                  maxLength={3}
                  className={`${input} mt-1.5 uppercase`}
                  value={editing.form.currency}
                  onChange={(e) => set("currency", e.target.value)}
                />
              </label>
              <label className="text-sm font-semibold">
                Total tickets
                <input
                  type="number"
                  min={0}
                  className={`${input} mt-1.5`}
                  value={String(editing.form.capacity)}
                  onChange={(e) => set("capacity", e.target.value)}
                />
              </label>
              <label className="flex items-center gap-3 self-end pb-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  checked={editing.form.published}
                  onChange={(e) => set("published", e.target.checked)}
                />{" "}
                Published (visible on site)
              </label>
            </div>
            <div className="mt-8 flex justify-end gap-3">
              <button
                onClick={() => setEditing(null)}
                className="rounded-lg border border-border px-5 py-2.5 text-sm hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={save}
                className="rounded-lg bg-red-gradient px-6 py-2.5 text-sm font-bold uppercase tracking-widest text-primary-foreground shadow-glow"
              >
                Save event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function shrinkImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      const context = c.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(img.src);
        reject(new Error("Image processing unavailable"));
        return;
      }
      context.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
