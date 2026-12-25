export type IslamicEventConfig = {
  key: string;
  month: number;
  day: number;
  titleEn: string;
  titleUr: string;
  titleAr: string;
  descriptionEn: string;
  descriptionUr: string;
  descriptionAr: string;
};

export type IslamicEventsSettings = {
  enabled: boolean;
  endpoint: string;
  currentDateEndpoint: string;
  calendarEndpoint: string;
  timezone: string;
  adjustment: number;
  events: IslamicEventConfig[];
};

export const DEFAULT_ISLAMIC_EVENTS_SETTINGS: IslamicEventsSettings = {
  enabled: true,
  endpoint: "https://api.aladhan.com/v1/hToG?date={date}",
  currentDateEndpoint: "https://api.aladhan.com/v1/gToH?date={date}",
  calendarEndpoint: "https://api.aladhan.com/v1/hToGCalendar/{month}/{year}",
  timezone: "Asia/Kolkata",
  adjustment: 0,
  events: [
    { key: "islamic-new-year", month: 1, day: 1, titleEn: "Islamic New Year", titleUr: "اسلامی نیا سال", titleAr: "رأس السنة الهجرية", descriptionEn: "The beginning of a new Hijri year.", descriptionUr: "نئے ہجری سال کا آغاز۔", descriptionAr: "بداية عام هجري جديد." },
    { key: "ashura", month: 1, day: 10, titleEn: "Day of Ashura", titleUr: "یوم عاشوراء", titleAr: "يوم عاشوراء", descriptionEn: "An important day in the month of Muharram.", descriptionUr: "محرم کے مہینے کا اہم دن۔", descriptionAr: "يوم مهم في شهر محرم." },
    { key: "mawlid", month: 3, day: 12, titleEn: "Mawlid an-Nabi", titleUr: "میلاد النبی ﷺ", titleAr: "المولد النبوي", descriptionEn: "The anniversary of the birth of the Prophet Muhammad ﷺ.", descriptionUr: "نبی کریم ﷺ کی ولادت کی یاد۔", descriptionAr: "ذكرى مولد النبي محمد ﷺ." },
    { key: "isra-miraj", month: 7, day: 27, titleEn: "Isra and Mi'raj", titleUr: "شب معراج", titleAr: "الإسراء والمعراج", descriptionEn: "The blessed night of Isra and Mi'raj.", descriptionUr: "شب معراج کی بابرکت یاد۔", descriptionAr: "ذكرى ليلة الإسراء والمعراج المباركة." },
    { key: "shab-e-barat", month: 8, day: 15, titleEn: "Shab-e-Barat", titleUr: "شب برات", titleAr: "ليلة النصف من شعبان", descriptionEn: "The fifteenth night of Sha'ban.", descriptionUr: "شعبان کی پندرہویں رات۔", descriptionAr: "ليلة النصف من شعبان." },
    { key: "ramadan", month: 9, day: 1, titleEn: "Ramadan begins", titleUr: "رمضان المبارک کا آغاز", titleAr: "بداية رمضان", descriptionEn: "The first day of the blessed month of Ramadan.", descriptionUr: "رمضان المبارک کے بابرکت مہینے کا پہلا دن۔", descriptionAr: "أول أيام شهر رمضان المبارك." },
    { key: "laylat-al-qadr", month: 9, day: 27, titleEn: "Laylat al-Qadr", titleUr: "شب قدر", titleAr: "ليلة القدر", descriptionEn: "The traditionally observed night of Laylat al-Qadr.", descriptionUr: "شب قدر کی روایتی یاد۔", descriptionAr: "الليلة التي تُحيى تقليدياً باعتبارها ليلة القدر." },
    { key: "eid-al-fitr", month: 10, day: 1, titleEn: "Eid al-Fitr", titleUr: "عید الفطر", titleAr: "عيد الفطر", descriptionEn: "The first day of Eid al-Fitr.", descriptionUr: "عید الفطر کا پہلا دن۔", descriptionAr: "أول أيام عيد الفطر." },
    { key: "day-of-arafah", month: 12, day: 9, titleEn: "Day of Arafah", titleUr: "یوم عرفہ", titleAr: "يوم عرفة", descriptionEn: "The ninth day of Dhu al-Hijjah.", descriptionUr: "ذوالحجہ کا نواں دن۔", descriptionAr: "اليوم التاسع من ذي الحجة." },
    { key: "eid-al-adha", month: 12, day: 10, titleEn: "Eid al-Adha", titleUr: "عید الاضحیٰ", titleAr: "عيد الأضحى", descriptionEn: "The first day of Eid al-Adha.", descriptionUr: "عید الاضحیٰ کا پہلا دن۔", descriptionAr: "أول أيام عيد الأضحى." },
  ],
};

