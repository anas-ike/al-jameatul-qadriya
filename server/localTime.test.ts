import { afterEach, describe, expect, it, vi } from "vitest";
import { clearLocalTimeCache, getClientIp, getLocalPrayerInfo } from "./localTime";

afterEach(() => { clearLocalTimeCache(); vi.restoreAllMocks(); });

describe("visitor-local prayer information", () => {
  it("prefers the visitor IP supplied by the reverse proxy", () => {
    const request = { headers: { "x-forwarded-for": "203.0.113.42, 10.0.0.1", "cf-connecting-ip": "198.51.100.7" }, socket: { remoteAddress: "127.0.0.1" } };
    expect(getClientIp(request as never)).toBe("198.51.100.7");
  });

  it("uses the IP timezone for the local date, Hijri date, and next prayer", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("ipwho.is")) return new Response(JSON.stringify({ success: true, city: "Tokyo", country: "Japan", latitude: 35.6762, longitude: 139.6503, timezone: { id: "Asia/Tokyo" } }), { status: 200 });
      return new Response(JSON.stringify({ code: 200, data: { timings: { Fajr: "04:45", Dhuhr: "12:10", Asr: "15:20", Maghrib: "17:40", Isha: "19:00" } } }), { status: 200 });
    }) as unknown as typeof fetch;
    const info = await getLocalPrayerInfo("203.0.113.42", new Date("2026-11-04T20:00:00.000Z"), fetcher);
    expect(info.city).toBe("Tokyo");
    expect(info.timezone).toBe("Asia/Tokyo");
    expect(info.localDate).toBe("2026-11-05");
    expect(info.hijriDate).toContain("١٤٤٨");
    expect(info.prayers.Maghrib).toBe("17:40");
    expect(info.nextPrayer?.name).toBe("Dhuhr");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
