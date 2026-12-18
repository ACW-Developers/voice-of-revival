import { describe, it, expect } from "vitest";
import { ticketPrice, offeredTypes, ticketLabel } from "@/lib/ticket-types";
const ev = { price_cents: 3000, price_honorable_cents: 5000, price_sponsor_cents: null };
describe("ticket categories", () => {
  it("general uses base price", () => expect(ticketPrice(ev, "general")).toBe(3000));
  it("honorable uses its own price", () => expect(ticketPrice(ev, "honorable")).toBe(5000));
  it("unset category is not offered", () => {
    expect(ticketPrice(ev, "sponsor")).toBeNull();
    expect(offeredTypes(ev)).toEqual(["general", "honorable"]);
  });
  it("labels the six types", () => {
    expect(ticketLabel("student")).toBe("Kuba Student");
    expect(ticketLabel("general")).toBe("Regular");
    expect(ticketLabel("honorable_couple")).toBe("Honorable Members – Couple");
    expect(ticketLabel("sponsor")).toBe("Sponsor");
  });
  it("hidden type is not offered even with a price", () => {
    const e = { ...ev, price_couple_cents: 4000, hidden_ticket_types: ["honorable"] };
    expect(offeredTypes(e)).toEqual(["general", "couple"]);
    expect(ticketPrice(e, "honorable")).toBeNull();
  });
});
