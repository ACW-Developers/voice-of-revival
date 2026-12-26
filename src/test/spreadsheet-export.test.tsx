import type { ComponentProps } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { strFromU8, unzipSync } from "fflate";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminTickets } from "@/components/admin-tickets";
import { spreadsheetCsv } from "@/lib/spreadsheet-export";

type Props = ComponentProps<typeof AdminTickets>;
const events = [
  { id: "event-1", title: "Sound of Revival" },
  { id: "event-2", title: "Other Event" },
] as unknown as Props["events"];
const tickets = [
  {
    id: "ticket-1", event_id: "event-1", ticket_code: "ABC123", buyer_name: "Amos Clinton",
    buyer_email: "amos@example.com", quantity: 2, amount_cents: 6000, currency: "usd",
    payment_status: "paid", created_at: "2026-12-26T12:00:00.000Z", ticket_type: "general",
    stripe_session_id: "cs_1", events: { title: "Sound of Revival" },
  },
  {
    id: "ticket-2", event_id: "event-2", ticket_code: "XYZ789", buyer_name: "Other Buyer",
    buyer_email: "other@example.com", quantity: 1, amount_cents: 10000, currency: "usd",
    payment_status: "paid", created_at: "2026-12-25T12:00:00.000Z", ticket_type: "sponsor",
    stripe_session_id: "cs_2", events: { title: "Other Event" },
  },
] as unknown as Props["tickets"];

afterEach(() => {
  vi.restoreAllMocks();
});

function blobBytes(blob: Blob): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = reject;
    reader.readAsArrayBuffer(blob);
  });
}

function captureDownload() {
  let blob: Blob | undefined;
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn((value: Blob) => { blob = value; return "blob:export"; }),
  });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  vi.spyOn(globalThis, "setTimeout").mockImplementation(() => 0 as unknown as ReturnType<typeof setTimeout>);
  return () => {
    if (!blob) throw new Error("No spreadsheet was downloaded");
    return blob;
  };
}

describe("ticket sales spreadsheet export", () => {
  it("exports the filtered rows as CSV with headings and numeric amounts", async () => {
    const downloaded = captureDownload();
    render(<AdminTickets events={events} tickets={tickets} />);
    fireEvent.change(screen.getByLabelText("Filter by event"), { target: { value: "event-1" } });
    fireEvent.change(screen.getByLabelText("Export format"), { target: { value: "csv" } });
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    const blob = downloaded();
    expect(blob.type).toBe("text/csv;charset=utf-8");
    const csv = new TextDecoder().decode(await blobBytes(blob));
    expect(csv).toContain('"Ticket Code","Event","Ticket Type","Buyer Name","Buyer Email","Quantity","Amount Paid","Currency","Payment Status","Purchase Date (UTC)"');
    expect(csv).toContain('"ABC123","Sound of Revival","Regular","Amos Clinton","amos@example.com",2,60,"USD","paid","2026-12-26T12:00:00.000Z"');
    expect(csv).not.toContain("Other Event");
  });

  it("exports a valid xlsx worksheet with the same columns and values", async () => {
    const downloaded = captureDownload();
    render(<AdminTickets events={events} tickets={tickets} />);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    const blob = downloaded();
    expect(blob.type).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    const files = unzipSync(await blobBytes(blob));
    const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]!);
    expect(sheet).toContain("Ticket Code");
    expect(sheet).toContain("ABC123");
    expect(sheet).toContain("Other Event");
    expect(sheet).toContain("<v>60</v>");
    expect(sheet).not.toContain("<f>");
  });

  it("prevents text cells from becoming spreadsheet formulas in CSV", () => {
    expect(spreadsheetCsv(["Name"], [["=1+1"]])).toContain("\"'=1+1\"");
  });
});
