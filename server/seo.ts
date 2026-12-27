type LocalizedBlock = { key: string; titleEn: string | null; bodyEn: string | null; data: string | null };
type PublicData = { content: LocalizedBlock[] };

type SeoPage = { title: string; description: string; heading: string; body: string };

const routes: Record<string, SeoPage> = {
  "/": {
    title: "AL-JAMEATUL QADRIYA | Islamic Education in Jaltolia",
    description: "AL-JAMEATUL QADRIYA in Jaltolia, Siwan, Bihar provides Islamic education alongside primary schooling through Class 8.",
    heading: "Knowledge is Light.",
    body: "AL-JAMEATUL QADRIYA is an Islamic educational institution in Jaltolia, Siwan, Bihar, offering Islamic education alongside primary schooling through Class 8.",
  },
  "/about": { title: "About Us | AL-JAMEATUL QADRIYA", description: "Learn the verified history, educational pillars and community roots of AL-JAMEATUL QADRIYA in Jaltolia.", heading: "A history rooted in Jaltolia", body: "The institution began as a community initiative for Islamic education and has developed around Educational System, Training System and Developmental Progress." },
  "/education": { title: "Education | AL-JAMEATUL QADRIYA", description: "Islamic education and primary schooling at AL-JAMEATUL QADRIYA in Jaltolia, Siwan, Bihar.", heading: "Two paths of learning", body: "Islamic education and primary schooling are presented together at AL-JAMEATUL QADRIYA." },
  "/teachers": { title: "Teachers | AL-JAMEATUL QADRIYA", description: "View verified faculty profiles published by AL-JAMEATUL QADRIYA.", heading: "Teachers and faculty", body: "Verified teacher profiles are published by the institution when available." },
  "/events": { title: "Events | AL-JAMEATUL QADRIYA", description: "Explore institution events published by AL-JAMEATUL QADRIYA in Jaltolia.", heading: "Events at the institution", body: "Upcoming and past events appear here when they are published by the institution." },
  "/gallery": { title: "Gallery | AL-JAMEATUL QADRIYA", description: "Browse authentic campus, classroom, student assembly and educational photographs from AL-JAMEATUL QADRIYA.", heading: "Campus gallery", body: "The gallery contains authentic images from the institution’s supplied campus collection." },
  "/live": { title: "Live | AL-JAMEATUL QADRIYA", description: "Find livestream information published by AL-JAMEATUL QADRIYA.", heading: "Live broadcast", body: "A live broadcast appears here when an administrator configures a validated video source." },
  "/donate": { title: "Donate Us | AL-JAMEATUL QADRIYA", description: "Learn about Sadaqah Jariyah support for education, accommodation, meals and educational resources at AL-JAMEATUL QADRIYA.", heading: "A lasting gift of learning", body: "Support AL-JAMEATUL QADRIYA through Sadaqah Jariyah. Bank transfer and UPI details are listed on the donation page." },
  "/contact": { title: "Contact Us | AL-JAMEATUL QADRIYA", description: "Contact AL-JAMEATUL QADRIYA in Jaltolia, Siwan, Bihar for general enquiries.", heading: "Contact the institution", body: "Use the institution’s contact form for general enquiries." },
  "/donation/success": { title: "Donation status | AL-JAMEATUL QADRIYA", description: "Donation status information for AL-JAMEATUL QADRIYA.", heading: "Donation status", body: "No payment is processed through the website while online donation is unavailable." },
  "/donation/cancelled": { title: "Donation was not completed | AL-JAMEATUL QADRIYA", description: "Donation status information for AL-JAMEATUL QADRIYA.", heading: "Donation was not completed", body: "No payment is processed through the website while online donation is unavailable." },
  "/quran": { title: "Quran | AL-JAMEATUL QADRIYA", description: "Read the Holy Quran with English and Urdu translation, word-by-word meanings, tafsir and audio recitation at AL-JAMEATUL QADRIYA.", heading: "The Holy Quran", body: "Read all 114 surahs of the Holy Quran with English (Saheeh International) and Urdu translation, word-by-word meanings, tafsir and audio recitation." },
};

