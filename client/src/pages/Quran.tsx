import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Copy, Pause, Play, RotateCcw, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";

// Quran section — data comes from QUL (Quranic Universal Library) datasets,
// converted at build time by scripts/build-quran-data.mjs into static JSON
// under /quran/. Nothing here calls a live Quran API at runtime.

type Language = "en" | "ur" | "ar";

type SurahMeta = {
  id: number;
  nameEn: string;
  nameAr: string;
  nameUr: string;
  ayahs: number;
  revelation: "makkah" | "madinah";
  infoEn?: string;
  infoUr?: string;
  infoAr?: string;
};

type Word = { ar: string; en?: string; ur?: string; root?: string; lemma?: string; stem?: string };

type Ayah = {
  n: number;
  ar: string;
  en?: string;
  ur?: string;
  enFootnotes?: string[];
  urFootnotes?: string[];
  words?: Word[];
  translit?: string;
  tafsirEn?: string;
  tafsirUr?: string;
  similar?: string[];
  themes?: string[];
};

type Segment = [number, number, number, number]; // [ayah, wordIndex, startMs, endMs]

type SurahData = {
  meta: SurahMeta;
  ayahs: Ayah[];
  audioUrl?: string;
  segments?: Segment[];
};

type SearchEntry = { ref: string; surah: number; ayah: number; ar: string; en: string; ur: string };

function t(language: Language, en: string, ur: string, ar: string): string {
  return language === "en" ? en : language === "ur" ? ur : ar;
}

function dirOf(language: Language): "ltr" | "rtl" {
  return language === "en" ? "ltr" : "rtl";
}

function toArabicIndic(n: number): string {
  return String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

// The word-by-word data ends each ayah with its number as a final token.
// It is the ayah-end marker, not a recited word, so it is not rendered as
// a word — the gold ۝ marker carries the number instead.
function ayahWords(ayah: Ayah): Word[] {
  const words = ayah.words ?? [];
  const last = words[words.length - 1];
  return last && /^[٠-٩]+$/.test(last.ar) ? words.slice(0, -1) : words;
}

// Bounded fetch with a manual AbortController timeout (older phone browsers
// lack AbortSignal.timeout). Every query gets its own loading/error state so
// a failure surfaces as a panel with a retry, never an endless spinner.
async function fetchJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw new Error("Request timed out after 15 seconds.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

type QueryState<T> = { status: "loading" | "ready" | "error"; data: T | null; error: string | null };

function useJson<T>(url: string | null): QueryState<T> & { retry: () => void } {
  const [state, setState] = useState<QueryState<T>>({ status: "loading", data: null, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!url) return;
    let active = true;
    setState(current => ({ status: "loading", data: current.data, error: null }));
    fetchJson<T>(url)
      .then(data => { if (active) setState({ status: "ready", data, error: null }); })
      .catch((error: unknown) => { if (active) setState({ status: "error", data: null, error: error instanceof Error ? error.message : "Load failed" }); });
    return () => { active = false; };
  }, [url, attempt]);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  return { ...state, retry };
}

function ErrorPanel({ language, message, onRetry }: { language: Language; message: string; onRetry: () => void }) {
  return (
    <div className="quran-error" role="alert">
      <p>{t(language, "This part could not be loaded. Please check your connection and try again.", "یہ حصہ لوڈ نہیں ہو سکا۔ براہ کرم اپنا کنکشن چیک کریں اور دوبارہ کوشش کریں۔", "تعذّر تحميل هذا الجزء. يرجى التحقق من الاتصال والمحاولة مجدداً.")}</p>
      <p className="quran-error-detail">{message}</p>
      <button type="button" className="quran-retry" onClick={onRetry}>
        <RotateCcw size={16} aria-hidden="true" /> {t(language, "Try again", "دوبارہ کوشش کریں", "حاول مجدداً")}
      </button>
    </div>
  );
}

function LoadingNote({ language }: { language: Language }) {
  return <p className="quran-loading" role="status">{t(language, "Loading…", "لوڈ ہو رہا ہے…", "جارٍ التحميل…")}</p>;
}

const LAST_KEY = "alqadriya-quran-last";
const BOOKMARKS_KEY = "alqadriya-quran-bookmarks";
const SETTINGS_KEY = "alqadriya-quran-settings-v2";

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
}

