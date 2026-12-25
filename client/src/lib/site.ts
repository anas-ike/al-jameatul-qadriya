// Shared site data types, language helpers and fallback content.
// The public site renders from one tRPC query (cms.publicSite); every
// CMS field exists in English, Urdu and Arabic, and `choose` picks the
// active language with an English fallback.

export type Language = "en" | "ur" | "ar";

export type ContentBlock = {
  key: string;
  titleEn: string | null; titleUr: string | null; titleAr: string | null;
  bodyEn: string | null; bodyUr: string | null; bodyAr: string | null;
  data: string | null;
};

export type NavigationItem = {
  id: number; area: "header" | "footer" | "important";
  labelEn: string; labelUr: string | null; labelAr: string | null;
  href: string; external: boolean;
};

export type GalleryImage = {
  id: number; categoryId: number; url: string;
  titleEn: string | null; titleUr: string | null; titleAr: string | null;
  captionEn: string | null; captionUr: string | null; captionAr: string | null;
  altEn: string; altUr: string | null; altAr: string | null;
  width: number | null; height: number | null;
};

export type GalleryCategory = { id: number; slug: string; nameEn: string; nameUr: string | null; nameAr: string | null };

export type Teacher = {
  id: number; nameEn: string; nameUr: string | null; nameAr: string | null;
  designationEn: string | null; designationUr: string | null; designationAr: string | null;
  biographyEn: string | null; biographyUr: string | null; biographyAr: string | null;
  photoUrl: string | null;
};

export type SiteEvent = Record<string, unknown> & {
  id?: number; titleEn?: string; titleUr?: string | null; titleAr?: string | null;
  descriptionEn?: string | null; descriptionUr?: string | null; descriptionAr?: string | null;
  eventDate?: string | null; locationEn?: string | null; locationUr?: string | null; locationAr?: string | null;
  source?: string;
};

export type Announcement = {
  id: number;
  titleEn: string; titleUr: string | null; titleAr: string | null;
  bodyEn: string | null; bodyUr: string | null; bodyAr: string | null;
  display: "banner" | "popup"; target: "all" | "home" | "routes";
  targetRoutes: string | null; createdAt: Date | string | null;
};

export type SiteData = {
  content: ContentBlock[];
  navigation: NavigationItem[];
  categories: GalleryCategory[];
  images: GalleryImage[];
  faculty: Teacher[];
  events: SiteEvent[];
  donationIntegration: { status: string; note: string | null } | null;
  announcements?: Announcement[];
  maintenance?: { enabled: boolean; message: string };
};

export const languageMeta: Record<Language, { short: string; label: string; dir: "ltr" | "rtl" }> = {
  en: { short: "EN", label: "English", dir: "ltr" },
  ur: { short: "اردو", label: "اردو", dir: "rtl" },
  ar: { short: "العربية", label: "العربية", dir: "rtl" },
};

export function t(language: Language, en: string, ur: string, ar: string): string {
  return language === "en" ? en : language === "ur" ? ur : ar;
}

export function choose(object: Record<string, unknown>, field: string, language: Language, fallback: string): string {
  const suffix = language === "en" ? "En" : language === "ur" ? "Ur" : "Ar";
  const value = object[`${field}${suffix}`] ?? object[`${field}En`] ?? fallback;
  return typeof value === "string" && value ? value : fallback;
}

export function parseData<T>(block: ContentBlock | undefined, fallback: T): T {
  if (!block?.data) return fallback;
  try { return JSON.parse(block.data) as T; } catch { return fallback; }
}

export function blockByKey(data: SiteData, key: string): ContentBlock | undefined {
  return data.content.find(block => block.key === key);
}

export function blockTitle(block: ContentBlock | undefined, language: Language, fallback: string): string {
  if (!block) return fallback;
  return choose(block as unknown as Record<string, unknown>, "title", language, fallback);
}

