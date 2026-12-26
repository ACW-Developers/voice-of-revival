import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { Button } from "./ui/button";
import { formatDate, formatPrice } from "./events-section";
import { TICKET_TYPES, TICKET_LABELS, ticketLabel } from "@/lib/ticket-types";
import type { Tables } from "@/integrations/supabase/types";
import { deliverSpreadsheet, spreadsheetBlob, type SpreadsheetCell, type SpreadsheetFormat } from "@/lib/spreadsheet-export";

type T = Tables<"tickets"> & { events: { title: string } | null };
const EXPORT_HEADINGS = ["Ticket Code", "Event", "Ticket Type", "Buyer Name", "Buyer Email", "Quantity", "Amount Paid", "Currency", "Payment Status", "Purchase Date (UTC)"];
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function AdminTickets({ events, tickets }: { events: Tables<"events">[]; tickets: T[] }) {
  const [eventId, setEventId] = useState("");
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [format, setFormat] = useState<SpreadsheetFormat>("xlsx");
  const rows = useMemo(() => tickets.filter((t) => {
    const day = new Date(t.created_at).toLocaleDateString("en-CA");
    return (!eventId || t.event_id === eventId) && (!type || t.ticket_type === type) && (!from || day >= from) && (!to || day <= to);
  }), [tickets, eventId, type, from, to]);
  const summary = TICKET_TYPES.map((k) => {
    const r = rows.filter((t) => t.ticket_type === k && t.payment_status === "paid");
    return { k, qty: r.reduce((n, t) => n + t.quantity, 0), cents: r.reduce((n, t) => n + t.amount_cents, 0) };
  });
  const cur = rows[0]?.currency ?? "usd";

  function print() {
    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) return;
    const ev = events.find((e) => e.id === eventId)?.title ?? "All events";
    w.document.write(`<!doctype html><title>Ticket sales</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{font-size:20px;margin:0}p{color:#555;font-size:12px}table{width:100%;border-collapse:collapse;font-size:12px;margin-top:12px}th,td{border:1px solid #ccc;padding:6px;text-align:left}th{background:#f2f2f2}</style>
<h1>Voice of Revival - Ticket sales</h1><p>${esc(ev)} · ${esc(type ? TICKET_LABELS[type as keyof typeof TICKET_LABELS] : "All types")} · ${esc(from || "start")} to ${esc(to || "today")} · Printed ${esc(new Date().toLocaleString())}</p>
<p>${summary.map((s) => `${TICKET_LABELS[s.k]}: ${s.qty} tickets, ${esc(formatPrice(s.cents, cur))}`).join(" · ")}</p>
<table><tr><th>Code</th><th>Event</th><th>Type</th><th>Buyer</th><th>Email</th><th>Qty</th><th>Paid</th><th>Status</th><th>Date</th></tr>
${rows.map((t) => `<tr><td>${esc(t.ticket_code)}</td><td>${esc(t.events?.title)}</td><td>${esc(ticketLabel(t.ticket_type))}</td><td>${esc(t.buyer_name)}</td><td>${esc(t.buyer_email)}</td><td>${t.quantity}</td><td>${esc(formatPrice(t.amount_cents, t.currency))}</td><td>${esc(t.payment_status)}</td><td>${esc(formatDate(t.created_at))}</td></tr>`).join("")}</table>`);
    w.document.close(); w.focus(); w.print();
  }
  function exportTickets() {
    const data: SpreadsheetCell[][] = rows.map((t) => [
      t.ticket_code, t.events?.title ?? "", ticketLabel(t.ticket_type), t.buyer_name ?? "", t.buyer_email ?? "",
      t.quantity, t.amount_cents / 100, t.currency.toUpperCase(), t.payment_status, new Date(t.created_at).toISOString(),
    ]);
    const blob = spreadsheetBlob(format, EXPORT_HEADINGS, data);
    void deliverSpreadsheet(blob, `voice-of-revival-ticket-sales-${new Date().toISOString().slice(0, 10)}.${format}`);
  }
  const sel = "rounded-lg border border-input bg-muted/40 px-3 py-2 text-sm";
  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl uppercase">Ticket sales</h2>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Export format" className={sel} value={format} onChange={(e) => setFormat(e.target.value as SpreadsheetFormat)}>
            <option value="xlsx">Excel (.xlsx)</option><option value="csv">CSV</option>
          </select>
          <Button variant="outline" onClick={exportTickets} disabled={!rows.length}><Download /> Export</Button>
          <Button variant="outline" onClick={print} disabled={!rows.length}><Printer /> Print</Button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <select aria-label="Filter by event" className={sel} value={eventId} onChange={(e) => setEventId(e.target.value)}>
          <option value="">All events</option>{events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
        </select>
        <select aria-label="Filter by ticket type" className={sel} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All ticket types</option>{TICKET_TYPES.map((k) => <option key={k} value={k}>{TICKET_LABELS[k]}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm">From <input aria-label="From date" type="date" className={sel} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="flex items-center gap-2 text-sm">To <input aria-label="To date" type="date" className={sel} value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {summary.map((s) => <div key={s.k} className="rounded-lg border border-border bg-card p-4"><p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{TICKET_LABELS[s.k]}</p><p className="mt-1 text-xl font-bold">{s.qty} sold</p><p className="text-sm text-muted-foreground">{formatPrice(s.cents, cur)}</p></div>)}
      </div>
      <div className="mt-4 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted text-xs uppercase tracking-widest text-muted-foreground">
            <tr><th className="p-3">Code</th><th className="p-3">Event</th><th className="p-3">Type</th><th className="p-3">Buyer</th><th className="p-3">Qty</th><th className="p-3">Paid</th><th className="p-3">Date</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">No tickets match these filters.</td></tr>}
            {rows.map((t) => (
              <tr key={t.id} className="border-t border-border">
                <td className="p-3 font-mono font-bold text-primary">{t.ticket_code}</td>
                <td className="p-3">{t.events?.title}</td>
                <td className="p-3">{ticketLabel(t.ticket_type)}</td>
                <td className="p-3">{t.buyer_name ?? "-"}<div className="text-xs text-muted-foreground">{t.buyer_email}</div></td>
                <td className="p-3">{t.quantity}</td>
                <td className="p-3">{formatPrice(t.amount_cents, t.currency)}</td>
                <td className="p-3 whitespace-nowrap">{formatDate(t.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
