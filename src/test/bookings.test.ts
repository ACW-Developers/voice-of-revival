import { describe, it, expect } from "vitest";
import { bookingSchema, liveLinkSchema, zelleSrc, DEFAULT_ZELLE } from "@/lib/bookings";

describe("manual bookings and live link rules", () => {
  it("a booking needs a name and a valid email; phone is optional", () => {
    expect(bookingSchema.safeParse({ name: " ", email: "a@b.co", phone: "" }).success).toBe(false);
    expect(bookingSchema.safeParse({ name: "Amos", email: "not-an-email", phone: "" }).success).toBe(false);
    expect(bookingSchema.safeParse({ name: "Amos", email: "a@b.co", phone: "" }).success).toBe(true);
  });
  it("the live link must be an https link", () => {
    expect(liveLinkSchema.safeParse({ title: "", url: "https://youtube.com/live/abc" }).success).toBe(true);
    expect(liveLinkSchema.safeParse({ title: "", url: "http://youtube.com/live/abc" }).success).toBe(false);
    expect(liveLinkSchema.safeParse({ title: "", url: "javascript:alert(1)" }).success).toBe(false);
  });
  it("an event without a Zelle code shows none; the default shows the bundled code", () => {
    expect(zelleSrc(null)).toBeNull();
    expect(zelleSrc("https://evil.example/x.png")).toBeNull();
    expect(zelleSrc(DEFAULT_ZELLE)).toBeTruthy();
    expect(zelleSrc("data:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");
  });
});