export function blockBody(block: ContentBlock | undefined, language: Language, fallback: string): string {
  if (!block) return fallback;
  return choose(block as unknown as Record<string, unknown>, "body", language, fallback);
}

// Institution location on Google Maps. The contact.details block can
// override it with its own mapUrl; otherwise this link is used.
export const MAP_URL = "https://maps.app.goo.gl/orKWRVDKS5SrorRr8";

export const fallbackNavigation: NavigationItem[] = [
  { id: -1, area: "header", labelEn: "Home", labelUr: "ہوم", labelAr: "الرئيسية", href: "/", external: false },
  { id: -2, area: "header", labelEn: "About", labelUr: "تعارف", labelAr: "من نحن", href: "/about", external: false },
  { id: -3, area: "header", labelEn: "Education", labelUr: "تعلیم", labelAr: "التعليم", href: "/education", external: false },
  { id: -7, area: "header", labelEn: "Quran", labelUr: "قرآن", labelAr: "القرآن", href: "/quran", external: false },
  { id: -4, area: "header", labelEn: "Gallery", labelUr: "گیلری", labelAr: "المعرض", href: "/gallery", external: false },
  { id: -5, area: "header", labelEn: "Events", labelUr: "تقریبات", labelAr: "الفعاليات", href: "/events", external: false },
  { id: -6, area: "header", labelEn: "Contact", labelUr: "رابطہ", labelAr: "اتصل بنا", href: "/contact", external: false },
];

export const quranNavItem: NavigationItem = { id: -7, area: "header", labelEn: "Quran", labelUr: "قرآن", labelAr: "القرآن", href: "/quran", external: false };

export function headerLinks(data: SiteData): NavigationItem[] {
  const stored = data.navigation.filter(item => item.area === "header");
  if (!stored.length) return fallbackNavigation;
  if (stored.some(item => item.href === "/quran")) return stored;
  const copy = [...stored];
  const at = copy.findIndex(item => item.href === "/education");
  copy.splice(at >= 0 ? at + 1 : copy.length, 0, quranNavItem);
  return copy;
}

export const fallbackGalleryCategories: GalleryCategory[] = [
  { id: -1, slug: "campus", nameEn: "Campus", nameUr: "کیمپس", nameAr: "الحرم" },
  { id: -2, slug: "learning", nameEn: "Learning", nameUr: "تعلیم", nameAr: "التعلم" },
];

