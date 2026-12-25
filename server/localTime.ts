import type { Request } from "express";

export const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerName = typeof PRAYER_NAMES[number];
export type PrayerTimes = Partial<Record<PrayerName, string>>;

type Fetcher = typeof fetch;
type Location = {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  source: "ip" | "fallback";
};

export type LocalPrayerInfo = {
  city: string;
  country: string;
  timezone: string;
  localTime: string;
  localDate: string;
  gregorianDate: string;
  hijriDate: string;
  prayers: PrayerTimes;
  nextPrayer: { name: PrayerName; time: string } | null;
  locationSource: Location["source"];
  locationNote: string;
};

export type PrayerApiSettings = {
  enabled: boolean;
  endpoint: string;
  geolocationEndpoint: string;
  method: number;
};

export const DEFAULT_PRAYER_API_SETTINGS: PrayerApiSettings = {
  enabled: true,
  endpoint: "https://api.aladhan.com/v1/timings",
  geolocationEndpoint: "https://ipwho.is/{ip}",
  method: 2,
};

const FALLBACK_LOCATION: Location = {
  city: "Jaltolia",
  country: "India",
  latitude: 26.2195,
  longitude: 84.3594,
  timezone: "Asia/Kolkata",
  source: "fallback",
};

const locationCache = new Map<string, { expiresAt: number; value: Location }>();
const prayerCache = new Map<string, { expiresAt: number; value: PrayerTimes }>();
const CACHE_TTL_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 4_000;

function headerValue(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.split(",", 1)[0]?.trim() ?? "";
}

function normalizeIp(value: string): string {
  const trimmed = value.trim().replace(/^\[|\]$/g, "");
  return trimmed.startsWith("::ffff:") ? trimmed.slice(7) : trimmed;
}

export function getClientIp(request: Pick<Request, "headers" | "socket">): string {
  const candidates = [
    request.headers["cf-connecting-ip"],
    request.headers["x-real-ip"],
    request.headers["x-forwarded-for"],
    request.socket.remoteAddress,
  ];
  for (const candidate of candidates) {
    const ip = normalizeIp(headerValue(candidate as string | string[] | undefined));
    if (ip) return ip;
  }
  return "";
}

function isPrivateIp(ip: string): boolean {
  if (!ip) return true;
  if (ip === "::1" || ip === "localhost") return true;
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:")) return true;
  const octets = ip.split(".").map(Number);
  if (octets.length !== 4 || octets.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [first, second] = octets;
  return first === 10 || first === 127 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168);
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

async function fetchJson(url: string, fetcher: Fetcher): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetcher(url, { headers: { accept: "application/json" }, signal: controller.signal });
    if (!response.ok) throw new Error(`Request failed with ${response.status}`);
    return record(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}

function normalizePrayerSettings(value: unknown): PrayerApiSettings {
  const source = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const endpoint = typeof source.endpoint === "string" && /^https:\/\//i.test(source.endpoint) ? source.endpoint.replace(/\/$/, "") : DEFAULT_PRAYER_API_SETTINGS.endpoint;
  const geolocationEndpoint = typeof source.geolocationEndpoint === "string" && /^https:\/\//i.test(source.geolocationEndpoint) ? source.geolocationEndpoint : DEFAULT_PRAYER_API_SETTINGS.geolocationEndpoint;
  const method = typeof source.method === "number" && Number.isInteger(source.method) && source.method >= 0 && source.method <= 23 ? source.method : DEFAULT_PRAYER_API_SETTINGS.method;
  return { enabled: source.enabled !== false, endpoint, geolocationEndpoint, method };
}

async function lookupIpLocation(ip: string, fetcher: Fetcher, settings: PrayerApiSettings): Promise<Location> {
  const cached = locationCache.get(ip);
  if (cached && cached.expiresAt > Date.now()) return cached.value;
  const endpoint = settings.geolocationEndpoint.replace("{ip}", encodeURIComponent(ip));
  const body = await fetchJson(endpoint, fetcher);
  if (body.success === false) throw new Error("IP location lookup was unsuccessful");
  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  const timezoneRecord = record(body.timezone);
  const timezone = typeof timezoneRecord.id === "string" ? timezoneRecord.id : typeof body.timezone === "string" ? body.timezone : "";
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !timezone) throw new Error("IP location response was incomplete");
  const value: Location = {
    city: typeof body.city === "string" && body.city ? body.city : "Nearby",
    country: typeof body.country === "string" && body.country ? body.country : "",
    latitude,
    longitude,
    timezone,
    source: "ip",
  };
  locationCache.set(ip, { expiresAt: Date.now() + CACHE_TTL_MS, value });
  return value;
}

