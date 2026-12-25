import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Announcements, Footer, Header, MaintenanceNotice, MobileBottomNav, useLocalPrayerInfo } from "@/components/Shell";
import { trpc } from "@/lib/trpc";
import { allowPublicSelection, languageMeta, t, type Language, type SiteData } from "@/lib/site";
import HomePage from "./Home";
import AboutPage from "./About";
import EducationPage from "./Education";
import TeachersPage from "./Teachers";
import EventsPage from "./Events";
import GalleryPage from "./Gallery";
import LivePage from "./Live";
import DonatePage, { DonationStatusPage } from "./Donate";
import ContactPage from "./Contact";

const QuranPage = lazy(() => import("./Quran"));

function SitePage({ data, language, setLanguage }: { data: SiteData; language: Language; setLanguage: (language: Language) => void }) {
  const [path] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const localPrayer = useLocalPrayerInfo();
  useEffect(() => { setMobileOpen(false); window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); }, [path]);

  let page: React.ReactNode;
  if (path === "/quran" || path.startsWith("/quran/")) {
    page = <Suspense fallback={<div className="route-loading" role="status">Loading…</div>}><QuranPage language={language} path={path} /></Suspense>;
  } else switch (path) {
    case "/about": page = <AboutPage data={data} language={language} />; break;
    case "/education": page = <EducationPage data={data} language={language} />; break;
    case "/teachers": page = <TeachersPage data={data} language={language} />; break;
    case "/events": page = <EventsPage data={data} language={language} />; break;
    case "/gallery": page = <GalleryPage data={data} language={language} />; break;
    case "/live": page = <LivePage data={data} language={language} />; break;
    case "/donate": page = <DonatePage data={data} language={language} />; break;
    case "/contact": page = <ContactPage data={data} language={language} />; break;
    case "/donation/success": page = <DonationStatusPage language={language} cancelled={false} />; break;
    case "/donation/cancelled": page = <DonationStatusPage language={language} cancelled />; break;
    default: page = <HomePage data={data} language={language} localPrayer={localPrayer} />;
  }

  return (
    <div
      className="site"
      onContextMenu={event => { if (!allowPublicSelection(event.target)) event.preventDefault(); }}
      onCopy={event => { if (!allowPublicSelection(event.target)) event.preventDefault(); }}
      onDragStart={event => { if (event.target instanceof HTMLImageElement) event.preventDefault(); }}
    >
      <a className="skip-link" href="#main-content">{t(language, "Skip to content", "مواد پر جائیں", "تخطَّ إلى المحتوى")}</a>
      <Announcements data={data} language={language} path={path} />
      <Header data={data} language={language} onLanguage={setLanguage} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} localPrayer={localPrayer} />
      <main id="main-content">{page}</main>
      <Footer data={data} language={language} onLanguage={setLanguage} />
      <MobileBottomNav path={path} language={language} />
    </div>
  );
}

export default function PublicSite() {
  const query = trpc.cms.publicSite.useQuery(undefined, { staleTime: 60_000 });
  const me = trpc.auth.me.useQuery(undefined, { retry: false });
  const [language, setLanguageState] = useState<Language>(() => {
    try { const saved = localStorage.getItem("alqadriya-language"); return saved === "ur" || saved === "ar" ? saved : "en"; } catch { return "en"; }
  });
  const setLanguage = (value: Language) => { setLanguageState(value); try { localStorage.setItem("alqadriya-language", value); } catch { /* private mode */ } };
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = languageMeta[language].dir;
  }, [language]);

  if (query.isLoading) {
    return (
      <div className="route-loading" role="status" style={{ minHeight: "100dvh" }}>
        <div style={{ textAlign: "center" }}>
          <span className="brand-mark" aria-hidden="true" style={{ marginInline: "auto", marginBottom: 16 }}>ق</span>
          <p>{t(language, "Loading AL-JAMEATUL QADRIYA", "AL-JAMEATUL QADRIYA لوڈ ہو رہا ہے", "جارٍ تحميل AL-JAMEATUL QADRIYA")}</p>
        </div>
      </div>
    );
  }
  if (query.error || !query.data) {
    return (
      <div className="route-loading" role="alert" style={{ minHeight: "100dvh" }}>
        <div className="load-error">
          <p>{t(language, "We could not load the institution website. Please refresh and try again.", "ادارے کی ویب سائٹ لوڈ نہیں ہو سکی۔ براہ کرم ریفریش کریں اور دوبارہ کوشش کریں۔", "تعذّر تحميل موقع المؤسسة. يرجى التحديث والمحاولة مجدداً.")}</p>
          <button type="button" className="quran-retry" onClick={() => query.refetch()}>{t(language, "Try again", "دوبارہ کوشش کریں", "حاول مجدداً")}</button>
        </div>
      </div>
    );
  }
  const siteData = query.data as unknown as SiteData;
  if (siteData.maintenance?.enabled && me.data?.role !== "admin") {
    return <MaintenanceNotice message={siteData.maintenance.message} language={language} />;
  }
  return <SitePage data={siteData} language={language} setLanguage={setLanguage} />;
}
