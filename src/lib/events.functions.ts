import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireLivePayment } from "./payment-mode";
import { getRequest } from "@tanstack/react-start/server";
import { TICKET_TYPES, ticketPrice, TICKET_LABELS } from "./ticket-types";

export function publicDb() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) throw new Error("Website connection is not configured.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function stripe(
  path: string,
  init?: { method?: string; body?: URLSearchParams },
): Promise<any> {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) throw new Error("Online ticketing is not configured yet.");
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    ...(init?.body ? { body: init.body } : {}),
  });
  const json = await res.json();
  if (!res.ok) {
    console.error("Stripe error", json?.error?.message);
    throw new Error("Payment service error. Please try again.");
  }
  return json;
}

export const createTicketCheckout = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        eventId: z.string().uuid(),
        quantity: z.number().int().min(1).max(10),
        origin: z.string().url(),
        ticketType: z.enum(TICKET_TYPES).default("general"),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { data: ev } = await publicDb()
      .from("events")
      .select("*")
      .eq("id", data.eventId)
      .eq("published", true)
      .maybeSingle();
    if (!ev) throw new Error("Event not found.");
    const unit = ticketPrice(ev, data.ticketType);
    if (unit === null) throw new Error("This ticket type is not available.");
    if (unit <= 0) throw new Error("This ticket type is free - no purchase needed.");
    if (ev.capacity - ev.tickets_sold < data.quantity) throw new Error("Not enough tickets left.");
    const origin = new URL(getRequest().url).origin;
    const body = new URLSearchParams({
      mode: "payment",
      success_url: `${origin}/tickets/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/#events`,
      "line_items[0][quantity]": String(data.quantity),
      "line_items[0][price_data][currency]": ev.currency,
      "line_items[0][price_data][unit_amount]": String(unit),
      "line_items[0][price_data][product_data][name]": `${TICKET_LABELS[data.ticketType]} Ticket - ${ev.title}`,
      "metadata[event_id]": ev.id,
      "metadata[quantity]": String(data.quantity),
      "metadata[ticket_type]": data.ticketType,
    });
    const session = requireLivePayment(await stripe("checkout/sessions", { method: "POST", body }));
    return { url: session.url as string };
  });

export const confirmTicket = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ sessionId: z.string().regex(/^cs_[a-zA-Z0-9_]+$/).max(255) }).parse(d))
  .handler(async ({ data }) => {
    const { confirmPaidSession } = await import("./payment-processing.server");
    return confirmPaidSession(data.sessionId, "ticket");
  });