function dateParts(now: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const values = Object.fromEntries(parts.filter(part => part.type !== "literal").map(part => [part.type, part.value]));
  return { year: values.year, month: values.month, day: values.day, key: `${values.year}-${values.month}-${values.day}` };
}

function formatLocalTime(now: Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: timezone, hour: "numeric", minute: "2-digit", hour12: true }).format(now);
}

function formatGregorianDate(now: Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: timezone, weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(now);
}

function formatHijriDate(now: Date, timezone: string): string {
  return new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { timeZone: timezone, day: "numeric", month: "long", year: "numeric" }).format(now);
}

function cleanPrayerTime(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const match = value.match(/\b(\d{1,2}):(\d{2})\b/);
  if (!match) return undefined;
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

async function getPrayerTimes(location: Location, date: ReturnType<typeof dateParts>, fetcher: Fetcher, settings: PrayerApiSettings): Promise<PrayerTimes> {
  const cacheKey = `${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}:${date.key}`;
  const cached = prayerCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;
  const dateForApi = `${date.day}-${date.month}-${date.year}`;
  const url = `${settings.endpoint}/${dateForApi}?latitude=${encodeURIComponent(location.latitude)}&longitude=${encodeURIComponent(location.longitude)}&method=${settings.method}`;
  const body = await fetchJson(url, fetcher);
  const timings = record(record(body.data).timings);
  const prayers: PrayerTimes = {};
  for (const name of PRAYER_NAMES) {
    const time = cleanPrayerTime(timings[name]);
    if (time) prayers[name] = time;
  }
  prayerCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, value: prayers });
  return prayers;
}

function nextPrayer(now: Date, timezone: string, prayers: PrayerTimes): { name: PrayerName; time: string } | null {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const hour = Number(parts.find(part => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find(part => part.type === "minute")?.value ?? 0);
  const currentMinutes = hour * 60 + minute;
  const ordered = PRAYER_NAMES.flatMap(name => prayers[name] ? [{ name, time: prayers[name], minutes: Number(prayers[name].slice(0, 2)) * 60 + Number(prayers[name].slice(3)) }] : []);
  const next = ordered.find(item => item.minutes > currentMinutes) ?? ordered[0];
  return next ? { name: next.name, time: next.time } : null;
}

export async function getLocalPrayerInfo(ip: string, now = new Date(), fetcher: Fetcher = fetch, rawSettings?: unknown): Promise<LocalPrayerInfo> {
  const settings = normalizePrayerSettings(rawSettings);
  let location = FALLBACK_LOCATION;
  if (settings.enabled && !isPrivateIp(ip)) {
    try { location = await lookupIpLocation(ip, fetcher, settings); } catch { /* use the institution's location when IP lookup is unavailable */ }
  }
  const localDate = dateParts(now, location.timezone);
  let prayers: PrayerTimes = {};
  if (settings.enabled) {
    try { prayers = await getPrayerTimes(location, localDate, fetcher, settings); } catch { /* the clock and Hijri date remain useful without the prayer API */ }
  }
  return {
    city: location.city,
    country: location.country,
    timezone: location.timezone,
    localTime: formatLocalTime(now, location.timezone),
    localDate: localDate.key,
    gregorianDate: formatGregorianDate(now, location.timezone),
    hijriDate: formatHijriDate(now, location.timezone),
    prayers,
    nextPrayer: nextPrayer(now, location.timezone, prayers),
    locationSource: location.source,
    locationNote: "Location is estimated from your IP address and is not stored by this feature.",
  };
}

export function clearLocalTimeCache() {
  locationCache.clear();
  prayerCache.clear();
}
