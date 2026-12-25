# Al-Qadriya — Master Build Prompt

> Paste the whole prompt below to an AI builder to rebuild this website in one
> complete build. It describes the site as it stands at v2 (live at
> aljameatulqadriya.com, last updated 2026-11-24). Keep this file with the
> project and update it whenever a feature is added, changed, or removed.

---

Build the complete website for **AL-JAMEATUL QADRIYA**, an Islamic educational
institution in Jaltolia, Siwan, Bihar, India, in one complete build. Every
feature below is in scope; build all of it, with real content only — never
invent statistics, prices, reviews, testimonials, features, or legal text. If a
piece of data is not given here, leave it as an admin-editable empty field or an
honest "not configured yet" notice, never placeholder fiction.

## 1. Identity and content (use exactly this)

- Institution: AL-JAMEATUL QADRIYA. Tagline: "Knowledge is Light."
- Location: Jaltolia, Siwan, Bihar, India. Schooling: Islamic education
  alongside primary schooling through Class 8.
- History (About page): founded 31 December 1990; associated with Hazrat Hafiz
  Abdul Shakoor and Hazrat Hafiz Muhammad Jasar Hussain; linked institution
  Jamia Qadriya Rizvia Naeemia.
- Teachers (seeded): Khalilullah Qadri — Principal; Nawazish Raza Naimi —
  Teacher. Photos are added later by the admin; seed without photos.
- Donation (bank transfer, interim — there is NO payment gateway): account name
  `AL JAMEATUL QUADRIA`, account number `445210210000068`, IFSC `BKID0004452`,
  UPI `boim-445268110068@boi`, plus a UPI QR image asset. Donation pages must
  state honestly that online payment is unavailable until a verified provider
  is configured; never imply a payment was processed.
- Live domain: aljameatulqadriya.com.

## 2. Tech stack

- React 19 + Vite 7 + TypeScript, Tailwind CSS v4, wouter routing,
  framer-motion, lucide-react icons, Radix/shadcn UI primitives, React Query.
- Backend: Express + tRPC 11, Drizzle ORM, **PostgreSQL only** (no other
  database), `postgres` driver, zod validation, nodemailer for SMTP.
- Build: `vite build && esbuild server/_core/index.ts --platform=node
  --packages=external --bundle --format=esm --outdir=dist`. Start:
  `NODE_ENV=production node dist/index.js`. Scripts: `check` (tsc --noEmit),
  `test` (vitest), `db:generate` / `db:push` / `db:migrate` (drizzle-kit).
- File layout (v3, frontend rebuilt from scratch 2026-12-01):
  `client/src/design.css` (the ONE design system — no override layer),
  `client/src/lib/site.ts` (types, language helpers, fallback content),
  `client/src/components/Shell.tsx` (header, footer, announcements,
  bottom nav, mastheads), `client/src/components/PrayerCard.tsx`,
  `client/src/pages/PublicSite.tsx` (data fetch + page switch),
  one file per page (`Home`, `About`, `Education`, `Teachers`,
  `Events`, `Gallery`, `Live`, `Donate`, `Contact`, `Quran`,
  `Admin`, `NotFound`), `server/_core/index.ts` (server entry),
  `server/cms.ts`, `server/db.ts`, `server/routers.ts`,
  `server/islamicEvents.ts`, `server/localTime.ts`, `server/seo.ts`,
  `server/storage.ts`. Photos: WebP in `client/public/assets/gallery/`
  (29 campus photos). Fonts self-hosted as woff2 theme assets.
- Deploy target: Pterodactyl panel, **npm-only**: install
  `npm install && npm run build`, start `npm start`, package-lock only. Never
  pnpm, never a global install step. Never delete the panel's real `.env`;
  the deploy zip carries no `.env` and excludes node_modules, dist, and .git.
  Back up uploads before a reinstall.

## 3. Pages and routes

