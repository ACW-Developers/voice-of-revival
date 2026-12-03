export const TICKET_TYPES = ["general", "honorable", "sponsor"] as const;
export type TicketType = (typeof TICKET_TYPES)[number];
export const TICKET_LABELS: Record<TicketType, string> = { general: "General", honorable: "Honorable", sponsor: "Sponsors" };
type PricedEvent = { price_cents: number; price_honorable_cents: number | null; price_sponsor_cents: number | null };
/** Price in cents for a category, or null when the event does not offer it. General always uses the base price. */
export function ticketPrice(ev: PricedEvent, type: TicketType): number | null {
  if (type === "general") return ev.price_cents;
  return type === "honorable" ? ev.price_honorable_cents : ev.price_sponsor_cents;
}
export function offeredTypes(ev: PricedEvent): TicketType[] {
  return TICKET_TYPES.filter((t) => ticketPrice(ev, t) !== null);
}
export function ticketLabel(type: string | null | undefined) {
  return TICKET_LABELS[(type ?? "general") as TicketType] ?? "General";
}
