import { z } from "zod";
import zelleQr from "@/assets/zelle-qr.png";

/** Stored on an event to mean "use the Voice of Revival Zelle code bundled with the site". */
export const DEFAULT_ZELLE = "default";
/** Image to show for an event's Zelle code, or null when the event has none. */
export function zelleSrc(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value === DEFAULT_ZELLE) return zelleQr;
  return value.startsWith("data:image/") ? value : null;
}
export const bookingSchema = z.object({
  name: z.string().trim().min(1, "Enter your full name").max(100, "Name is too long"),
  email: z.string().trim().email("Enter a valid email address").max(255),
  phone: z.string().trim().max(30, "Phone number is too long"),
});
export const liveLinkSchema = z.object({
  title: z.string().trim().max(150, "Title is too long"),
  url: z.string().trim().max(500, "Link is too long").regex(/^https:\/\/\S+$/i, "Enter a full link starting with https://"),
});
export type BookingMethod = "physical" | "zelle";
export type BookingCreated = { reference: string; access_token: string; amount_cents: number; currency: string };
export type BookingStatus = {
  reference: string; status: "pending" | "paid" | "cancelled"; name: string; ticket_type: string; quantity: number;
  amount_cents: number; currency: string; payment_method: BookingMethod; created_at: string; receipt_token: string | null;
  event: { title: string; starts_at: string; venue: string; zelle_qr_url: string | null };
};
