import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import type { PaymentReceipt } from "@/lib/receipts";
import { receiptPdf, deliverReceipt } from "@/lib/receipt-pdf";
import { ticketLabel } from "@/lib/ticket-types";
import { formatDate, formatPrice } from "./events-section";
import logo from "@/assets/vor_logo.png";

function Row({ k, v, strong }: { k: string; v: React.ReactNode; strong?: boolean }) {
  return <div className={`flex justify-between gap-4 ${strong ? "text-base font-bold" : ""}`}><span className="text-muted-foreground">{k}</span><span className="text-right break-all">{v}</span></div>;
}
const Rule = () => <hr className="my-4 border-t border-dashed border-border" />;

export function PaymentReceiptView({ receipt }: { receipt: PaymentReceipt }) {
  const [codes, setCodes] = useState<string[]>([]);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void Promise.all([receiptPdf(receipt), import("qrcode").then(async (qr) => {
      const payloads = receipt.kind === "ticket" ? receipt.admissions.map(a => `vor:ticket:${a.token}`) : [`${window.location.origin}/receipts/${receipt.access_token}`];
      return Promise.all(payloads.map(p => qr.toDataURL(p, { width: 240, margin: 2 })));
    })]).then(([pdf, images]) => { if (active) { setBlob(pdf); setCodes(images); } }).catch(() => { if (active) setError("Receipt download could not prepare. Reload to try again."); });
    return () => { active = false; };
  }, [receipt]);
  const d = receipt.details;
  const qty = d.quantity ?? 1;
  const ticket = receipt.kind === "ticket";
  return <article className="mx-auto w-full max-w-sm rounded-lg border border-border bg-card p-6 font-mono text-sm shadow-sm">
    <div className="text-center"><img src={logo} alt="Voice of Revival" className="mx-auto w-32" />
      <p className="mt-3 text-xs uppercase tracking-widest text-muted-foreground">{ticket ? "Ticket sales receipt" : "Donation receipt"}</p>
      <p className="mt-1 text-xs font-bold uppercase text-primary">{receipt.status === "paid" ? "Payment confirmed" : receipt.status.replaceAll("_", " ")}</p></div>
    <Rule />
    <Row k="Receipt" v={receipt.id.slice(0, 8).toUpperCase()} />
    <Row k="Date" v={formatDate(d.paid_at ?? d.created_at)} />
    <Row k="Customer" v={d.buyer_name ?? d.donor?.name ?? "Guest"} />
    <Row k="Email" v={d.buyer_email ?? d.donor?.email ?? "-"} />
    <Rule />
    {ticket ? <>
      <p className="font-bold">{d.event?.title}</p>
      {d.event && <p className="text-xs text-muted-foreground">{formatDate(d.event.starts_at)} · {d.event.venue}</p>}
      <div className="mt-2"><Row k={`${ticketLabel(d.ticket_type)} x${qty}`} v={formatPrice(Math.round(d.amount_cents / qty), d.currency)} /></div>
      <Row k="Ticket code" v={d.ticket_code} />
    </> : <Row k={d.donor?.frequency === "monthly" ? "Monthly gift" : "One-time gift"} v={formatPrice(d.amount_cents, d.currency)} />}
    <Rule />
    <Row k="TOTAL PAID" v={formatPrice(d.amount_cents, d.currency)} strong />
    <Rule />
    <div className="grid gap-4">{codes.map((code, i) => <div key={code} className="text-center"><img src={code} alt={ticket ? `Admission ${i + 1} QR code` : "Private receipt QR code"} className="mx-auto h-40 w-40" /><p className="text-xs">{ticket ? `Admission ${i + 1} of ${qty} · ${receipt.admissions[i]?.redeemed_at ? "Redeemed" : "Not redeemed"}` : "Receipt verification"}</p></div>)}</div>
    <p className="mt-4 text-center text-xs text-muted-foreground">Thank you · Voice of Revival</p>
    {error && <p role="alert" className="mt-3 text-destructive">{error}</p>}
    <Button className="mt-5 w-full font-sans" disabled={!blob} onClick={() => { if (blob) void deliverReceipt(blob, `voice-of-revival-${receipt.kind}-${receipt.id}.pdf`); }}>{blob ? <Download /> : <Loader2 className="animate-spin" />} Download {ticket ? "ticket & receipt" : "receipt"}</Button>
  </article>;
}