type Fetcher = typeof fetch;
type CacheEntry = { expiresAt: number; events: Array<Record<string, unknown>> };
const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 4_000;

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

function text(value: unknown, fallback = ""): string { return typeof value === "string" ? value : fallback; }

function number(value: unknown, fallback: number): number { return typeof value === "number" && Number.isFinite(value) ? value : fallback; }

function dateParts(now: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const values = Object.fromEntries(parts.filter(part => part.type !== "literal").map(part => [part.type, part.value]));
  return { year: values.year, month: values.month, day: values.day, key: `${values.year}-${values.month}-${values.day}` };
}

function fallbackHijriYear(now: Date, timezone: string): number {
  const formatted = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", { timeZone: timezone, year: "numeric" }).formatToParts(now);
  return Number(formatted.find(part => part.type === "year")?.value ?? new Date().getUTCFullYear() - 579);
}

function normalizeSettings(value: unknown): IslamicEventsSettings {
  const source = object(value);
  const configuredEvents = Array.isArray(source.events) ? source.events : [];
  const events = configuredEvents.flatMap(item => {
    const entry = object(item);
    const month = number(entry.month, 0);
    const day = number(entry.day, 0);
    const key = text(entry.key).trim();
    const titleEn = text(entry.titleEn).trim();
    if (!key || !titleEn || month < 1 || month > 12 || day < 1 || day > 30) return [];
    return [{
      key, month, day, titleEn,
      titleUr: text(entry.titleUr, titleEn), titleAr: text(entry.titleAr, titleEn),
      descriptionEn: text(entry.descriptionEn, "An important date in the Islamic calendar."),
      descriptionUr: text(entry.descriptionUr, "اسلامی کیلنڈر کی ایک اہم تاریخ۔"),
      descriptionAr: text(entry.descriptionAr, "تاريخ مهم في التقويم الهجري."),
    }];
  });
  return {
    enabled: source.enabled !== false,
    endpoint: /^https:\/\//i.test(text(source.endpoint)) ? text(source.endpoint) : DEFAULT_ISLAMIC_EVENTS_SETTINGS.endpoint,
    currentDateEndpoint: /^https:\/\//i.test(text(source.currentDateEndpoint)) ? text(source.currentDateEndpoint) : DEFAULT_ISLAMIC_EVENTS_SETTINGS.currentDateEndpoint,
    calendarEndpoint: /^https:\/\//i.test(text(source.calendarEndpoint)) ? text(source.calendarEndpoint) : DEFAULT_ISLAMIC_EVENTS_SETTINGS.calendarEndpoint,
    timezone: text(source.timezone, DEFAULT_ISLAMIC_EVENTS_SETTINGS.timezone),
    adjustment: Math.max(-3, Math.min(3, Math.round(number(source.adjustment, 0)))),
    events: events.length ? events : DEFAULT_ISLAMIC_EVENTS_SETTINGS.events,
  };
}

async function fetchJson(url: string, fetcher: Fetcher): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetcher(url, { headers: { accept: "application/json" }, signal: controller.signal });
    if (!response.ok) throw new Error(`Request failed with ${response.status}`);
    return object(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}

function endpointFor(endpoint: string, date: string, adjustment: number): string {
  if (endpoint.includes("{date}")) {
    const url = new URL(endpoint.replace("{date}", date));
    if (adjustment) url.searchParams.set("adjustment", String(adjustment));
    return url.toString();
  }
  const url = new URL(endpoint);
  if (url.searchParams.has("date")) url.searchParams.set("date", date);
  else url.pathname = `${url.pathname.replace(/\/$/, "")}/${date}`;
  if (adjustment) url.searchParams.set("adjustment", String(adjustment));
  return url.toString();
}

function dateFromApi(value: unknown): string | null {
  const match = text(value).match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return null;
  return `${match[3]}-${match[2]}-${match[1]}T12:00:00.000Z`;
}

async function convertHijriDate(settings: IslamicEventsSettings, year: number, event: IslamicEventConfig, fetcher: Fetcher): Promise<string | null> {
  const date = `${String(event.day).padStart(2, "0")}-${String(event.month).padStart(2, "0")}-${year}`;
  const body = await fetchJson(endpointFor(settings.endpoint, date, settings.adjustment), fetcher);
  return dateFromApi(object(object(body.data).gregorian).date);
}

