export const TICKET_TYPES = ["student", "general", "couple", "honorable", "honorable_couple", "sponsor"] as const;
export type TicketType = (typeof TICKET_TYPES)[number];
export const TICKET_LABELS: Record<TicketType, string> = {
  student: "Kuba Student",
  general: "Regular",
  couple: "Couple",
  honorable: "Honorable Members – Single",
  honorable_couple: "Honorable Members – Couple",
  sponsor: "Sponsor",
};
type PricedEvent = {
  price_cents: number;
  price_honorable_cents: number | null;
  price_sponsor_cents: number | null;
  price_student_cents?: number | null;
  price_couple_cents?: number | null;
  price_honorable_couple_cents?: number | null;
  hidden_ticket_types?: string[] | null;
};
/** Price in cents for a ticket type, or null when it has no price or the admin has hidden it. */
export function ticketPrice(ev: PricedEvent, type: TicketType): number | null {
  if (ev.hidden_ticket_types?.includes(type)) return null;
  const prices: Record<TicketType, number | null | undefined> = {
    student: ev.price_student_cents,
    general: ev.price_cents,
    couple: ev.price_couple_cents,
    honorable: ev.price_honorable_cents,
    honorable_couple: ev.price_honorable_couple_cents,
    sponsor: ev.price_sponsor_cents,
  };
  return prices[type] ?? null;
}
export function offeredTypes(ev: PricedEvent): TicketType[] {
  return TICKET_TYPES.filter((t) => ticketPrice(ev, t) !== null);
}
export function ticketLabel(type: string | null | undefined) {
  return TICKET_LABELS[(type ?? "general") as TicketType] ?? "Regular";
}