export const fallbackGalleryImages: GalleryImage[] = [
  { id: -1, categoryId: -1, url: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/entrance-front.webp", titleEn: "Campus entrance", titleUr: "کیمپس کا داخلی راستہ", titleAr: "مدخل الحرم", captionEn: "The entrance to AL-JAMEATUL QADRIYA.", captionUr: "الجامعۃ القادریہ کا داخلی راستہ۔", captionAr: "مدخل الجامعة القادرية.", altEn: "Front entrance of the campus", altUr: "کیمپس کا سامنے کا داخلی راستہ", altAr: "المدخل الأمامي للحرم", width: null, height: null },
  { id: -2, categoryId: -1, url: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/hall-pillars.webp", titleEn: "Learning hall", titleUr: "تعلیمی ہال", titleAr: "قاعة التعلم", captionEn: "A bright hall prepared for learning.", captionUr: "تعلیم کے لیے تیار روشن ہال۔", captionAr: "قاعة مشرقة مهيأة للتعلم.", altEn: "Green-pillared learning hall", altUr: "سبز ستونوں والا تعلیمی ہال", altAr: "قاعة تعلم ذات أعمدة خضراء", width: null, height: null },
  { id: -3, categoryId: -1, url: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/morning-assembly-high-angle.webp", titleEn: "Morning assembly", titleUr: "صبح کی اسمبلی", titleAr: "الطابور الصباحي", captionEn: "Students gathered across the campus courtyard.", captionUr: "طلبہ کیمپس کے صحن میں جمع ہیں۔", captionAr: "طلاب مجتمعون في ساحة الحرم.", altEn: "Students gathered in the campus courtyard", altUr: "کیمپس کے صحن میں جمع طلبہ", altAr: "طلاب مجتمعون في ساحة الحرم", width: null, height: null },
  { id: -4, categoryId: -2, url: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/corridor-wide.webp", titleEn: "Campus corridor", titleUr: "کیمپس کی راہداری", titleAr: "ممر الحرم", captionEn: "A corridor connecting the learning spaces.", captionUr: "تعلیمی جگہوں کو ملانے والی راہداری۔", captionAr: "ممر يصل بين مساحات التعلم.", altEn: "Wide turquoise campus corridor", altUr: "کیمپس کی وسیع فیروزی راہداری", altAr: "ممر فيروزي واسع في الحرم", width: null, height: null },
  { id: -5, categoryId: -2, url: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/courtyard-library.webp", titleEn: "Library side", titleUr: "لائبریری کی طرف", titleAr: "جهة المكتبة", captionEn: "The courtyard side of the learning facilities.", captionUr: "تعلیمی سہولیات کی طرف صحن کا منظر۔", captionAr: "جانب الساحة من مرافق التعلم.", altEn: "Courtyard facade beside the library", altUr: "لائبریری کے پاس صحن کا منظر", altAr: "واجهة الساحة بجانب المكتبة", width: null, height: null },
  { id: -6, categoryId: -2, url: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/classroom-green-mats.webp", titleEn: "Classroom", titleUr: "کلاس روم", titleAr: "فصل دراسي", captionEn: "A classroom arranged for daily study.", captionUr: "روزانہ تعلیم کے لیے ترتیب دیا گیا کلاس روم۔", captionAr: "فصل دراسي مرتب للدراسة اليومية.", altEn: "Classroom with green floor mats", altUr: "سبز چٹائیوں والا کلاس روم", altAr: "فصل دراسي بحصائر أرضية خضراء", width: null, height: null },
];

export const fallbackProgrammeData = {
  islamic: { en: ["Dars-e-Nizami", "Hifz-ul-Quran", "Qira'at", "Daur-e-Hifz", "Islamic studies"], ur: ["درسِ نظامی", "حفظُ القرآن", "قرأت", "دورۂ حفظ", "اسلامی علوم"], ar: ["الدرس النظامي", "حفظ القرآن", "القراءات", "دورة الحفظ", "الدراسات الإسلامية"] },
  primary: { en: ["English", "Hindi", "Mathematics", "Computer studies", "Other relevant primary subjects"], ur: ["انگریزی", "ہندی", "ریاضی", "کمپیوٹر تعلیم", "دیگر متعلقہ ابتدائی مضامین"], ar: ["اللغة الإنجليزية", "اللغة الهندية", "الرياضيات", "دراسات الحاسوب", "مواد ابتدائية أخرى ذات صلة"] },
};

export type PrayerName = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";

export type LocalPrayerInfo = {
  city: string; country: string; timezone: string;
  localTime: string; localDate: string; gregorianDate: string; hijriDate: string;
  prayers: Partial<Record<PrayerName, string>>;
  nextPrayer: { name: PrayerName; time: string } | null;
  locationSource: "ip" | "fallback"; locationNote: string;
};

export const prayerOrder: PrayerName[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

export function prayerLabel(name: PrayerName, language: Language): string {
  const labels: Record<PrayerName, [string, string, string]> = {
    Fajr: ["Fajr", "فجر", "الفجر"], Dhuhr: ["Dhuhr", "ظہر", "الظهر"], Asr: ["Asr", "عصر", "العصر"],
    Maghrib: ["Maghrib", "مغرب", "المغرب"], Isha: ["Isha", "عشاء", "العشاء"],
  };
  return labels[name][language === "en" ? 0 : language === "ur" ? 1 : 2];
}

export function isExternal(href: string): boolean {
  return /^https?:\/\//.test(href);
}

export function allowPublicSelection(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && Boolean(target.closest("input, textarea, select, [contenteditable=\"true\"]"));
}
