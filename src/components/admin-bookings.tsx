import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, RefreshCw, X } from "lucide-react";
import { Button } from "./ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatPrice } from "./events-section";
import { ticketLabel } from "@/lib/ticket-types";

export function AdminBookings() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("pending");
  const [busy, setBusy] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ["admin-bookings"],
    queryFn: async () => {
      const rows = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase.from("ticket_bookings").select("*, events(title)")
          .order("created_at", { ascending: false }).order("id").range(offset, offset + 499);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 500) return rows;
      }
    },
  });
  const rows = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (q.data ?? []).filter((b) => (!status || b.status === status) &&
      (!s || [b.reference, b.name, b.email, b.phone].some((v) => v.toLowerCase().includes(s))));
  }, [q.data, search, status]);

  async function review(id: string, reference: string, action: "paid" | "cancelled") {
    const ask = action === "paid"
      ? `Confirm you received payment for ${reference}? This issues the ticket and cannot be undone.`
      : `Cancel booking ${reference}? No ticket will be issued.`;
    if (!confirm(ask)) return;
    setBusy(id);
    const { error } = await supabase.rpc("review_ticket_booking", { p_booking_id: id, p_action: action });
    setBusy(null);
    if (error) { toast.error(error.message); return; }
    toast.success(action === "paid" ? `${reference} marked paid - ticket issued` : `${reference} cancelled`);
    void qc.invalidateQueries();
  }

  const sel = "rounded-lg border border-input bg-muted/40 px-3 py-2 text-sm";
  return (
    <section className="mt-12 border-t border-border pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl uppercase">Bookings awaiting payment</h2>
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Search bookings" placeholder="Reference, name or email" className={sel} value={search} onChange={(e) => setSearch(e.target.value)} />
          <select aria-label="Booking status" className={sel} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="pending">Pending</option><option value="paid">Paid</option><option value="cancelled">Cancelled</option><option value="">All</option>
          </select>
          <Button variant="outline" size="icon" aria-label="Refresh bookings" title="Refresh bookings" onClick={() => void q.refetch()}><RefreshCw /></Button>
        </div>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">Mark a booking paid only after you have received the cash or seen the Zelle payment. The buyer's ticket and entry QR codes are issued at that moment.</p>
      {q.isError && <p role="alert" className="mt-4 text-destructive">Bookings could not load.</p>}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted-foreground">
            <tr><th className="py-3 pr-3">Reference</th><th className="pr-3">Event</th><th className="pr-3">Buyer</th><th className="pr-3">Ticket</th><th className="pr-3">Amount</th><th className="pr-3">Method</th><th className="pr-3">Booked</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-b border-border align-top">
                <td className="py-3 pr-3 font-mono font-bold">{b.reference}</td>
                <td className="py-3 pr-3">{b.events?.title}</td>
                <td className="py-3 pr-3">{b.name}<div className="text-xs text-muted-foreground">{b.email}{b.phone ? ` · ${b.phone}` : ""}</div></td>
                <td className="py-3 pr-3">{ticketLabel(b.ticket_type)} x{b.quantity}</td>
                <td className="py-3 pr-3">{formatPrice(b.amount_cents, b.currency)}</td>
                <td className="py-3 pr-3">{b.payment_method === "zelle" ? "Zelle" : "In person"}</td>
                <td className="py-3 pr-3 whitespace-nowrap">{formatDate(b.created_at)}</td>
                <td className="py-3">
                  {b.status === "pending" ? (
                    <div className="flex gap-2">
                      <Button size="sm" disabled={busy === b.id} onClick={() => void review(b.id, b.reference, "paid")}><Check /> Mark paid</Button>
                      <Button size="sm" variant="outline" disabled={busy === b.id} aria-label={`Cancel ${b.reference}`} onClick={() => void review(b.id, b.reference, "cancelled")}><X /> Cancel</Button>
                    </div>
                  ) : <span className="font-bold uppercase text-xs tracking-widest">{b.status}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!q.isLoading && !rows.length && <p className="mt-5 text-muted-foreground">No bookings match.</p>}
    </section>
  );
}
