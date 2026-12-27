import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ZelleCode } from "@/components/event-booking";
import { formatDate, formatPrice } from "@/components/events-section";
import { zelleSrc, type BookingStatus } from "@/lib/bookings";
import { tokenSchema } from "@/lib/receipts";
import { ticketLabel } from "@/lib/ticket-types";

export const Route = createFileRoute("/bookings/$token")({
  head: () => ({
    meta: [
      { title: "Your Booking - Voice of Revival" },
      { name: "description", content: "Check your Voice of Revival event booking and collect your ticket once payment is confirmed." },
      { property: "og:title", content: "Your Booking - Voice of Revival" },
      { property: "og:description", content: "Private event booking status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: BookingPage,
});

const STATUS = { pending: "Awaiting payment", paid: "Payment confirmed", cancelled: "Booking cancelled" } as const;

function BookingPage() {
  const { token } = Route.useParams();
  const q = useQuery({
    queryKey: ["booking", token],
    retry: false,
    refetchInterval: (query) => (query.state.data?.status === "pending" ? 15000 : false),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_ticket_booking", { p_token: tokenSchema.parse(token) });
      if (error || !data) throw new Error("Booking not found");
      return data as unknown as BookingStatus;
    },
  });
  const b = q.data;
  const zelle = b && b.status === "pending" && b.payment_method === "zelle" ? zelleSrc(b.event.zelle_qr_url) : null;
  const row = "flex justify-between gap-4";
  return (
    <main className="min-h-screen bg-background px-5 py-12">
      {b ? (
        <article className="mx-auto grid w-full max-w-sm gap-4 rounded-lg border border-border bg-card p-6 text-sm shadow-sm">
          <div className="text-center">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Booking reference</p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-primary">{b.reference}</p>
            <p role="status" className="mt-2 text-xs font-bold uppercase tracking-widest">{STATUS[b.status]}</p>
          </div>
          <hr className="border-t border-dashed border-border" />
          <div>
            <p className="font-bold">{b.event.title}</p>
            <p className="text-xs text-muted-foreground">{formatDate(b.event.starts_at)} · {b.event.venue}</p>
          </div>
          <div className="grid gap-1">
            <p className={row}><span className="text-muted-foreground">Name</span><span>{b.name}</span></p>
            <p className={row}><span className="text-muted-foreground">Ticket</span><span className="text-right">{ticketLabel(b.ticket_type)} x{b.quantity}</span></p>
            <p className={row}><span className="text-muted-foreground">Payment</span><span>{b.payment_method === "zelle" ? "Zelle" : "In person"}</span></p>
            <p className={`${row} text-base font-bold`}><span>{b.status === "paid" ? "Paid" : "Amount due"}</span><span>{formatPrice(b.amount_cents, b.currency)}</span></p>
          </div>
          {b.status === "paid" && b.receipt_token ? (
            <Button asChild className="min-h-11">
              <Link to="/receipts/$token" params={{ token: b.receipt_token }}>View my ticket & receipt</Link>
            </Button>
          ) : b.status === "pending" ? (
            <>
              {zelle && <ZelleCode src={zelle} note={`Write ${b.reference} in the memo so we can match your payment.`} />}
              <p className="text-muted-foreground">
                {b.payment_method === "zelle"
                  ? "Your ticket appears here once our team confirms your Zelle payment."
                  : "Pay the Voice of Revival team in person and give them this reference. Your ticket appears here once they confirm your payment."}
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">This booking was cancelled and no ticket was issued. Contact Voice of Revival if you believe this is a mistake.</p>
          )}
        </article>
      ) : (
        <p className="text-center" role={q.isError ? "alert" : "status"}>
          {q.isError ? "Booking unavailable. Check your private booking link." : "Loading your booking…"}
        </p>
      )}
      <div className="mt-8 text-center"><Link to="/" className="text-primary">Return to Voice of Revival</Link></div>
    </main>
  );
}