function calendarEndpointFor(endpoint: string, month: number, year: number, adjustment: number): string {
  let value = endpoint.replace("{month}", String(month)).replace("{year}", String(year));
  const url = new URL(value);
  if (value === endpoint) url.pathname = `${url.pathname.replace(/\/$/, "")}/${month}/${year}`;
  if (adjustment) url.searchParams.set("adjustment", String(adjustment));
  return url.toString();
}

function buildEvent(event: IslamicEventConfig, year: number, eventDate: string): Record<string, unknown> {
  return {
    id: `islamic-${event.key}-${year}`,
    slug: `islamic-${event.key}-${year}`,
    titleEn: event.titleEn,
    titleUr: event.titleUr,
    titleAr: event.titleAr,
    descriptionEn: event.descriptionEn,
    descriptionUr: event.descriptionUr,
    descriptionAr: event.descriptionAr,
    eventDate: new Date(eventDate),
    eventTime: null,
    locationEn: "Islamic calendar",
    locationUr: "اسلامی کیلنڈر",
    locationAr: "التقويم الهجري",
    coverImageUrl: null,
    galleryImageIds: null,
    featured: true,
    published: true,
    source: "islamic-api",
    hijriMonth: event.month,
    hijriDay: event.day,
    hijriYear: year,
  };
}

async function getYearEvents(settings: IslamicEventsSettings, year: number, todayKey: string, fetcher: Fetcher, minimumMonth = 1): Promise<Array<Record<string, unknown>>> {
  const eventsByMonth = new Map<number, IslamicEventConfig[]>();
  for (const event of settings.events) eventsByMonth.set(event.month, [...(eventsByMonth.get(event.month) ?? []), event]);
  const result: Array<Record<string, unknown>> = [];
  const months = [...eventsByMonth.entries()].filter(([month]) => month >= minimumMonth);
  for (let index = 0; index < months.length; index += 3) {
    const batch = months.slice(index, index + 3);
    const batchResults = await Promise.all(batch.map(async ([month, monthEvents]) => {
      try {
        const body = await fetchJson(calendarEndpointFor(settings.calendarEndpoint, month, year, settings.adjustment), fetcher);
        const rows = Array.isArray(body.data) ? body.data : [];
        return rows.flatMap(row => {
          const item = object(row);
          const hijri = object(item.hijri);
          const day = Number(hijri.day ?? text(hijri.date).split("-")[0]);
          const configured = monthEvents.find(event => event.day === day);
          const eventDate = dateFromApi(object(item.gregorian).date);
          return configured && eventDate && eventDate.slice(0, 10) >= todayKey ? [buildEvent(configured, year, eventDate)] : [];
        });
      } catch {
        // A rate-limited or unavailable month does not block the remaining calendar.
        return [];
      }
    }));
    for (const events of batchResults) result.push(...events);
  }
  return result;
}

export async function getUpcomingIslamicEvents(rawSettings: unknown, now = new Date(), fetcher: Fetcher = fetch): Promise<Array<Record<string, unknown>>> {
  const settings = normalizeSettings(rawSettings);
  if (!settings.enabled || !settings.events.length) return [];
  const cacheKey = JSON.stringify(settings);
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.events;
  const today = dateParts(now, settings.timezone);
  let currentHijriYear = fallbackHijriYear(now, settings.timezone);
  let currentHijriMonth = 1;
  try {
    const todayDate = `${today.day}-${today.month}-${today.year}`;
    const body = await fetchJson(endpointFor(settings.currentDateEndpoint, todayDate, settings.adjustment), fetcher);
    const hijri = object(object(body.data).hijri);
    currentHijriYear = Number(hijri.year) || currentHijriYear;
    currentHijriMonth = Number(object(hijri.month).number) || Number(hijri.month) || currentHijriMonth;
  } catch { /* conversion requests below will still use the browser-compatible Hijri fallback year */ }
  let events = await getYearEvents(settings, currentHijriYear, today.key, fetcher, currentHijriMonth);
  if (!events.length) events = await getYearEvents(settings, currentHijriYear + 1, today.key, fetcher);
  events = events.sort((a, b) => new Date(String(a.eventDate)).getTime() - new Date(String(b.eventDate)).getTime()).slice(0, 12);
  cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, events });
  return events;
}

export function clearIslamicEventsCache() { cache.clear(); }