type ReaderSettings = { showEn: boolean; showUr: boolean; wbw: boolean; fontScale: number };

function defaultSettings(): ReaderSettings {
  return {
    showEn: false,
    showUr: false,
    wbw: false,
    fontScale: 1,
  };
}

function surahName(meta: SurahMeta, language: Language): string {
  return language === "en" ? meta.nameEn : language === "ur" ? meta.nameUr || meta.nameEn : meta.nameAr;
}

function QuranIndex({ language }: { language: Language }) {
  const meta = useJson<SurahMeta[]>("/quran/metadata.json");
  const [query, setQuery] = useState("");
  const [searchIndex, setSearchIndex] = useState<SearchEntry[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const last = readStorage<{ surah: number; ayah: number } | null>(LAST_KEY, null);
  const bookmarks = readStorage<string[]>(BOOKMARKS_KEY, []);

  const surahs = meta.data ?? [];
  const normalized = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!normalized) return surahs;
    return surahs.filter(s =>
      String(s.id) === normalized ||
      s.nameEn.toLowerCase().includes(normalized) ||
      s.nameAr.includes(query.trim()) ||
      (s.nameUr && s.nameUr.includes(query.trim())),
    );
  }, [surahs, normalized, query]);

  const ayahResults = useMemo(() => {
    if (!searchIndex || normalized.length < 3) return [];
    const q = query.trim();
    const lower = q.toLowerCase();
    const out: SearchEntry[] = [];
    for (const entry of searchIndex) {
      if (entry.en.toLowerCase().includes(lower) || entry.ur.includes(q) || entry.ar.includes(q) || entry.ref === q) {
        out.push(entry);
        if (out.length >= 50) break;
      }
    }
    return out;
  }, [searchIndex, normalized, query]);

  useEffect(() => {
    if (normalized.length < 3 || searchIndex || searchLoading) return;
    setSearchLoading(true);
    setSearchError(null);
    fetchJson<SearchEntry[]>("/quran/search-index.json")
      .then(data => setSearchIndex(data))
      .catch((error: unknown) => setSearchError(error instanceof Error ? error.message : "Search index failed to load"))
      .finally(() => setSearchLoading(false));
  }, [normalized, searchIndex, searchLoading]);

  const lastMeta = last ? surahs.find(s => s.id === last.surah) : undefined;

  return (
    <section className="quran-section page-frame" dir={dirOf(language)}>
      <div className="quran-hero">
        <p className="quran-hero-kicker" dir="rtl" lang="ar">ٱقْرَأْ بِٱسْمِ رَبِّكَ</p>
        <h1>{t(language, "The Holy Quran", "قرآن پاک", "القرآن الكريم")}</h1>
        <p>{t(language, "Read the Quran with English and Urdu translation, word-by-word meanings, tafsir and recitation by Mishari Rashid Al-Afasy.", "قرآن پاک انگریزی اور اردو ترجمے، لفظ بہ لفظ معانی، تفسیر اور مشاری راشد العفاسی کی تلاوت کے ساتھ پڑھیں۔", "اقرأ القرآن الكريم مع الترجمة الإنجليزية والأردية ومعاني الكلمات والتفسير وتلاوة مشاري راشد العفاسي.")}</p>
      </div>

      <div className="quran-search">
        <Search size={20} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder={t(language, "Search surahs or ayahs (e.g. Al-Kahf, 2:255, mercy)…", "سورت یا آیت تلاش کریں…", "ابحث في السور أو الآيات…")}
          aria-label={t(language, "Search the Quran", "قرآن میں تلاش کریں", "ابحث في القرآن")}
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label={t(language, "Clear search", "تلاش صاف کریں", "مسح البحث")}>
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {last && lastMeta && !query && (
        <Link href={`/quran/${last.surah}#a${last.ayah}`} className="quran-continue">
          <span className="quran-continue-label">{t(language, "Continue reading", "پڑھنا جاری رکھیں", "تابع القراءة")}</span>
          <strong>{surahName(lastMeta, language)} · {t(language, "Ayah", "آیت", "الآية")} {last.ayah}</strong>
        </Link>
      )}

      {bookmarks.length > 0 && !query && (
        <div className="quran-bookmarks">
          <h2>{t(language, "Bookmarks", "نشانات", "العلامات")}</h2>
          <div className="quran-bookmark-chips">
            {bookmarks.map(ref => {
              const [s, a] = ref.split(":").map(Number);
              const m = surahs.find(x => x.id === s);
              return (
                <Link key={ref} href={`/quran/${s}#a${a}`} className="quran-bookmark-chip">
                  <BookmarkCheck size={16} aria-hidden="true" /> {m ? surahName(m, language) : s} {ref}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {meta.status === "loading" && <LoadingNote language={language} />}
      {meta.status === "error" && <ErrorPanel language={language} message={meta.error ?? ""} onRetry={meta.retry} />}

      {meta.status === "ready" && (
        <>
          {normalized.length >= 3 && (
            <div className="quran-ayah-results">
              <h2>{t(language, "Ayah results", "آیات کے نتائج", "نتائج الآيات")}</h2>
              {searchLoading && <LoadingNote language={language} />}
              {searchError && <ErrorPanel language={language} message={searchError} onRetry={() => { setSearchIndex(null); setSearchError(null); }} />}
              {!searchLoading && !searchError && ayahResults.length === 0 && (
                <p className="quran-empty">{t(language, "No ayahs matched your search.", "کوئی آیت نہیں ملی۔", "لم تُوجد آيات مطابقة.")}</p>
              )}
              {ayahResults.map(entry => (
                <Link key={entry.ref} href={`/quran/${entry.surah}#a${entry.ayah}`} className="quran-ayah-result">
                  <span className="quran-ayah-result-ref">{entry.ref}</span>
                  <span className="quran-ayah-result-ar" dir="rtl" lang="ar">{entry.ar}</span>
                  <span className="quran-ayah-result-tr">{language === "ur" ? entry.ur : entry.en}</span>
                </Link>
              ))}
            </div>
          )}

          <div className="quran-surah-grid">
            {filtered.map(s => (
              <Link key={s.id} href={`/quran/${s.id}`} className="quran-surah-card">
                <span className="quran-surah-number">{s.id}</span>
                <span className="quran-surah-names">
                  <strong>{surahName(s, language)}</strong>
                  <small>{s.ayahs} {t(language, "ayahs", "آیات", "آية")} · {s.revelation === "makkah" ? t(language, "Makki", "مکی", "مكية") : t(language, "Madani", "مدنی", "مدنية")}</small>
                </span>
                <span className="quran-surah-ar" dir="rtl" lang="ar">{s.nameAr}</span>
              </Link>
            ))}
          </div>
          {filtered.length === 0 && (
            <p className="quran-empty">{t(language, "No surahs matched your search.", "کوئی سورت نہیں ملی۔", "لم تُوجد سور مطابقة.")}</p>
          )}
        </>
      )}

      <p className="quran-credits">
        {t(language, "Quran text, translations, tafsir and recitation data: Quranic Universal Library (QUL) by Tarteel AI. English translation: Saheeh International. Urdu translation: Muhammad Junagarhi. Recitation: Mishari Rashid Al-Afasy.", "قرآنی متن، تراجم، تفسیر اور تلاوت کا ڈیٹا: Quranic Universal Library (QUL) از Tarteel AI۔ انگریزی ترجمہ: Saheeh International۔ اردو ترجمہ: محمد جوناگڑھی۔ تلاوت: مشاری راشد العفاسی۔", "بيانات النص القرآني والترجمات والتفسير والتلاوة: المكتبة القرآنية العالمية (QUL) من Tarteel AI. الترجمة الإنجليزية: Saheeh International. الترجمة الأردية: محمد جوناغرهي. التلاوة: مشاري راشد العفاسي.")}
      </p>
    </section>
  );
}

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function QuranReader({ surahId, language }: { surahId: number; language: Language }) {
  const surah = useJson<SurahData>(`/quran/surahs/${surahId}.json`);
  const [settings, setSettings] = useState<ReaderSettings>(() => ({ ...defaultSettings(), ...readStorage<Partial<ReaderSettings>>(SETTINGS_KEY, {}) }));
  const [bookmarks, setBookmarks] = useState<string[]>(() => readStorage<string[]>(BOOKMARKS_KEY, []));
  const [openTafsir, setOpenTafsir] = useState<number | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [playMode, setPlayMode] = useState<"surah" | "ayah">("surah");
  const [currentMs, setCurrentMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [showPageTafsir, setShowPageTafsir] = useState(false);
  const [copiedPage, setCopiedPage] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopAtRef = useRef<number | null>(null);

  const data = surah.data;
  const segments = useMemo(() => data?.segments ?? [], [data]);

  const updateSettings = useCallback((patch: Partial<ReaderSettings>) => {
    setSettings(current => {
      const next = { ...current, ...patch };
      writeStorage(SETTINGS_KEY, next);
      return next;
    });
  }, []);

  const toggleBookmark = useCallback((ref: string) => {
    setBookmarks(current => {
      const next = current.includes(ref) ? current.filter(r => r !== ref) : [...current, ref];
      writeStorage(BOOKMARKS_KEY, next);
      return next;
    });
  }, []);

  // Scroll to #a{n} once the surah has loaded.
  useEffect(() => {
    if (!data) return;
    const hash = window.location.hash;
    const match = hash.match(/^#a(\d+)$/);
    if (match) {
      const el = document.getElementById(`ayah-${match[1]}`);
      if (el) window.setTimeout(() => el.scrollIntoView({ block: "start" }), 60);
    }
  }, [data]);

  // Track last-read ayah as the reader scrolls.
  useEffect(() => {
    if (!data) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const n = Number((entry.target as HTMLElement).dataset.ayah);
          if (n) writeStorage(LAST_KEY, { surah: surahId, ayah: n });
        }
      }
    }, { rootMargin: "-30% 0px -55% 0px" });
    document.querySelectorAll(".quran-ayah").forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [data, surahId, settings.showEn, settings.showUr]);

  const currentSegment = useMemo(() => {
    if (!segments.length) return null;
    let found: Segment | null = null;
    for (const seg of segments) {
      if (currentMs >= seg[2] && currentMs < seg[3]) { found = seg; break; }
      if (seg[2] <= currentMs) found = seg;
    }
    return found;
  }, [segments, currentMs]);

  const playFrom = useCallback((ms: number, mode: "surah" | "ayah", stopAtMs: number | null) => {
    const audio = audioRef.current;
    if (!audio) return;
    stopAtRef.current = stopAtMs;
    setPlayMode(mode);
    audio.currentTime = ms / 1000;
    void audio.play().catch(() => setPlaying(false));
  }, []);

  const togglePlaySurah = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) { audio.pause(); return; }
    if (playMode === "ayah" || audio.ended) { playFrom(0, "surah", null); return; }
    stopAtRef.current = null;
    void audio.play().catch(() => setPlaying(false));
  }, [playing, playMode, playFrom]);

  const playAyah = useCallback((ayah: Ayah) => {
    const own = segments.filter(seg => seg[0] === ayah.n);
    if (!own.length) { togglePlaySurah(); return; }
    playFrom(own[0][2], "ayah", own[own.length - 1][3]);
  }, [segments, playFrom, togglePlaySurah]);

  const copyAyah = useCallback(async (ayah: Ayah) => {
    const ref = `${surahId}:${ayah.n}`;
    const parts = [ayah.ar, settings.showEn && ayah.en ? ayah.en : "", settings.showUr && ayah.ur ? ayah.ur : "", `— Quran ${ref}`].filter(Boolean);
    try {
      await navigator.clipboard.writeText(parts.join("\n"));
      setCopiedRef(ref);
      window.setTimeout(() => setCopiedRef(current => (current === ref ? null : current)), 2000);
    } catch { /* clipboard unavailable */ }
  }, [surahId, settings.showEn, settings.showUr]);

  const copySurah = useCallback(async () => {
    if (!data) return;
    const text = data.ayahs.map(a => `${a.ar} ۝${toArabicIndic(a.n)}`).join(" ");
    try {
      await navigator.clipboard.writeText(`${text}\n— Quran ${surahId} (${data.meta.nameEn})`);
      setCopiedPage(true);
      window.setTimeout(() => setCopiedPage(false), 2000);
    } catch { /* clipboard unavailable */ }
  }, [data, surahId]);

  if (surah.status === "loading") {
    return <section className="quran-section page-frame" dir={dirOf(language)}><LoadingNote language={language} /></section>;
  }
  if (surah.status === "error" || !data) {
    return <section className="quran-section page-frame" dir={dirOf(language)}><ErrorPanel language={language} message={surah.error ?? ""} onRetry={surah.retry} /></section>;
  }

  const meta = data.meta;
  const info = language === "en" ? meta.infoEn : language === "ur" ? meta.infoUr : meta.infoAr;
  const showBismillah = surahId !== 1 && surahId !== 9;
  const flowMode = !settings.showEn && !settings.showUr;

  return (
    <section className="quran-section quran-reader page-frame" dir={dirOf(language)}>
      <div className="quran-reader-head">
        <Link href="/quran" className="quran-back">
          {dirOf(language) === "rtl" ? <ChevronRight size={16} aria-hidden="true" /> : <ChevronLeft size={16} aria-hidden="true" />}
          {t(language, "All surahs", "تمام سورتیں", "كل السور")}
        </Link>
        <h1>
          <span dir="rtl" lang="ar">{meta.nameAr}</span>
          <span className="quran-reader-name-en">{surahName(meta, language)}</span>
        </h1>
        <p className="quran-reader-meta">
          {meta.ayahs} {t(language, "ayahs", "آیات", "آية")} · {meta.revelation === "makkah" ? t(language, "Makki", "مکی", "مكية") : t(language, "Madani", "مدنی", "مدنية")}
          {info && (
            <button type="button" className="quran-info-toggle" onClick={() => setShowInfo(v => !v)} aria-expanded={showInfo}>
              {t(language, "About this surah", "اس سورت کے بارے میں", "عن هذه السورة")}
            </button>
          )}
        </p>
        {showInfo && info && <p className="quran-surah-info">{info}</p>}
      </div>

      <div className="quran-controls" role="group" aria-label={t(language, "Reader settings", "قاری کی ترتیبات", "إعدادات القارئ")}>
        <label className="quran-control">
          <input type="checkbox" checked={settings.showEn} onChange={e => updateSettings({ showEn: e.target.checked })} />
          {t(language, "English", "انگریزی", "الإنجليزية")}
        </label>
        <label className="quran-control">
          <input type="checkbox" checked={settings.showUr} onChange={e => updateSettings({ showUr: e.target.checked })} />
          {t(language, "Urdu", "اردو", "الأردية")}
        </label>
        <label className="quran-control">
          <input type="checkbox" checked={settings.wbw} onChange={e => updateSettings({ wbw: e.target.checked })} />
          {t(language, "Word by word", "لفظ بہ لفظ", "كلمة بكلمة")}
        </label>
        <span className="quran-font-controls">
          <button type="button" onClick={() => updateSettings({ fontScale: Math.max(0.8, Math.round((settings.fontScale - 0.1) * 10) / 10) })} aria-label={t(language, "Smaller Arabic text", "عربی متن چھوٹا کریں", "تصغير النص العربي")}>A−</button>
          <button type="button" onClick={() => updateSettings({ fontScale: Math.min(1.6, Math.round((settings.fontScale + 0.1) * 10) / 10) })} aria-label={t(language, "Larger Arabic text", "عربی متن بڑا کریں", "تكبير النص العربي")}>A+</button>
        </span>
        {data.audioUrl && (
          <button type="button" className="quran-play-surah" onClick={togglePlaySurah}>
            {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            {t(language, "Listen", "سنیں", "استمع")}
          </button>
        )}
      </div>

      {data.audioUrl && (
        <div className="quran-player">
          <button type="button" className="quran-player-toggle" onClick={togglePlaySurah} aria-label={playing ? t(language, "Pause", "روکیں", "إيقاف") : t(language, "Play", "چلائیں", "تشغيل")}>
            {playing ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
          </button>
          <input
            type="range"
            min={0}
            max={Math.max(durationMs, 1)}
            value={Math.min(currentMs, durationMs || currentMs)}
            onChange={e => { const audio = audioRef.current; if (audio) audio.currentTime = Number(e.target.value) / 1000; }}
            aria-label={t(language, "Seek", "تلاش کریں", "بحث")}
          />
          <span className="quran-player-time">{formatTime(currentMs)} / {formatTime(durationMs)}</span>
          {currentSegment && <span className="quran-player-ayah">{surahId}:{currentSegment[0]}</span>}
        </div>
      )}

      {showBismillah && <p className="quran-bismillah" dir="rtl" lang="ar">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>}

      {flowMode ? (
        <div className="quran-ayahs is-flow" style={{ "--quran-ar-scale": settings.fontScale } as React.CSSProperties}>
          <div className="quran-flow-toolbar">
            <button type="button" onClick={() => void copySurah()}>
              <Copy size={16} aria-hidden="true" /> {t(language, "Copy", "نقل کریں", "نسخ")}
            </button>
            <button type="button" onClick={() => setShowPageTafsir(v => !v)} aria-expanded={showPageTafsir}>
              {t(language, "Tafsir", "تفسیر", "التفسير")}
            </button>
            {copiedPage && <span className="quran-copied" role="status">{t(language, "Copied", "نقل ہو گیا", "تم النسخ")}</span>}
          </div>
          <p className="quran-flow-text" dir="rtl" lang="ar">
            {data.ayahs.map(ayah => {
              const isActive = currentSegment?.[0] === ayah.n && playing;
              return (
                <span key={ayah.n} id={`ayah-${ayah.n}`} data-ayah={ayah.n} className={`quran-ayah quran-flow-ayah${isActive ? " is-active" : ""}`}>
                  {ayahWords(ayah).length ? ayahWords(ayah).map((word, i) => (
                    <span key={i} className={`quran-inline-word${isActive && currentSegment?.[1] === i ? " is-active" : ""}`}>{word.ar} </span>
                  )) : <>{ayah.ar} </>}
                  <span className="quran-ayah-marker">۝{toArabicIndic(ayah.n)}</span>{" "}
                </span>
              );
            })}
          </p>
          {showPageTafsir && (
            <div className="quran-page-tafsir">
              {data.ayahs.map(ayah => {
                const tafsir = language === "ur" ? (ayah.tafsirUr ?? ayah.tafsirEn) : (ayah.tafsirEn ?? ayah.tafsirUr);
                if (!tafsir) return null;
                return (
                  <div key={ayah.n} className="quran-page-tafsir-item">
                    <span className="quran-ayah-ref">{surahId}:{ayah.n}</span>
                    <p dir={language === "ur" ? "rtl" : "ltr"}>{tafsir}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
      <div className="quran-ayahs" style={{ "--quran-ar-scale": settings.fontScale } as React.CSSProperties}>
        {data.ayahs.map(ayah => {
          const ref = `${surahId}:${ayah.n}`;
          const isActive = currentSegment?.[0] === ayah.n && playing;
          const isBookmarked = bookmarks.includes(ref);
          const tafsir = language === "ur" ? (ayah.tafsirUr ?? ayah.tafsirEn) : (ayah.tafsirEn ?? ayah.tafsirUr);
          return (
            <article key={ayah.n} id={`ayah-${ayah.n}`} data-ayah={ayah.n} className={`quran-ayah${isActive ? " is-active" : ""}`}>
              <div className="quran-ayah-head">
                <span className="quran-ayah-ref">{ref}</span>
                <span className="quran-ayah-actions">
                  {data.audioUrl && (
                    <button type="button" onClick={() => playAyah(ayah)} aria-label={`${t(language, "Play ayah", "آیت چلائیں", "تشغيل الآية")} ${ref}`}>
                      <Play size={16} aria-hidden="true" />
                    </button>
                  )}
                  <button type="button" onClick={() => toggleBookmark(ref)} aria-pressed={isBookmarked} aria-label={`${t(language, "Bookmark ayah", "آیت پر نشان لگائیں", "وضع علامة على الآية")} ${ref}`}>
                    {isBookmarked ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
                  </button>
                  <button type="button" onClick={() => void copyAyah(ayah)} aria-label={`${t(language, "Copy ayah", "آیت نقل کریں", "نسخ الآية")} ${ref}`}>
                    <Copy size={16} aria-hidden="true" />
                  </button>
                  {tafsir && (
                    <button type="button" onClick={() => setOpenTafsir(current => (current === ayah.n ? null : ayah.n))} aria-expanded={openTafsir === ayah.n}>
                      {t(language, "Tafsir", "تفسیر", "التفسير")}
                    </button>
                  )}
                </span>
              </div>

              {settings.wbw && ayah.words?.length ? (
                <div className="quran-words" dir="rtl">
                  {ayah.words.map((word, index) => {
                    const wordActive = isActive && currentSegment?.[1] === index;
                    return (
                      <span key={index} className={`quran-word${wordActive ? " is-active" : ""}`}>
                        <span className="quran-word-ar" lang="ar">{word.ar}</span>
                        {settings.showEn && word.en && <span className="quran-word-gloss" dir="ltr">{word.en}</span>}
                        {settings.showUr && word.ur && <span className="quran-word-gloss" dir="rtl">{word.ur}</span>}
                        {word.root && <span className="quran-word-root" dir="rtl" lang="ar">{word.root}</span>}
                        {(word.lemma || word.stem) && <span className="quran-word-lemma" dir="rtl" lang="ar">{[word.lemma, word.stem].filter(Boolean).join(" · ")}</span>}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="quran-arabic" dir="rtl" lang="ar">
                  {ayahWords(ayah).length ? ayahWords(ayah).map((word, i) => (
                    <span key={i} className={`quran-inline-word${isActive && currentSegment?.[1] === i ? " is-active" : ""}`}>{word.ar} </span>
                  )) : <>{ayah.ar} </>}
                  <span className="quran-ayah-marker">۝{toArabicIndic(ayah.n)}</span>
                </p>
              )}
              {settings.wbw && ayah.translit && <p className="quran-translit" dir="ltr">{ayah.translit}</p>}

              {settings.showEn && ayah.en && (
                <div className="quran-translation" dir="ltr" lang="en">
                  <p>{ayah.en}</p>
                  {ayah.enFootnotes?.map((note, i) => <p key={i} className="quran-footnote">[{i + 1}] {note}</p>)}
                </div>
              )}
              {settings.showUr && ayah.ur && (
                <div className="quran-translation quran-translation-ur" dir="rtl" lang="ur">
                  <p>{ayah.ur}</p>
                  {ayah.urFootnotes?.map((note, i) => <p key={i} className="quran-footnote">[{i + 1}] {note}</p>)}
                </div>
              )}

              {openTafsir === ayah.n && tafsir && (
                <div className="quran-tafsir">
                  <h3>{t(language, "Tafsir", "تفسیر", "التفسير")}</h3>
                  <p>{tafsir}</p>
                </div>
              )}

              {copiedRef === ref && <p className="quran-copied" role="status">{t(language, "Copied", "نقل ہو گیا", "تم النسخ")}</p>}
            </article>
          );
        })}
      </div>
      )}

      <nav className="quran-prev-next" aria-label={t(language, "Surah navigation", "سورت نیویگیشن", "تنقل السور")}>
        {surahId > 1 ? (
          <Link href={`/quran/${surahId - 1}`} className="quran-prev-next-link">
            {dirOf(language) === "rtl" ? <ChevronRight size={16} aria-hidden="true" /> : <ChevronLeft size={16} aria-hidden="true" />}
            {t(language, "Previous surah", "پچھلی سورت", "السورة السابقة")}
          </Link>
        ) : <span />}
        {surahId < 114 ? (
          <Link href={`/quran/${surahId + 1}`} className="quran-prev-next-link">
            {t(language, "Next surah", "اگلی سورت", "السورة التالية")}
            {dirOf(language) === "rtl" ? <ChevronLeft size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
          </Link>
        ) : <span />}
      </nav>

      {data.audioUrl && (
        <audio
          ref={audioRef}
          src={data.audioUrl}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onLoadedMetadata={e => setDurationMs(Math.round(e.currentTarget.duration * 1000))}
          onTimeUpdate={e => {
            const ms = Math.round(e.currentTarget.currentTime * 1000);
            setCurrentMs(ms);
            if (stopAtRef.current !== null && ms >= stopAtRef.current) {
              e.currentTarget.pause();
              stopAtRef.current = null;
            }
          }}
        />
      )}
    </section>
  );
}

export default function QuranPage({ language, path }: { language: Language; path: string }) {
  const match = path.match(/^\/quran\/(\d+)$/);
  const surahId = match ? Number(match[1]) : null;

  useEffect(() => {
    document.title = surahId
      ? `${t(language, "Surah", "سورت", "سورة")} ${surahId} · ${t(language, "The Holy Quran", "قرآن پاک", "القرآن الكريم")} · AL-JAMEATUL QADRIYA`
      : `${t(language, "The Holy Quran", "قرآن پاک", "القرآن الكريم")} · AL-JAMEATUL QADRIYA`;
  }, [surahId, language]);

  if (surahId && surahId >= 1 && surahId <= 114) {
    return <QuranReader key={surahId} surahId={surahId} language={language} />;
  }
  return <QuranIndex language={language} />;
}
