import type { PaymentReceipt } from "./receipts";
import logo from "@/assets/vor_logo.png";
import { ticketLabel } from "./ticket-types";

export async function receiptPdf(receipt: PaymentReceipt) {
  const [{ PDFDocument, StandardFonts, rgb }, QRCode] = await Promise.all([import("pdf-lib"), import("qrcode")]);
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Courier);
  const bold = await pdf.embedFont(StandardFonts.CourierBold);
  const image = await pdf.embedPng(await (await fetch(logo)).arrayBuffer());
  const d = receipt.details;
  const safe = (s: string) => s.replace(/[^\x20-\x7e]/g, "?");
  const money = (c: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: d.currency }).format(c / 100);
  const ticket = receipt.kind === "ticket";
  const qty = d.quantity ?? 1;
  const W = 227, M = 12, inner = W - 2 * M;
  const admissions = ticket ? receipt.admissions : [null];
  for (const admission of admissions) {
    const page = pdf.addPage([W, 600]);
    let y = 588;
    const fit = (s: string, f: typeof font, size: number) => { let t = safe(s); while (t && f.widthOfTextAtSize(t, size) > inner) t = t.slice(0, -1); return t; };
    const center = (s: string, size = 8, strong = false) => { const f = strong ? bold : font; const t = fit(s, f, size); page.drawText(t, { x: (W - f.widthOfTextAtSize(t, size)) / 2, y, size, font: f }); y -= size + 4; };
    const row = (k: string, v: string, size = 8, strong = false) => { const f = strong ? bold : font; const vv = fit(v, f, size); page.drawText(fit(k, f, size), { x: M, y, size, font: f }); page.drawText(vv, { x: W - M - f.widthOfTextAtSize(vv, size), y, size, font: f }); y -= size + 4; };
    const rule = () => { page.drawText("-".repeat(42), { x: M, y, size: 7, font, color: rgb(0.4, 0.4, 0.4) }); y -= 11; };
    const lw = 110, lh = image.height * (lw / image.width);
    page.drawImage(image, { x: (W - lw) / 2, y: y - lh, width: lw, height: lh }); y -= lh + 10;
    center(ticket ? "TICKET SALES RECEIPT" : "DONATION RECEIPT", 9, true);
    center(`STATUS: ${receipt.status.toUpperCase()}`, 8);
    rule();
    row("Receipt", receipt.id.slice(0, 8).toUpperCase());
    row("Date", new Date(d.paid_at ?? d.created_at).toLocaleString("en-US"));
    row("Customer", d.buyer_name ?? d.donor?.name ?? "Guest");
    center(d.buyer_email ?? d.donor?.email ?? "-", 7);
    rule();
    if (ticket && d.event) {
      center(d.event.title, 8, true);
      center(new Date(d.event.starts_at).toLocaleString("en-US"), 7);
      center(d.event.venue, 7);
      row(`${ticketLabel(d.ticket_type)} x${qty}`, money(Math.round(d.amount_cents / qty)));
      row("Ticket code", d.ticket_code ?? "-");
      row("Admission", `${admission?.seat} of ${qty}`);
    } else row(d.donor?.frequency === "monthly" ? "Monthly gift" : "One-time gift", money(d.amount_cents));
    rule();
    row("TOTAL PAID", money(d.amount_cents), 10, true);
    rule();
    const payload = admission ? `vor:ticket:${admission.token}` : `${window.location.origin}/receipts/${receipt.access_token}`;
    const qr = await pdf.embedPng(await QRCode.toDataURL(payload, { errorCorrectionLevel: "M", margin: 1, width: 300 }));
    page.drawImage(qr, { x: (W - 130) / 2, y: y - 130, width: 130, height: 130 }); y -= 140;
    center(admission ? "Valid for one entry only" : "Receipt verification - not a ticket", 7);
    center("Keep this receipt private", 7);
    center("THANK YOU - VOICE OF REVIVAL", 8, true);
    page.setMediaBox(0, y - 10, W, 600 - (y - 10));
    page.setCropBox(0, y - 10, W, 600 - (y - 10));
  }
  return new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
}
export async function deliverReceipt(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: "application/pdf" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as DOMException).name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob); const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}