Navigation order (exact): Home, About, Gallery, Contact, Donate Us, Education,
Quran, Teachers, Events, Live. Routes: `/`, `/about`, `/education`, `/quran`,
`/quran/:surah`, `/teachers`, `/events`, `/gallery`, `/live`, `/donate`,
`/donation/success`, `/donation/cancelled`, `/contact`, `/admin/login`,
`/admin/:rest*`, `/404`.
Every route gets SEO title/description (home: "AL-JAMEATUL QADRIYA | Islamic
Education in Jaltolia"). Route code splitting: lazy-load the Admin, NotFound,
and PublicSite chunks with a Suspense loading fallback.

## 4. Design system (v3 — rebuilt from scratch, 2026-12-01)

Direction: reverent, warm, exact. World: manuscript and courtyard —
warm parchment neutrals, deep green ink, madrasa green accent,
brass/gold reserved for the arch signature and Quran markers.
Craft rules (unslop + lightsout + better-*): 4px spacing grid, one
warm neutral ramp, three text roles, one accent, sentence case,
weights 400–600, nested radii (10 controls / 16 cards / 20 panels),
quiet chrome, one bright moment per screen (the arch-framed hero
photo; the Quran reader's Arabic typography).

- Tokens: paper `#faf7f1`, surface `#ffffff`, line `#e7dfcf`,
  ink `#16211b`, muted `#5c6b62`, green `#15803d`, green-deep
  `#14532d`, green-ink `#0d2b1e` (mastheads/footer), teal `#0d9488`,
  gold `#b98a2f`, gold-bright `#d4a359`. Page width
  `min(1280px, 100% - 48px)` desktop, `100% - 40px` under 1100px,
  `100% - 32px` on phones: 24px desktop gutters, 16px phone gutters,
  on every page and section, both sizes. One stylesheet
  (`client/src/design.css`) — never an override layer with
  `!important` wars.
- Fonts: DM Serif Display + DM Sans (Latin), Amiri (Arabic display),
  Scheherazade New (Quran text), Noto Nastaliq Urdu (Urdu). Editorial
  serif headlines, clean sans body.
- Signature: the Islamic arch — hero photo frame, faculty portrait
  frames, masthead ornament, footer wordmark. White cards, Lucide
  icons only (two sizes: 16 inline, 20 for nav/controls). The
  emerald-to-teal gradient stays on the primary button only (owner's
  call). **Forced light theme** (no dark mode).
- Chrome: deep green page mastheads with an arch ornament; header
  with a top bar (local prayer info, Hijri date, social links);
  desktop nav with `aria-current="page"`; mobile: height-animated
  dropdown nav (Escape closes, focus returns to the menu button)
  plus a fixed 5-item bottom nav (Home/Learn/Support/Gallery/
  Contact) with 64px bottom clearance so the footer is never hidden
  behind it (clearance applies wherever the nav shows, up to 900px).
  Footer: deep green, link columns, language switcher, legal line
  (footer legal text colour must pass contrast), big wordmark.
  Fixed left social rail with WhatsApp and YouTube links where
  configured (hidden on phones); there is no Contact tab on the rail.
- Sticky footer: the page is a flex column, `min-height: 100vh`/`100dvh`,
  main content grows, so short pages end at the footer with no blank tail.
- Motion (lightsout): ease-out entrances `cubic-bezier(0.22, 1, 0.36, 1)`,
  160–300ms, transform/opacity only, press scale 0.97, touch targets
  at least 44px; global reduced-motion kill under
  `prefers-reduced-motion`.

## 5. Languages (trilingual)

English, Urdu, and Arabic throughout, with a language switcher in the header
and footer. All UI text and all CMS content fields exist in all three
languages; Urdu and Arabic render right-to-left with correct fonts, and
directional controls (carousel arrows, prev/next) mirror in RTL. Every string
must be fully translated in all three languages — never leave Arabic or Urdu
showing English text.

## 6. Home page (sections in order)

1. Hero: rotating campus images with an arch frame (auto-rotate every
   6 seconds with a soft fade, finger swipe to change, pause/play
   button, dots; no arrows — owner's call, 2026-12-02), Arabic kicker,
   large headline, statement, and action buttons.
2. Prayer times card: live times from the Aladhan API for the visitor's
   location (IP-based, with a documented fallback), next-prayer highlight,
   Hijri date; on tablets the 5-prayer strip scrolls sideways, on phones it
   becomes two columns.
3. Intro: lead paragraph plus four columns (Where / For learning / With care /
   In dialogue).
4. Programme switcher: Islamic education and primary schooling paths.
5. Campus slideshow: 4 slides, side-spaced like the rest of the site, only the
   active slide loads eagerly, with a slide counter and dots.
6. Facilities: image plus text (free education, accommodation, meals,
   qualified teachers, safe environment, CCTV, clean drinking water, computer
   classes, playground, extracurricular activities).
7. Principal section (photo + copy). 8. History highlight ("Foundation" /
   "A history rooted in Jaltolia", link to the full history).
9. Gallery preview ("Views from the campus", 6 photos, "Visit the gallery"
   button). 10. Donation callout.
- Announcements (CMS-driven): banner and/or popup; popup dismissals persist
  per session, Escape closes it, Tab is trapped inside, focus is restored on
  close; a "New" badge shows only for announcements created in the last
  14 days.
- Public pages deter copying: context menu, copy, and image drag are blocked
  on public content (except in form fields and selectable text).

## 7. Gallery page (grid + carousel)

- Category filter tabs from CMS categories (fallback categories: Campus,
  Learning) plus "All".
- A **Grid / Carousel** switch next to the filters. Grid is a masonry layout
  (3 columns desktop, 2 on phones), tiles show a title bar and open the
  fullscreen view.
- Carousel (CMS-driven, so future uploads appear automatically; same category
  filter applies): a **centre-peak cover-flow** — the centre photo is the
  largest, shrinking step by step toward the sides (three steps each side on
  desktop, two on phones; centre card on top so it is never covered), tall
  portrait cards (5:7), a perspective tilt that reads as a curved wall, and a
  tall strip (aspect 1.7:1, capped at 640px desktop, 300px on phones) that
  fills the page so there is no blank band below it. Below the strip: prev/next
  arrow buttons (44px), a counter ("3 / 29") with the current photo's title,
  and a hint line.
- Navigation: arrow buttons, mouse wheel over the strip (throttled; the page
  must not scroll while the pointer is over the carousel; pinch-zoom gestures
  left alone), arrow keys when the carousel is focused, and swipe on phones.
  Navigation wraps around.
- Clicking any carousel photo (or grid tile) opens a **fullscreen dialog**
  centred on screen (the Tailwind base reset kills the browser's automatic
  dialog centring, so the dialog must explicitly set its margins to auto):
  the photo, title, caption, a counter, and left/right buttons; arrow keys
  and swipe also move between photos, staying within the current category.

## 7.1 Quran page (`/quran`, `/quran/:surah`)

A full Quran reader built from QUL (Quranic Universal Library, qul.tarteel.ai)
datasets, downloaded with a free QUL account and converted to static JSON
under `client/public/quran/` by `scripts/build-quran-data.mjs` (raw downloads
kept outside the project in `quran-data/`). Data: Uthmani text (Hafs), Saheeh
International (English) and Muhammad Junagarhi (Urdu) translations with
footnotes, word-by-word English/Urdu, per-word root/lemma/stem grammar,
transliteration, Tafsir Ibn Kathir (English + Urdu), ayah themes, similar
ayahs + mutashabihat, surah information (EN/UR), and Mishari Al-Afasy
recitation segments (per-surah MP3s streamed from download.quranicaudio.com;
segments verified against file durations). Reader has two layouts:
with no translation selected, ayahs flow inline one after another in
one continuous mushaf-style page (justified Arabic, gold ۝ marker with
the Arabic-Indic numeral after each ayah — no Western digits; the
word-by-word data's trailing number token is not rendered as a word —
the word being recited highlights as the audio passes it),
with one Copy button (copies the whole surah) and one Tafsir button
(shows every ayah's tafsir in order) for the page; ticking English or
Urdu switches to separate ayah-by-ayah cards with per-ayah
play/bookmark/copy/tafsir. EN/UR translation toggles are both off by
default; reader settings persist under `alqadriya-quran-settings-v2`.
Also: word-by-word mode, audio player with ayah/word highlighting,
bookmarks + last-read in localStorage, font-size control. Ayah themes
and similar ayahs exist in the data but are not displayed (owner's
calls, 2026-12-02). Index has a surah
grid, continue-reading, bookmarks, and full-text ayah search (lazy search
index). "Quran" sits in the main nav after Education. The page is its own
lazy chunk; every data fetch has a bounded timeout with a real error panel
and retry. Credits line on the index names QUL/Tarteel, the translators and
the reciter.

## 8. Other public pages

- About: masthead, long-form history grid (institution/location/pillars
  aside, lead paragraph, foundation timeline, founders and contributors,
  courtyard image), and an editorial quote band (emerald-to-teal gradient).
- Education: the two programme paths (Islamic education, primary education)
  plus campus facilities.
- Teachers: faculty cards from the CMS (photo, name, role, bio) with the
  arch-framed portraits.
- Events: upcoming Islamic calendar events (Aladhan, batched server-side)
  and school events from the CMS, grouped with source badges. Islamic
  dates follow the visitor's location: Gulf timezones (Riyadh, Dubai,
  Kuwait, Qatar, Bahrain, Muscat) see them one day earlier than India,
  detected from the device timezone; school events never shift
  (owner's call, 2026-12-02).
- Live: YouTube live embed (youtube-nocookie, modest branding) when a stream
  is configured and live; otherwise an honest offline empty state.
- Donate: bank-transfer card with tap-to-copy rows (account name, number,
  IFSC, UPI) and the UPI QR; `/donation/success` and `/donation/cancelled`
  pages that honestly state no payment was processed and online donation is
  unavailable until a verified provider is configured.
- Contact: contact details plus a form with per-field errors
  (aria-invalid/describedby) and an accessible error summary.
- Maintenance mode: when enabled in admin, public visitors see a maintenance
  page with the admin's message; the admin area stays reachable.

## 9. Admin / CMS (`/admin`)

- Sign-in reads `.env` (never `.env.example`); Pterodactyl Variables override
  `.env`; a `#` in a `.env` password must be double-quoted; restart after
  changing either source. Sign-in must work behind the Pterodactyl proxy
  (same-origin fetch checks) and the session cookie must be Secure only over
  HTTPS. Log "Admin account configured: yes/NO" at boot.
- Sections: Content (trilingual content blocks), Gallery (images with
  categories and a Rename action), Faculty, Events, Announcements, Donation
  settings, Footer settings, Users, SMTP profile, Settings, Maintenance.
- Production rule (2026-12-20): the site is public/production. Admin-related
  notifications NEVER appear on public pages — they go to the admin Alerts
  tab (`/admin/alerts`, sidebar bell + count badge), which computes live
  alerts: maintenance ON, blocked integrations (e.g. Stripe note), ImageKit
  not configured, gallery images not on CDN, SMTP not configured, duplicate
  teacher records, incomplete contact details. Public pages must also never
  500 or stall on a slow database: serve the SEO shell fallback if live
  data errors or takes over 3s, and warm the public-data cache at boot.
- SMTP is configured in admin with no separate encryption key (encryption at
  rest falls back to the admin session secret). Footer social URLs, WhatsApp
  number, and privacy/terms text are admin-editable and must never be
  invented — empty until the owner fills them in.
- Admin queries that fail must show a real error panel with a retry, never an
  endless loading screen. Admin area has its own sidebar layout, full-width
  content on small screens.

## 10. Backend behaviour

- tRPC routers for public site data and admin operations; Drizzle schema with
  migrations (`drizzle-kit generate` / `migrate`); the app must create its
  own tables on first run and never share a database with another project.
- CMS responses cached for 60 seconds; database calls time out after 5s;
  no duplicate retries; Islamic-calendar requests batched.
- Image uploads: local files first, then ImageKit CDN (`server/imagekit.ts`).
  Admin uploads (POST /api/admin/uploads) are saved to `uploads/` as the
  backup copy, then uploaded to ImageKit folder `/Al jameatul quadriya`
  (env: `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_PUBLIC_KEY`,
  `IMAGEKIT_URL_ENDPOINT`, `IMAGEKIT_FOLDER`); the stored/displayed URL is
  the CDN link, falling back to the local URL when ImageKit is not
  configured or the CDN upload fails. File names come from metadata
  (photo title / person's name slug + random suffix). The browser resizes
  large photos before upload (the proxy in front of the site rejects
  bodies over ~1 MB). Admin → Gallery has a "Sync images to CDN" button
  (POST /api/admin/sync-cdn) that migrates all local images to ImageKit,
  rewrites gallery DB URLs and image paths inside content-block data
  (home.facilities, about.contributors, seo.settings ogImage), and writes
  `cdn-map.json` at the project root; local originals are kept. ImageKit
  folder names via the API cannot contain spaces, so uploads land in
  `/Al-jameatul-quadriya` (hyphenated retry); the spaced folder still
  serves the principal portrait. Hardcoded image paths in client/src
  (hero, slideshow, fallbacks, donation QR) point at the CDN URLs from
  cdn-map.json. Prayer times and
  Islamic events come from the Aladhan API (server-side, `islamicEvents.ts`,
  with tests). SEO metadata per route (`seo.ts`): canonical domain is
  https://aljameatulqadriya.com (boot-time correction replaces the old
  your-real-domain.example placeholder in seo.settings); www 301-redirects
  to the apex; X-Powered-By disabled; apple-touch-icon.png generated from
  the mark; every public page serves a crawler-visible fallback (h1, real
  text, nav links) inside #root plus noscript — React replaces it on load;
  /quran and /quran/{1-114} are indexable with per-surah titles and are in
  sitemap.xml (126 URLs).
- React Query client: 60s stale time, no retries, 15s fail-fast fetch abort
  with a plain error message.
- Admin/security hardening (2026-12-15): admin sign-in rate-limited to 10
  failed attempts per 15 minutes per email (success clears the count);
  baseline security headers on every response (X-Content-Type-Options
  nosniff, X-Frame-Options SAMEORIGIN, Referrer-Policy
  strict-origin-when-cross-origin, Permissions-Policy camera/microphone/
  geolocation off, HSTS on HTTPS; deliberately no CSP yet — needs its own
  tested pass); `/uploads` static serving denies dotfiles and sends nosniff.

## 11. Accessibility and quality bar

- Skip link, landmarks, `aria-current="page"` on all three navs (desktop,
  mobile dropdown, bottom nav), focus-visible rings, Escape/focus handling on
  every overlay, per-field form errors, alt text on all images, 44px primary
  touch targets, reduced-motion support. Button gradient text contrast is the
  owner's call (currently 3.74:1 at the teal end — keep the reference look
  unless the owner asks to darken it).
- Verify with `npm run check`, `npm test` (13 tests), and `npm run build`
  before calling anything done, and confirm fixes in the built CSS/JS, not
  just the source. Keep `CHANGELOG.md` updated (newest entry at the top,
  Cause → Fix for bug fixes). Never claim something is live until the owner,
  a diagnostic, or a screenshot confirms it.
- If any part of a spec is confusing, ask the owner one concrete question
  instead of assuming, then build.

## 12. Explicitly NOT in scope

No payment gateway (see §1/§8), no courses, shop, reviews, subscribe,
syllabus builder, or AI chat — there is no data or provider for them. Do not
build them with invented content. No dark mode, no drawer/dock/typing-line
chrome, no copied wording, photos, code, or assets from any reference site:
layout and interaction patterns may be studied, content is always this
institution's own.
