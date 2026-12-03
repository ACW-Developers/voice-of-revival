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
  it("labels sponsor as Sponsors", () => expect(ticketLabel("sponsor")).toBe("Sponsors"));
});