// [name, ayah count] per surah, generated from client/public/quran/metadata.json.
const surahs: Array<[string, number]> = [
  ["Al-Fatihah", 7], ["Al-Baqarah", 286], ["Ali 'Imran", 200], ["An-Nisa", 176], ["Al-Ma'idah", 120], ["Al-An'am", 165],
  ["Al-A'raf", 206], ["Al-Anfal", 75], ["At-Tawbah", 129], ["Yunus", 109], ["Hud", 123], ["Yusuf", 111],
  ["Ar-Ra'd", 43], ["Ibrahim", 52], ["Al-Hijr", 99], ["An-Nahl", 128], ["Al-Isra", 111], ["Al-Kahf", 110],
  ["Maryam", 98], ["Taha", 135], ["Al-Anbya", 112], ["Al-Hajj", 78], ["Al-Mu'minun", 118], ["An-Nur", 64],
  ["Al-Furqan", 77], ["Ash-Shu'ara", 227], ["An-Naml", 93], ["Al-Qasas", 88], ["Al-'Ankabut", 69], ["Ar-Rum", 60],
  ["Luqman", 34], ["As-Sajdah", 30], ["Al-Ahzab", 73], ["Saba", 54], ["Fatir", 45], ["Ya-Sin", 83],
  ["As-Saffat", 182], ["Sad", 88], ["Az-Zumar", 75], ["Ghafir", 85], ["Fussilat", 54], ["Ash-Shuraa", 53],
  ["Az-Zukhruf", 89], ["Ad-Dukhan", 59], ["Al-Jathiyah", 37], ["Al-Ahqaf", 35], ["Muhammad", 38], ["Al-Fath", 29],
  ["Al-Hujurat", 18], ["Qaf", 45], ["Adh-Dhariyat", 60], ["At-Tur", 49], ["An-Najm", 62], ["Al-Qamar", 55],
  ["Ar-Rahman", 78], ["Al-Waqi'ah", 96], ["Al-Hadid", 29], ["Al-Mujadila", 22], ["Al-Hashr", 24], ["Al-Mumtahanah", 13],
  ["As-Saf", 14], ["Al-Jumu'ah", 11], ["Al-Munafiqun", 11], ["At-Taghabun", 18], ["At-Talaq", 12], ["At-Tahrim", 12],
  ["Al-Mulk", 30], ["Al-Qalam", 52], ["Al-Haqqah", 52], ["Al-Ma'arij", 44], ["Nuh", 28], ["Al-Jinn", 28],
  ["Al-Muzzammil", 20], ["Al-Muddaththir", 56], ["Al-Qiyamah", 40], ["Al-Insan", 31], ["Al-Mursalat", 50], ["An-Naba", 40],
  ["An-Nazi'at", 46], ["'Abasa", 42], ["At-Takwir", 29], ["Al-Infitar", 19], ["Al-Mutaffifin", 36], ["Al-Inshiqaq", 25],
  ["Al-Buruj", 22], ["At-Tariq", 17], ["Al-A'la", 19], ["Al-Ghashiyah", 26], ["Al-Fajr", 30], ["Al-Balad", 20],
  ["Ash-Shams", 15], ["Al-Layl", 21], ["Ad-Duhaa", 11], ["Ash-Sharh", 8], ["At-Tin", 8], ["Al-'Alaq", 19],
  ["Al-Qadr", 5], ["Al-Bayyinah", 8], ["Az-Zalzalah", 8], ["Al-'Adiyat", 11], ["Al-Qari'ah", 11], ["At-Takathur", 8],
  ["Al-'Asr", 3], ["Al-Humazah", 9], ["Al-Fil", 5], ["Quraysh", 4], ["Al-Ma'un", 7], ["Al-Kawthar", 3],
  ["Al-Kafirun", 6], ["An-Nasr", 3], ["Al-Masad", 5], ["Al-Ikhlas", 4], ["Al-Falaq", 5], ["An-Nas", 6],
];

function surahSeoPage(n: number): SeoPage | null {
  const surah = surahs[n - 1];
  if (!surah) return null;
  const [name, ayahs] = surah;
  return {
    title: `Surah ${name} (${n}) — Quran | AL-JAMEATUL QADRIYA`,
    description: `Read Surah ${name}, the ${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"} surah of the Holy Quran (${ayahs} ayahs), with English and Urdu translation, word-by-word meanings, tafsir and audio recitation.`,
    heading: `Surah ${name}`,
    body: `Surah ${name} is the ${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"} surah of the Holy Quran and contains ${ayahs} ayahs. Read it with English and Urdu translation, word-by-word meanings, tafsir and audio recitation.`,
  };
}

const publicPaths = Object.keys(routes);
const adminPrefix = "/admin";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[character] as string));
}

function block(data: PublicData, key: string) { return data.content.find(item => item.key === key); }
function parseData(value: string | null) { try { return value ? JSON.parse(value) as Record<string, unknown> : {}; } catch { return {}; } }

type SeoSettings = { canonicalUrl?: string; robots?: string; ogImage?: string; pages?: Record<string, { title?: string; description?: string }> };
function publicOrigin(value: unknown) {
  if (typeof value !== "string" || !value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    // Reject placeholder hosts (e.g. your-real-domain.example from the
    // .env template): a crawler on a cold hit must never be told the
    // canonical page lives on a placeholder domain.
    if (url.hostname.endsWith(".example") || url.hostname.includes("your-real-domain")) return null;
    return url.origin;
  } catch { return null; }
}
export function getSeoSettings(data: PublicData) {
  const settings = parseData(block(data, "seo.settings")?.data ?? null) as SeoSettings;
  return { ...settings, canonicalOrigin: publicOrigin(settings.canonicalUrl) || publicOrigin(process.env.PUBLIC_SITE_URL) || "https://aljameatulqadriya.com" };
}

