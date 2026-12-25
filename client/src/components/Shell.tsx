import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, CalendarDays, ChevronDown, Clock3, ExternalLink, Facebook, Heart, Home, Instagram, Mail, MapPin, Menu, MessageCircle, MoonStar, Phone, X, Youtube } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  blockByKey, choose, fallbackNavigation, headerLinks, isExternal, languageMeta, MAP_URL, parseData, prayerLabel, t,
  type Announcement, type Language, type LocalPrayerInfo, type SiteData,
} from "@/lib/site";

/* ---------- Shared bits ---------- */

export function SiteLink({ href, children, className, onClick, ariaLabel, ariaCurrent }: {
  href: string; children: React.ReactNode; className?: string; onClick?: () => void; ariaLabel?: string; ariaCurrent?: "page";
}) {
  if (isExternal(href)) {
    return <a className={className} href={href} target="_blank" rel="noreferrer" onClick={onClick} aria-label={ariaLabel} aria-current={ariaCurrent}>{children}<ExternalLink size={16} aria-hidden="true" /></a>;
  }
  return <Link href={href} className={className} onClick={onClick} aria-label={ariaLabel} aria-current={ariaCurrent}>{children}</Link>;
}

export function localizedAddress(value: string, language: Language): string {
  if (value && value !== "Jaltolia, Siwan, Bihar, India") return value;
  return t(language, "Jaltolia, Siwan, Bihar, India", "جلٹولیا، سیوان، بہار، بھارت", "جلتوليا، سيوان، بيهار، الهند");
}

export function SectionHeading({ title, body, language, kicker, centered }: {
  title: string; body?: string | null; language: Language; kicker?: string; centered?: boolean;
}) {
  return (
    <div className={`section-head${centered ? " is-centered" : ""}`} dir={languageMeta[language].dir}>
      {kicker && <p className="section-kicker">{kicker}</p>}
      <h2>{title}</h2>
      {body && <p>{body}</p>}
    </div>
  );
}

export function PageMasthead({ title, language, kicker }: { title: string; language: Language; kicker?: string }) {
  return (
    <section className="masthead">
      <div className="page-frame masthead-inner">
        <div className="arch-ornament" aria-hidden="true" />
        <p className="arabic-kicker" dir="rtl">{kicker ?? "الجامعة القادرية"}</p>
        <h1 dir={languageMeta[language].dir}>{title}</h1>
      </div>
    </section>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty-state card">
      <div className="arch-ornament" aria-hidden="true" />
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  );
}

/* ---------- Prayer info ---------- */

export type LocalPrayerState = { status: "loading" | "ready" | "error"; data: LocalPrayerInfo | null };

export function useLocalPrayerInfo(): LocalPrayerState {
  const [state, setState] = useState<LocalPrayerState>({ status: "loading", data: null });
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/local-time", { headers: { accept: "application/json" }, credentials: "same-origin" });
        const payload = await response.json() as LocalPrayerInfo | { error?: string };
        if (!response.ok || !("hijriDate" in payload)) throw new Error("Local prayer information is unavailable.");
        if (active) setState({ status: "ready", data: payload as LocalPrayerInfo });
      } catch {
        if (active) setState(current => ({ status: "error", data: current.data }));
      }
    };
    void load();
    const timer = window.setInterval(() => { void load(); }, 60_000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  return state;
}

function LocalPrayerBar({ state, language }: { state: LocalPrayerState; language: Language }) {
  const info = state.data;
  return (
    <div className="topbar-prayer" aria-live="polite">
      <MoonStar size={16} aria-hidden="true" />
      {info ? (
        <>
          <strong className="hijri" dir="rtl">{info.hijriDate}</strong>
          <span className="clock"><Clock3 size={16} aria-hidden="true" /> {info.localTime}</span>
          {info.nextPrayer && <span className="next">{t(language, "Next", "اگلی", "التالي")} {prayerLabel(info.nextPrayer.name, language)} {info.nextPrayer.time}</span>}
        </>
      ) : (
        <span>{state.status === "error"
          ? t(language, "Local prayer times unavailable", "مقامی نماز کے اوقات دستیاب نہیں", "مواقيت الصلاة المحلية غير متاحة")
          : t(language, "Loading local prayer times", "مقامی نماز کے اوقات لوڈ ہو رہے ہیں", "جارٍ تحميل مواقيت الصلاة")}</span>
      )}
    </div>
  );
}

