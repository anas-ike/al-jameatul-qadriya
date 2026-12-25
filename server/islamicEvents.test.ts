import { afterEach, describe, expect, it, vi } from "vitest";
import { clearIslamicEventsCache, getUpcomingIslamicEvents } from "./islamicEvents";

afterEach(() => { clearIslamicEventsCache(); vi.restoreAllMocks(); });

describe("automatic Islamic event dates", () => {
  it("converts configured Hijri dates and removes dates that have passed", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("04-11-2026")) return new Response(JSON.stringify({ data: { hijri: { year: "1448" } } }), { status: 200 });
      if (url.includes("hToGCalendar/5/1448")) return new Response(JSON.stringify({ data: [{ hijri: { day: "25" }, gregorian: { date: "01-11-2026" } }, { hijri: { day: "26" }, gregorian: { date: "20-11-2026" } }] }), { status: 200 });
      if (url.includes("hToGCalendar/5/1449")) return new Response(JSON.stringify({ data: [{ hijri: { day: "25" }, gregorian: { date: "10-11-2027" } }, { hijri: { day: "26" }, gregorian: { date: "20-11-2027" } }] }), { status: 200 });
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    }) as unknown as typeof fetch;
    const events = await getUpcomingIslamicEvents({ enabled: true, endpoint: "https://calendar.example/hToG/{date}", currentDateEndpoint: "https://calendar.example/gToH/{date}", calendarEndpoint: "https://calendar.example/hToGCalendar/{month}/{year}", timezone: "Asia/Kolkata", adjustment: 0, events: [{ key: "passed", month: 5, day: 25, titleEn: "Passed date" }, { key: "upcoming", month: 5, day: 26, titleEn: "Upcoming date" }] }, new Date("2026-11-04T12:00:00.000Z"), fetcher);
    expect(events).toHaveLength(1);
    expect(events[0]?.titleEn).toBe("Upcoming date");
    expect(events[0]?.eventDate).toEqual(new Date("2026-11-20T12:00:00.000Z"));
  });
});