export function getSeoPage(pathname: string, data: PublicData): SeoPage | null {
  const surahMatch = pathname.match(/^\/quran\/(\d{1,3})$/);
  if (surahMatch) return surahSeoPage(Number(surahMatch[1]));
  const page = routes[pathname];
  if (!page) return null;
  const settings = getSeoSettings(data);
  const override = settings.pages?.[pathname];
  if (pathname === "/") {
    const seo = block(data, "seo.settings"); const hero = block(data, "home.hero");
    return {
      title: override?.title || seo?.titleEn || page.title,
      description: override?.description || seo?.bodyEn || page.description,
      heading: hero?.titleEn || page.heading,
      body: hero?.bodyEn || page.body,
    };
  }
  return { ...page, title: override?.title || page.title, description: override?.description || page.description };
}

export function renderSeoDocument(template: string, pathname: string, data: PublicData) {
  const seo = getSeoPage(pathname, data);
  const isAdmin = pathname === "/admin" || pathname === "/admin/login" || pathname.startsWith(`${adminPrefix}/`);
  const isPublic = Boolean(seo);
  const status = isPublic || isAdmin ? 200 : 404;
  const title = seo?.title || (isAdmin ? "Admin login | AL-JAMEATUL QADRIYA" : "Page not found | AL-JAMEATUL QADRIYA");
  const description = seo?.description || "This page is not available.";
  const identity = block(data, "site.identity");
  const identityData = parseData(identity?.data ?? null);
  const settings = getSeoSettings(data);
  const location = typeof identityData.location === "string" ? identityData.location : "Jaltolia, Siwan, Bihar, India";
  const robots = isPublic && typeof settings.robots === "string" && /^(?:index|noindex),(?:follow|nofollow)$/i.test(settings.robots.replace(/\s/g, "")) ? settings.robots.replace(/\s/g, "") : (isPublic ? "index,follow" : "noindex,nofollow");
  const canonical = isPublic && settings.canonicalOrigin ? `${settings.canonicalOrigin}${pathname}` : null;
  const ogImage = canonical && typeof settings.ogImage === "string" ? (settings.ogImage.startsWith("https://") ? settings.ogImage : settings.ogImage.startsWith("/") ? `${settings.canonicalOrigin}${settings.ogImage}` : null) : null;
  const head = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<meta name="robots" content="${robots}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="AL-JAMEATUL QADRIYA">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta name="twitter:card" content="summary">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
    ...(canonical ? [`<link rel="canonical" href="${escapeHtml(canonical)}">`, `<meta property="og:url" content="${escapeHtml(canonical)}">`] : []),
    ...(ogImage ? [`<meta property="og:image" content="${escapeHtml(ogImage)}">`, `<meta name="twitter:image" content="${escapeHtml(ogImage)}">`] : []),
  ].join("\n    ");
  const extraBlockKey = ({ "/about": "about.story", "/education": "home.programmes", "/donate": "donation.introduction" } as Record<string, string>)[pathname];
  const extraBody = extraBlockKey ? (block(data, extraBlockKey)?.bodyEn || "").trim() : "";
  const fallback = seo ? `<main><header><p>${escapeHtml(identity?.titleEn || "AL-JAMEATUL QADRIYA")}</p><p>${escapeHtml(location)}</p></header><article><h1>${escapeHtml(seo.heading)}</h1><p>${escapeHtml(seo.body)}</p>${extraBody ? `<p>${escapeHtml(extraBody.slice(0, 700))}</p>` : ""}<nav><a href="/">Home</a> <a href="/about">About Us</a> <a href="/education">Education</a> <a href="/teachers">Teachers</a> <a href="/events">Events</a> <a href="/gallery">Gallery</a> <a href="/quran">Quran</a> <a href="/live">Live</a> <a href="/donate">Donate Us</a> <a href="/contact">Contact Us</a></nav></article></main>` : "";
  const noScript = seo ? `<noscript>${fallback}</noscript>` : `<noscript><main><h1>${status === 404 ? "Page not found" : "Administration"}</h1><p>${status === 404 ? "The requested page could not be found." : "JavaScript is required for protected administration."}</p></main></noscript>`;
  // The same fallback also sits inside #root so crawlers that read raw HTML
  // see real headings, text and links; React replaces it on load.
  const withRoot = seo ? template.replace('<div id="root"></div>', `<div id="root">${fallback}</div>`) : template;
  return { status, html: withRoot.replace("<!-- seo-head -->", head).replace("<!-- seo-body -->", noScript) };
}

export function publicRobots(data: PublicData) {
  const { canonicalOrigin: origin } = getSeoSettings(data);
  return ["User-agent: *", "Allow: /", "Disallow: /api/", "Disallow: /admin/", ...(origin ? [`Sitemap: ${origin}/sitemap.xml`] : ["# Sitemap will be published once PUBLIC_SITE_URL is configured."])].join("\n");
}

export function publicSitemap(data: PublicData) {
  const { canonicalOrigin: origin } = getSeoSettings(data);
  if (!origin) return null;
  const quranPaths = surahs.map((_, index) => `/quran/${index + 1}`);
  const urls = [...publicPaths, ...quranPaths].map(path => `<url><loc>${escapeHtml(`${origin}${path}`)}</loc></url>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}