/* ---------- Language switch ---------- */

export function LanguageSwitch({ language, onChange }: { language: Language; onChange: (value: Language) => void }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div className="lang-switch" ref={wrapRef}>
      <button type="button" className="lang-button" aria-haspopup="listbox" aria-expanded={open} aria-label={t(language, "Website language", "ویب سائٹ کی زبان", "لغة الموقع")} onClick={() => setOpen(value => !value)}>
        {languageMeta[language].short}<ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="lang-menu" role="listbox" aria-label={t(language, "Website language", "ویب سائٹ کی زبان", "لغة الموقع")}>
          {(Object.keys(languageMeta) as Language[]).map(option => (
            <button key={option} type="button" role="option" aria-checked={language === option} onClick={() => { onChange(option); setOpen(false); }}>
              {languageMeta[option].label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Header ---------- */

function verifiedUrl(value: unknown): string | null {
  return typeof value === "string" && /^https?:\/\//i.test(value) ? value : null;
}

export function Header({ data, language, onLanguage, mobileOpen, setMobileOpen, localPrayer }: {
  data: SiteData; language: Language; onLanguage: (value: Language) => void;
  mobileOpen: boolean; setMobileOpen: (value: boolean) => void; localPrayer: LocalPrayerState;
}) {
  const [path] = useLocation();
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMobileOpen(false); menuButtonRef.current?.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, setMobileOpen]);

  const links = headerLinks(data);
  const identity = blockByKey(data, "site.identity");
  const contact = blockByKey(data, "contact.details");
  const contactData = parseData(contact, { address: "", phone: "", email: "", whatsapp: "", mapUrl: "" });
  const footerData = parseData(blockByKey(data, "footer.settings"), { socialLinks: {} as Record<string, string> });
  const socialLinks = typeof footerData.socialLinks === "object" && footerData.socialLinks ? footerData.socialLinks as Record<string, unknown> : {};
  const identityTitle = choose(identity ?? {}, "title", language, "AL-JAMEATUL QADRIYA");
  const socials = [
    { key: "facebook", label: "Facebook", icon: Facebook },
    { key: "youtube", label: "YouTube", icon: Youtube },
    { key: "instagram", label: "Instagram", icon: Instagram },
  ].flatMap(item => { const href = verifiedUrl(socialLinks[item.key]); return href ? [{ ...item, href }] : []; });

  return (
    <>
      <div className="topbar">
        <div className="page-frame topbar-inner">
          <LocalPrayerBar state={localPrayer} language={language} />
          <div className="topbar-social">
            {contactData.email && <a href={`mailto:${contactData.email}`} aria-label={contactData.email}><Mail size={16} aria-hidden="true" /></a>}
            {contactData.phone && <a href={`tel:${contactData.phone}`} aria-label={contactData.phone}><Phone size={16} aria-hidden="true" /></a>}
            {socials.map(item => { const Icon = item.icon; return <a key={item.key} href={item.href} target="_blank" rel="noreferrer" aria-label={item.label}><Icon size={16} aria-hidden="true" /></a>; })}
          </div>
        </div>
      </div>
      <header className="site-header">
        <div className="page-frame header-inner">
          <SiteLink href="/" className="brand" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark" aria-hidden="true">ق</span>
            <span className="brand-name">
              <strong>{identityTitle}</strong>
              <small>{choose(identity ?? {}, "title", "ar", "الجامعة القادرية")}</small>
            </span>
          </SiteLink>
          <nav className="main-nav" aria-label={t(language, "Primary navigation", "مرکزی نیویگیشن", "التنقل الرئيسي")}>
            {links.map(item => (
              <SiteLink key={item.id} href={item.href} className="nav-link" ariaCurrent={path === item.href ? "page" : undefined}>
                {choose(item, "label", language, item.labelEn)}
              </SiteLink>
            ))}
          </nav>
          <div className="header-actions">
            <LanguageSwitch language={language} onChange={onLanguage} />
            <SiteLink href="/donate" className="btn btn-primary header-donate" ariaCurrent={path === "/donate" ? "page" : undefined}>
              {t(language, "Donate", "عطیہ دیں", "تبرع")}
            </SiteLink>
            <button ref={menuButtonRef} type="button" className="menu-button" onClick={() => setMobileOpen(!mobileOpen)} aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen}>
              {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {mobileOpen && (
            <motion.nav className="mobile-nav" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} aria-label={t(language, "Mobile navigation", "موبائل نیویگیشن", "تنقل الجوال")}>
              <nav>
                {links.map(item => (
                  <SiteLink key={item.id} href={item.href} className="nav-link" ariaCurrent={path === item.href ? "page" : undefined} onClick={() => setMobileOpen(false)}>
                    {choose(item, "label", language, item.labelEn)}
                  </SiteLink>
                ))}
                <SiteLink href="/donate" className="nav-link" ariaCurrent={path === "/donate" ? "page" : undefined} onClick={() => setMobileOpen(false)}>
                  {t(language, "Donate Us", "عطیہ دیں", "تبرع")}
                </SiteLink>
              </nav>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
      <SocialRail data={data} />
    </>
  );
}

export function SocialRail({ data }: { data: SiteData }) {
  const contactData = parseData(blockByKey(data, "contact.details"), { whatsapp: "" });
  const footerData = parseData(blockByKey(data, "footer.settings"), { socialLinks: {} as Record<string, string> });
  const socialLinks = typeof footerData.socialLinks === "object" && footerData.socialLinks ? footerData.socialLinks as Record<string, unknown> : {};
  const youtube = verifiedUrl(socialLinks.youtube);
  if (!contactData.whatsapp && !youtube) return null;
  return (
    <div className="social-rail" aria-label="Social links">
      {contactData.whatsapp && (
        <a className="rail-whatsapp" href={`https://wa.me/${contactData.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" aria-label="WhatsApp">
          <MessageCircle size={20} aria-hidden="true" />
        </a>
      )}
      {youtube && (
        <a className="rail-youtube" href={youtube} target="_blank" rel="noreferrer" aria-label="YouTube">
          <Youtube size={20} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

/* ---------- Footer ---------- */

export function Footer({ data, language, onLanguage }: { data: SiteData; language: Language; onLanguage: (value: Language) => void }) {
  const footer = blockByKey(data, "footer.settings");
  const footerData = parseData(footer, {
    copyright: "© {year} AL-JAMEATUL QADRIYA. All Rights Reserved.", automaticYear: true, customYear: "",
    showLanguageSelector: true, legalText: "", privacyUrl: "", termsUrl: "", socialLinks: {} as Record<string, string>,
  });
  const contactData = parseData(blockByKey(data, "contact.details"), { address: "Jaltolia, Siwan, Bihar, India", phone: "", email: "", whatsapp: "", mapUrl: "" });
  const mapUrl = contactData.mapUrl || MAP_URL;
  const storedFooterNav = data.navigation.filter(item => item.area === "footer" && item.href !== "#");
  const nav = storedFooterNav.length ? storedFooterNav : fallbackNavigation.filter(item => item.href !== "/").map(item => ({ ...item, area: "footer" as const }));
  const important = data.navigation.filter(item => item.area === "important" && item.href !== "#");
  const year = footerData.automaticYear ? String(new Date().getFullYear()) : (footerData.customYear || String(new Date().getFullYear()));
  const copyright = String(footerData.copyright || "© {year} AL-JAMEATUL QADRIYA. All Rights Reserved.").replace("{year}", year);
  const socialLinks = typeof footerData.socialLinks === "object" && footerData.socialLinks ? footerData.socialLinks as Record<string, unknown> : {};
  const socialItems = [
    { key: "youtube", label: "YouTube", icon: Youtube },
    { key: "facebook", label: "Facebook", icon: Facebook },
    { key: "instagram", label: "Instagram", icon: Instagram },
  ].flatMap(item => { const href = verifiedUrl(socialLinks[item.key]); return href ? [{ ...item, href }] : []; });

  return (
    <footer className="site-footer">
      <div className="page-frame footer-grid">
        <section className="footer-brand">
          <span className="brand">
            <span className="brand-mark" aria-hidden="true">ق</span>
            <span className="brand-name">
              <strong>{choose(footer ?? {}, "title", language, "AL-JAMEATUL QADRIYA")}</strong>
              <small>{choose(footer ?? {}, "body", language, "Knowledge is Light.")}</small>
            </span>
          </span>
          <p className="footer-about">{choose(blockByKey(data, "site.identity") ?? {}, "body", language, "An Islamic educational institution in Jaltolia, Siwan, Bihar, India.")}</p>
        </section>
        {nav.length > 0 && (
          <section className="footer-col">
            <h3>{t(language, "Explore", "دریافت کریں", "استكشف")}</h3>
            <ul>
              {nav.map(item => <li key={item.id}><SiteLink href={item.href}>{choose(item, "label", language, item.labelEn)}</SiteLink></li>)}
            </ul>
          </section>
        )}
        {important.length > 0 && (
          <section className="footer-col">
            <h3>{t(language, "Important", "اہم", "مهم")}</h3>
            <ul>
              {important.map(item => <li key={item.id}><SiteLink href={item.href}>{choose(item, "label", language, item.labelEn)}</SiteLink></li>)}
            </ul>
          </section>
        )}
        <section className="footer-col">
          <h3>{t(language, "Visit us", "تشریف لائیں", "زورونا")}</h3>
          <ul className="footer-contact">
            <li><MapPin size={16} aria-hidden="true" /><span>{localizedAddress(contactData.address, language)}<br /><a href={mapUrl} target="_blank" rel="noreferrer">{t(language, "View on Google Maps", "گوگل میپس پر دیکھیں", "عرض على خرائط جوجل")}</a></span></li>
            {contactData.phone && <li><Phone size={16} aria-hidden="true" /><span>{contactData.phone}</span></li>}
            {contactData.email && <li><Mail size={16} aria-hidden="true" /><span><a href={`mailto:${contactData.email}`}>{contactData.email}</a></span></li>}
          </ul>
          {socialItems.length > 0 && (
            <ul style={{ marginTop: 12 }}>
              {socialItems.map(item => { const Icon = item.icon; return <li key={item.key}><a href={item.href} target="_blank" rel="noreferrer"><Icon size={16} aria-hidden="true" /> {item.label}</a></li>; })}
            </ul>
          )}
        </section>
      </div>
      <div className="page-frame footer-wordmark" aria-hidden="true">AL-JAMEATUL QADRIYA</div>
      <div className="page-frame footer-legal">
        <span>{copyright}</span>
        {footerData.legalText && <span>{footerData.legalText}</span>}
        {footerData.privacyUrl && <a href={footerData.privacyUrl}>{t(language, "Privacy", "رازداری", "الخصوصية")}</a>}
        {footerData.termsUrl && <a href={footerData.termsUrl}>{t(language, "Terms", "شرائط", "الشروط")}</a>}
        <span className="spacer" />
        {footerData.showLanguageSelector !== false && (
          <span className="footer-lang" role="group" aria-label={t(language, "Website language", "ویب سائٹ کی زبان", "لغة الموقع")}>
            {(Object.keys(languageMeta) as Language[]).map(option => (
              <button key={option} type="button" aria-pressed={language === option} onClick={() => onLanguage(option)}>
                {languageMeta[option].short}
              </button>
            ))}
          </span>
        )}
      </div>
    </footer>
  );
}

/* ---------- Announcements ---------- */

function announcementTargets(path: string, item: Announcement) {
  if (item.target === "all") return true;
  if (item.target === "home") return path === "/";
  try { const routes = JSON.parse(item.targetRoutes ?? "[]") as unknown; return Array.isArray(routes) && routes.includes(path); } catch { return false; }
}

export function Announcements({ data, language, path }: { data: SiteData; language: Language; path: string }) {
  const items = (data.announcements ?? []).filter(item => announcementTargets(path, item));
  const banners = items.filter(item => item.display === "banner");
  const popups = items.filter(item => item.display === "popup");
  const [dismissed, setDismissed] = useState<Record<number, boolean>>(() => {
    try { return JSON.parse(sessionStorage.getItem("announcements-dismissed") ?? "{}") as Record<number, boolean>; } catch { return {}; }
  });
  const popup = popups.find(item => !dismissed[item.id]);
  const dismiss = (id: number) => { const next = { ...dismissed, [id]: true }; setDismissed(next); try { sessionStorage.setItem("announcements-dismissed", JSON.stringify(next)); } catch { /* ignore */ } };
  const popupRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!popup) return;
    const container = popupRef.current;
    if (!container) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusables = () => Array.from(container.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")).filter(el => el.offsetParent !== null);
    focusables()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { dismiss(popup.id); return; }
      if (event.key !== "Tab") return;
      const list = focusables();
      if (list.length === 0) return;
      if (event.shiftKey && document.activeElement === list[0]) { event.preventDefault(); list[list.length - 1].focus(); }
      else if (!event.shiftKey && document.activeElement === list[list.length - 1]) { event.preventDefault(); list[0].focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("keydown", onKeyDown); if (previous && document.contains(previous)) previous.focus(); };
  }, [popup]);

  return (
    <>
      {banners.filter(item => !dismissed[item.id]).map(item => {
        const title = choose(item as unknown as Record<string, unknown>, "title", language, "");
        const body = choose(item as unknown as Record<string, unknown>, "body", language, "");
        const created = item.createdAt ? new Date(item.createdAt).getTime() : Number.NaN;
        const isNew = Number.isFinite(created) && Date.now() - created < 14 * 24 * 60 * 60 * 1000;
        return (
          <div key={item.id} className="announcement-banner" role="note">
            <div className="page-frame announcement-banner-inner">
              {isNew && <span className="badge-new">{t(language, "New", "نیا", "جديد")}</span>}
              <span><strong>{title}</strong>{body ? ` — ${body}` : ""}</span>
              <span className="spacer" />
              <button type="button" onClick={() => dismiss(item.id)} aria-label={t(language, "Dismiss announcement", "اعلان ہٹائیں", "تجاهل الإعلان")}><X size={18} aria-hidden="true" /></button>
            </div>
          </div>
        );
      })}
      {popup && (
        <div ref={popupRef} className="announcement-backdrop" role="dialog" aria-modal="true" aria-label={choose(popup as unknown as Record<string, unknown>, "title", language, "Announcement")}>
          <div className="announcement-popup">
            <button type="button" className="announcement-close" aria-label={t(language, "Close announcement", "اعلان بند کریں", "إغلاق الإعلان")} onClick={() => dismiss(popup.id)}><X size={20} aria-hidden="true" /></button>
            <h2>{choose(popup as unknown as Record<string, unknown>, "title", language, "")}</h2>
            <p>{choose(popup as unknown as Record<string, unknown>, "body", language, "")}</p>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- Bottom nav + maintenance ---------- */

export function MobileBottomNav({ path, language }: { path: string; language: Language }) {
  const items = [
    { href: "/", label: t(language, "Home", "ہوم", "الرئيسية"), icon: Home },
    { href: "/education", label: t(language, "Learn", "تعلیم", "تعلم"), icon: BookOpen },
    { href: "/donate", label: t(language, "Support", "تعاون", "دعم"), icon: Heart },
    { href: "/gallery", label: t(language, "Gallery", "گیلری", "المعرض"), icon: CalendarDays },
    { href: "/contact", label: t(language, "Contact", "رابطہ", "اتصل"), icon: Mail },
  ];
  return (
    <nav className="bottom-nav" aria-label={t(language, "Quick navigation", "فوری نیویگیشن", "التنقل السريع")}>
      {items.map(item => {
        const Icon = item.icon;
        return (
          <Link key={item.href} href={item.href} aria-current={path === item.href ? "page" : undefined}>
            <Icon size={20} aria-hidden="true" /><span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function MaintenanceNotice({ message, language }: { message: string; language: Language }) {
  return (
    <div className="site">
      <main className="page-frame maintenance">
        <div>
          <span className="brand-mark" aria-hidden="true" style={{ marginInline: "auto", marginBottom: 20 }}>ق</span>
          <h1>{t(language, "Temporarily unavailable", "عارضی طور پر دستیاب نہیں", "غير متاح مؤقتاً")}</h1>
          <p>{message || t(language, "The website is under maintenance. Please check back soon.", "ویب سائٹ کی دیکھ بھال جاری ہے۔ براہ کرم جلد دوبارہ دیکھیں۔", "الموقع قيد الصيانة. يرجى العودة قريباً.")}</p>
        </div>
      </main>
    </div>
  );
}
