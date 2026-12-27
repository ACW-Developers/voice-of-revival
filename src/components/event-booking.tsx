import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Banknote, Loader2, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { bookingSchema, zelleSrc, type BookingCreated, type BookingMethod } from "@/lib/bookings";
import { TICKET_LABELS, type TicketType } from "@/lib/ticket-types";
import { formatPrice } from "./events-section";

export function ZelleCode({ src, note }: { src: string; note?: string }) {
  return (
    <div className="rounded-lg border border-border bg-white p-4 text-center text-neutral-900">
      <img src={src} alt="Zelle QR code for Voice of Revival" className="mx-auto h-56 w-56 object-contain" />
      <p className="mt-2 text-sm font-semibold">Scan this code in your bank's app to pay with Zelle</p>
      {note && <p className="mt-1 text-xs">{note}</p>}
    </div>
  );
}

export function ManualPayment({ ev, type, qty, unit }: { ev: Tables<"events">; type: TicketType; qty: number; unit: number }) {
  const qc = useQueryClient();
  const [method, setMethod] = useState<BookingMethod | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<BookingCreated | null>(null);
  const zelle = zelleSrc(ev.zelle_qr_url);
  const total = formatPrice(unit * qty, ev.currency);
  const open = (m: BookingMethod) => { setDone(null); setError(""); setMethod(m); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!method) return;
    const r = bookingSchema.safeParse(form);
    if (!r.success) { setError(r.error.issues[0]?.message ?? "Check your details"); return; }
    setBusy(true); setError("");
    const { data, error: err } = await supabase.rpc("create_ticket_booking", {
      p_event_id: ev.id, p_ticket_type: type, p_quantity: qty, p_name: r.data.name, p_email: r.data.email, p_phone: r.data.phone, p_method: method,
    });
    setBusy(false);
    if (err || !data) { setError(err?.message || "Your booking could not be saved. Please try again."); return; }
    setDone(data as unknown as BookingCreated);
    void qc.invalidateQueries({ queryKey: ["admin-bookings"] });
  }

  const outline = "min-h-11 flex-1 rounded-lg text-xs font-bold uppercase tracking-wider";
  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" className={outline} disabled={unit <= 0} onClick={() => open("physical")}>
          <Banknote /> Book & Pay Physically
        </Button>
        {zelle && (
          <Button variant="outline" className={outline} disabled={unit <= 0} onClick={() => open("zelle")}>
            <QrCode /> Pay with Zelle
          </Button>
        )}
      </div>
      <Dialog open={method !== null} onOpenChange={(o) => { if (!o) setMethod(null); }}>
        <DialogContent className="max-h-[94svh] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-lg">
          <DialogTitle className="pr-8 font-display text-2xl uppercase">
            {done ? "Booking received" : method === "zelle" ? "Pay with Zelle" : "Book & Pay Physically"}
          </DialogTitle>
          <DialogDescription>
            {ev.title} · {TICKET_LABELS[type]} x{qty} · <span className="font-bold text-foreground">{total}</span>
          </DialogDescription>
          {done ? (
            <div className="grid gap-4">
              <div className="rounded-lg border border-dashed border-primary/60 p-4 text-center">
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Your booking reference</p>
                <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-primary" data-testid="booking-reference">{done.reference}</p>
              </div>
              {method === "zelle" && zelle ? (
                <ZelleCode src={zelle} note={`Send ${total} and write ${done.reference} in the memo so we can match your payment.`} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Pay {total} to the Voice of Revival team in person and give them this reference.
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                Your ticket is issued as soon as our team confirms your payment. Keep the link below to check your booking and collect your ticket.
              </p>
              <Button asChild className="min-h-11">
                <Link to="/bookings/$token" params={{ token: done.access_token }}>View my booking</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-4" noValidate>
              {method === "zelle" && zelle && <ZelleCode src={zelle} note={`Amount due: ${total}. Book below to get the reference for your Zelle memo.`} />}
              {method === "physical" && (
                <p className="text-sm text-muted-foreground">
                  Reserve now and pay in person. You will get a booking reference; your ticket is issued once our team confirms your payment.
                </p>
              )}
              <div className="grid gap-1.5">
                <Label htmlFor={`bk-name-${ev.id}`}>Full name</Label>
                <Input id={`bk-name-${ev.id}`} autoComplete="name" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor={`bk-email-${ev.id}`}>Email</Label>
                <Input id={`bk-email-${ev.id}`} type="email" autoComplete="email" maxLength={255} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor={`bk-phone-${ev.id}`}>Phone (optional)</Label>
                <Input id={`bk-phone-${ev.id}`} type="tel" autoComplete="tel" maxLength={30} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={busy} className="min-h-11">
                {busy && <Loader2 className="animate-spin" />} Get booking reference
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
