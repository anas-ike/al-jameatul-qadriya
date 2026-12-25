import { Clock3, MapPin, RefreshCw } from "lucide-react";
import { prayerLabel, prayerOrder, t, type Language } from "@/lib/site";
import type { LocalPrayerState } from "./Shell";

export function PrayerCard({ state, language }: { state: LocalPrayerState; language: Language }) {
  const info = state.data;
  return (
    <div className="card prayer-card" aria-labelledby="prayer-times-title">
      <div className="prayer-card-head">
        <h2 id="prayer-times-title">{t(language, "Prayer times", "نماز کے اوقات", "مواقيت الصلاة")}</h2>
        <span className="prayer-location">
          <MapPin size={16} aria-hidden="true" />
          <span>{info ? `${info.city}${info.country ? `, ${info.country}` : ""}` : t(language, "Local location", "مقامی مقام", "الموقع المحلي")}</span>
          {info?.locationSource === "fallback" && <small>{t(language, "Institution location", "ادارے کا مقام", "موقع المؤسسة")}</small>}
        </span>
        {info && <span className="prayer-hijri" dir="rtl">{info.hijriDate}</span>}
      </div>
      {info && Object.keys(info.prayers).length > 0 ? (
        <div className="prayer-grid">
          {prayerOrder.map(name => (
            <div key={name} className={`prayer-cell${info.nextPrayer?.name === name ? " is-next" : ""}`}>
              <span className="prayer-name">{prayerLabel(name, language)}{info.nextPrayer?.name === name ? ` · ${t(language, "Next", "اگلی", "التالي")}` : ""}</span>
              <span className="prayer-time">{info.prayers[name] ?? "—"}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="prayer-note" role="status" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Clock3 size={16} aria-hidden="true" />
          <span>{state.status === "error"
            ? t(language, "Prayer times could not be loaded. The page will try again automatically.", "نماز کے اوقات لوڈ نہیں ہو سکے۔ صفحہ خودکار طور پر دوبارہ کوشش کرے گا۔", "تعذّر تحميل مواقيت الصلاة. سيحاول الموقع مجدداً تلقائياً.")
            : t(language, "Loading today’s local schedule…", "آج کا مقامی شیڈول لوڈ ہو رہا ہے…", "جارٍ تحميل جدول اليوم المحلي…")}</span>
          {state.status === "error" && <RefreshCw size={16} aria-hidden="true" />}
        </div>
      )}
      <p className="prayer-note">
        {info?.locationNote ?? "Location is estimated from your IP address and is not stored by this feature."}{" "}
        {t(language, "Times follow the configured AlAdhan calculation method.", "اوقات ترتیب دیے گئے AlAdhan طریقۂ حساب کے مطابق ہیں۔", "تتبع الأوقات طريقة الحساب المحددة في AlAdhan.")}
        {info && <> · {info.gregorianDate} · {info.timezone}</>}
      </p>
    </div>
  );
}
