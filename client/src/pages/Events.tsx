import { ArrowRight } from "lucide-react";
import { EmptyState, PageMasthead, SiteLink } from "@/components/Shell";
import { useDocument } from "@/lib/hooks";
import { choose, languageMeta, t, type Language, type SiteData, type SiteEvent } from "@/lib/site";

function eventIsUpcoming(event: SiteEvent) {
  if (!event.eventDate) return true;
  const value = new Date(String(event.eventDate));
  if (Number.isNaN(value.getTime())) return true;
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return value.getTime() >= today.getTime();
}

// Gulf countries sight the moon a day earlier than India, so Islamic
// dates fall one day earlier there. The visitor's device timezone is
// the location signal; school events are never shifted.
const GULF_TIMEZONES = new Set(["Asia/Riyadh", "Asia/Dubai", "Asia/Kuwait", "Asia/Qatar", "Asia/Bahrain", "Asia/Muscat"]);

function visitorTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  } catch {
    return "Asia/Kolkata";
  }
}

function localizeEvent(event: SiteEvent, isGulf: boolean): SiteEvent {
  if (!isGulf || event.source !== "islamic-api" || !event.eventDate) return event;
  const date = new Date(String(event.eventDate));
  if (Number.isNaN(date.getTime())) return event;
  return { ...event, eventDate: new Date(date.getTime() - 86_400_000).toISOString() };
}

function EventRow({ event, language, timezone }: { event: SiteEvent; language: Language; timezone: string }) {
  const isIslamic = event.source === "islamic-api";
  const date = event.eventDate ? new Date(String(event.eventDate)) : null;
  const valid = date && !Number.isNaN(date.getTime());
  const locale = language === "ur" ? "ur-PK" : language === "ar" ? "ar" : "en-IN";
  const formatTimezone = isIslamic && GULF_TIMEZONES.has(timezone) ? timezone : "Asia/Kolkata";
  const day = valid ? new Intl.DateTimeFormat(locale, { day: "numeric", timeZone: formatTimezone }).format(date) : "—";
  const month = valid ? new Intl.DateTimeFormat(locale, { month: "short", timeZone: formatTimezone }).format(date) : "";
  const fullDate = valid ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: formatTimezone }).format(date) : t(language, "Date to be announced", "تاریخ کا اعلان بعد میں ہوگا", "سيُعلن التاريخ لاحقاً");
  return (
    <article className="card event-row">
      <div className="event-date" aria-hidden="true">
        <span className="day">{day}</span>
        <span className="month">{month}</span>
      </div>
      <div className="event-body" dir={languageMeta[language].dir}>
        <h3>{choose(event, "title", language, "Upcoming event")}</h3>
        <p>{choose(event, "description", language, "")}</p>
        <div className="event-meta">
          <span>{fullDate}</span>
          {typeof event.eventTime === "string" && event.eventTime && <span>{event.eventTime}</span>}
          {typeof event.locationEn === "string" && event.locationEn && <span>{choose(event, "location", language, event.locationEn)}</span>}
          <span className="event-source">{isIslamic ? t(language, "Islamic calendar", "اسلامی کیلنڈر", "التقويم الهجري") : t(language, "School event", "ادارے کی تقریب", "فعالية مدرسية")}</span>
        </div>
      </div>
    </article>
  );
}

export default function EventsPage({ data, language }: { data: SiteData; language: Language }) {
  useDocument("Events | AL-JAMEATUL QADRIYA");
  const timezone = visitorTimezone();
  const isGulf = GULF_TIMEZONES.has(timezone);
  const events = data.events.map(event => localizeEvent(event, isGulf)).filter(eventIsUpcoming).sort((a, b) => (a.eventDate ? new Date(String(a.eventDate)).getTime() : Number.MAX_SAFE_INTEGER) - (b.eventDate ? new Date(String(b.eventDate)).getTime() : Number.MAX_SAFE_INTEGER));
  const islamicEvents = events.filter(event => event.source === "islamic-api");
  const schoolEvents = events.filter(event => event.source !== "islamic-api");
  const emptyBody = t(language,
    "Upcoming dates will appear here soon.",
    "آئندہ تاریخیں جلد یہاں ظاہر ہوں گی۔",
    "ستظهر المواعيد القادمة هنا قريبًا.");

  return (
    <>
      <PageMasthead language={language} title={t(language, "Events at the institution", "ادارے کی تقریبات", "فعاليات المؤسسة")} />
      <section className="section">
        <div className="page-frame">
          <section className="event-group" aria-labelledby="islamic-events-title">
            <h2 id="islamic-events-title">{t(language, "Important Islamic dates", "اہم اسلامی تاریخیں", "المواعيد الإسلامية المهمة")}</h2>
            {islamicEvents.length ? (
              <div className="event-list">{islamicEvents.map(event => <EventRow key={String(event.id)} event={event} language={language} timezone={timezone} />)}</div>
            ) : (
              <EmptyState title={t(language, "Islamic dates are loading", "اسلامی تاریخیں لوڈ ہو رہی ہیں", "جارٍ تحميل المواعيد الإسلامية")} body={emptyBody} />
            )}
          </section>
          <section className="event-group" aria-labelledby="school-events-title">
            <h2 id="school-events-title">{t(language, "School events", "ادارے کی تقریبات", "فعاليات المدرسة")}</h2>
            {schoolEvents.length ? (
              <div className="event-list">{schoolEvents.map(event => <EventRow key={String(event.id)} event={event} language={language} timezone={timezone} />)}</div>
            ) : (
              <EmptyState
                title={t(language, "No school events published yet", "ابھی کوئی ادارے کی تقریب شائع نہیں ہوئی", "لم تُنشر فعاليات مدرسية بعد")}
                body={t(language, "The next school event will appear here soon.", "ادارے کی اگلی تقریب جلد یہاں ظاہر ہوگی۔", "ستظهر الفعالية المدرسية التالية هنا قريبًا.")}
              />
            )}
            <p style={{ marginTop: 20 }}>
              <SiteLink href="/contact" className="text-link">{t(language, "Contact the institution", "ادارے سے رابطہ کریں", "اتصل بالمؤسسة")}<ArrowRight size={16} aria-hidden="true" /></SiteLink>
            </p>
          </section>
        </div>
      </section>
    </>
  );
}
