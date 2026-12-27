# Changelog

## 2026-12-27 — Placeholder canonical fallback fixed
- Cause: on slow/cold hits the SEO fallback read the origin from DB settings → PUBLIC_SITE_URL env → real domain; the live env still held the template placeholder (your-real-domain.example) and publicOrigin() accepted any https URL, so cold hits served a placeholder canonical/og:url. Warm hits were always correct. Plausible reason the homepage lagged in indexing while /events got in.
- Fix: publicOrigin() rejects .example / your-real-domain hosts, so the real domain always wins. Two regression tests added (15 total). Verified live: first-hit and warm canonical both https://aljameatulqadriya.com/, robots/sitemap correct. Design untouched.
- Repo published 2026-12-26: github.com/anas-ike/al-jameatul-qadriya (public, full source + README, no .env).

## 2026-12-26 — Safe dependency updates + CSP + security.txt
- npm update within declared semver ranges: 189 packages changed, lockfile-only (package.json untouched); tsc clean, 13 tests pass. Majors deliberately skipped (Express 5, Vite 8, TS 7…); drizzle stays 0.44.x (0.45 outside range). Panel reinstall is disabled (skip-install-script) — deploy path is restart: startup runs INSTALL_CMD (npm install + migrate + build). Verified live home/donate/quran 200.
- Pentestnet report (scanned 2026-12-25 22:34 UTC, during the update restart — most "missing header" findings were scan artifacts; X-Frame-Options/HSTS/nosniff/Referrer/Permissions were already live, robots.txt 200). Real gaps fixed: Content-Security-Policy added (tuned to Google Fonts, ImageKit, Quran audio CDN, YouTube-nocookie; production only) and /.well-known/security.txt added. CDP-verified zero CSP violations on home/donate/quran/gallery/admin-login, images loading. Remaining: nginx Server version header (host-level).

## 2026-12-20 — Production-ready pass: admin Alerts tab, public notices removed
- Owner's rule: the site is production/public; admin-related notifications go to an Alerts tab in the admin dashboard, never on public pages.
- New Admin → Alerts (/admin/alerts, bell icon + count badge in sidebar): cms.admin.alerts computes live alerts — maintenance ON, blocked integrations (Stripe note moved here), ImageKit not configured, gallery images not on CDN, SMTP not configured, duplicate teacher records, incomplete contact details. Each links to the relevant admin section.
- Removed from public Donate page: "Online donation is not available yet" block (Stripe policy + no-payment-form lines, all 3 languages) and the "Until the online payment gateway is configured…" line; /donate SEO fallback reworded to bank/UPI copy. Bank/UPI/QR unchanged.
- Public empty-state copy de-admined: Teachers/Events no longer mention "the administrator"/CMS/calendar provider.
- Public-page hardening: documentFor falls back to the SEO shell on DB error or >3s data wait (no more 500/stall on cold DB; first hit after restart 18.6s → 4.5s); robots/sitemap serve fallbacks instead of erroring; canonicalOrigin defaults to https://aljameatulqadriya.com; boot warms the public-data cache.
- Verified live: health/home/donate/sitemap 200, alerts endpoint 403 unauthenticated, donate page clean with bank/UPI/QR intact (CDP 390px).

## 2026-12-03 — SEO round (from Seobility report; no design/UI/theme change)
- Canonical domain fixed: seo.settings held the placeholder your-real-domain.example; boot-time correction in ensureCmsSeed sets https://aljameatulqadriya.com (canonical, OG, robots.txt, sitemap all real now). Seed default updated too.
- www.aljameatulqadriya.com 301-redirects to the apex; X-Powered-By header disabled (nginx Server header remains — host-level).
- Apple touch icon added (180px PNG rendered from alqadriya-mark.svg).
- Crawler-visible fallback: renderSeoDocument now places real heading/text/nav inside #root (React replaces on load) in addition to noscript — fixes "no H1 / 0 words / few links" for non-JS crawlers. About/Education/Donate include their real block text.
- Quran pages indexable: /quran + /quran/{1-114} with per-surah titles/descriptions (names+ayah counts generated from quran/metadata.json); sitemap now lists 126 URLs.
- Verified live: canonical/OG real, www 301, no X-Powered-By, sitemap 126, /quran/1 200 index,follow with surah title; homepage + reader render unchanged (CDP, 390px, no overflow).

## 2026-12-02 — Principal name set to "Hazrat Maulana MOHMMAD KHALILULLAH"
- Owner's exact spelling. Applied everywhere the English name appears: Teachers record (boot-time rename in ensureCmsSeed, keyed on the old value), about.contributors body, seed defaults, and client fallbacks (homepage principal section + About). Urdu/Arabic script names unchanged.
- Homepage principal section now prefers the principal record that has a photo (a duplicate no-photo record exists in the DB; portrait verified live after the fix).

## 2026-12-02 — Hero/static images on CDN; sync rewrites content-block images
- 23 hardcoded image paths in client/src (hero, slideshow, fallbacks, About, Contact, donation QR) switched to ImageKit URLs from cdn-map.json; local files kept as backup.
- syncLocalImagesToCdn now also rewrites image paths inside content-block data JSON (home.facilities, about.contributors, seo.settings ogImage) — one Sync tap after deploy switches those three.
- Cause note: ImageKit's upload API rejects folder names with spaces ("invalid value for folder parameter"); uploads land in `/Al-jameatul-quadriya` via the hyphenated retry. The spaced folder still serves the principal portrait.
- Verified live: hero 4/4, slideshow 4/4, gallery 29/29, donation QR on CDN; one facilities photo (classroom-benches) still local pending the Sync tap (its path lives in DB content, not code).

## 2026-12-02 — ImageKit CDN, upload fix, gallery sync

- Admin image upload fixed. Cause: the proxy in front of the site
  rejects request bodies over ~1 MB with an HTML error page, and the
  admin page tried to read it as JSON ("Unexpected token '<'").
  Photos are now resized in the browser before upload, and failures
  show a plain message.
- ImageKit CDN integrated (account 4ee1ksfjq, folder
  `/Al jameatul quadriya`). Every admin upload is saved to the project
  files first, then uploaded to ImageKit and displayed from the CDN;
  if ImageKit is not configured the local URL is used. Files are named
  from their metadata (photo title / person's name). New env vars:
  `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_PUBLIC_KEY`,
  `IMAGEKIT_URL_ENDPOINT`, `IMAGEKIT_FOLDER`.
- New "Sync images to CDN" button in Admin → Gallery migrates all
  existing local images to ImageKit, rewrites gallery URLs, and writes
  `cdn-map.json` at the project root. Local originals stay as backup.
- The 8 gallery photos with redacted faces are still to be replaced:
  the un-redacted originals are not on the Drive archive (searched all
  146 images) or local disk; they need to be re-sent from the owner's
  phone, then the sync button re-run.
- Hero pause/play button (added in the mushaf round) removed again on
  the owner's request — the hero keeps auto-rotate, swipe and dots only.
- Home "Current principal" section fixed: it now shows the principal
  (photo, name and designation fetched from the Teachers principal
  profile) with the leadership line, instead of the foundation-ceremony
  text from the contributors block. The "campus image is shown until a
  verified principal portrait is supplied" line is removed; the
  foundation text stays on the About page under "Founders and
  contributors".

## 2026-12-02 — Quran ayah markers fixed (Arabic numerals, no duplication)

- The word-by-word data ends each ayah with its number as a final
  token; rendered as a word it duplicated the gold marker (black ١
  plus gold ۝1 with a Western digit). The number token is no longer
  rendered as a word, and the marker now shows the Arabic-Indic
  numeral in gold (۝١, ۝٢ …) with no English digits — in both the
  mushaf page and the separate-card layout, and in copied text.
- The mushaf page box got a little more side padding so the justified
  text no longer runs flush to the edges.

## 2026-12-02 — Quran mushaf page, location-aware event dates, hero swipe

- Quran reader (owner's calls): "Similar ayahs" removed from display
  (data kept). With no translation selected the reader is now one
  continuous mushaf-style page — ayahs flow inline one after another
  with the ۝ number after each, and each word highlights as the
  recitation passes it (word highlighting also works in the
  separate-card layout). One Copy button copies the whole surah and one
  Tafsir button shows every ayah's tafsir in order for the page.
  Ticking English or Urdu returns to separate ayah cards.
- Events: Islamic dates now follow the visitor's location — Gulf
  timezones (Riyadh, Dubai, Kuwait, Qatar, Bahrain, Muscat) see Eid and
  the other Islamic dates one day earlier than India, detected from the
  visitor's device timezone; school events are never shifted. Verified
  live: Eid al-Fitr shows 8 March 2027 to a Gulf visitor (base 9 March).
- Hero: the 4 campus photos now rotate every 6 seconds with a soft
  fade (was every 2 minutes), swiping left/right on the photo changes
  it, and a pause/play button sits on the photo. Dots kept, no arrows,
  no new images. Rotation pauses on hover/focus and for reduced-motion
  visitors.

## 2026-12-02 — Phone overflow fix + Quran reader tidy

- Fixed horizontal overflow on phones (page was 481px wide in a 390px
  viewport, so the top bar appeared to bleed white at the right edge
  when scrolled sideways): the header brand can now shrink
  (`flex: 0 1 auto; min-width: 0`, name ellipsises instead of pushing
  the menu button off-screen), and the programme panel + facilities
  grids use `minmax(0, 1fr)` tracks so photos and lists fit the screen
  instead of forcing the page wider. Cause: grid/flex items default to
  `min-width: auto` (min-content), so tracks grew to fit unshrinkable
  content. Verified with a headless phone-viewport measurement before
  and after.
- Quran reader (owner's calls): the "Themes:" line is no longer shown
  under ayahs; English and Urdu translations are unticked by default
  (reader settings key bumped to `alqadriya-quran-settings-v2` so the
  new default applies; bookmarks and last-read are kept); with no
  translation selected, all ayahs now read in one continuous box —
  ticking English or Urdu switches back to separate ayah cards.

## 2026-12-01 — v3: frontend rebuilt from scratch

The whole client was rewritten from scratch (owner's call: "rebuild the
whole website from scratch, remove everything, only add all the
features, use a unique build style, use the skills installed"). The
backend, API contract, database schema and all live CMS content are
unchanged, so nothing stored in the database or in uploads is lost.

- One design system (`client/src/design.css`) replaces the old
  `index.css` + `v1-theme.css` override layer (119 `!important` rules
  gone). Direction (unslop): reverent, warm, exact; manuscript-and-
  courtyard world — warm parchment neutrals, deep green ink, madrasa
  green accent, brass/gold reserved for the arch signature and Quran
  markers. Signature detail: the Islamic arch (hero frame, portrait
  frames, masthead ornament, footer wordmark).
- Craft rules applied: 4px spacing grid, one neutral ramp, three text
  roles, sentence case, weights 400–600, nested radii (10/16/20),
  quiet chrome; lightsout motion (ease-out, 160–300ms, transform/
  opacity only, 44px targets, reduced-motion honoured). The owner's
  emerald-to-teal gradient stays on the primary button only.
- Modular pages instead of one giant file: `components/Shell.tsx`
  (header, footer, announcements, bottom nav), `components/
  PrayerCard.tsx`, and one file per page under `client/src/pages/`.
  Every feature kept: trilingual EN/UR/AR with RTL, prayer card,
  announcements (banner + popup), gallery grid + centre-peak
  carousel + fullscreen dialog, Quran reader, donations with
  tap-to-copy bank details, contact form with per-field errors,
  maintenance mode, full admin CMS (16 sections).
- Entry chunk ~350 kB (was ~391 kB). Verified: `npm run check`,
  `npm test` 13/13, `npm run build`; built CSS checked for dialog
  centring, sticky footer and bottom-nav clearance.

## 2026-12-01 — Quran section added (QUL data)

- New `/quran` index and `/quran/:surah` reader,
  built from QUL (Quranic Universal Library)
  datasets downloaded with the owner's free QUL
  account: Uthmani text, Saheeh International
  (English) and Muhammad Junagarhi (Urdu)
  translations with footnotes, word-by-word
  English/Urdu with root/lemma/stem grammar,
  transliteration, Tafsir Ibn Kathir (English +
  Urdu), ayah themes, similar ayahs and
  mutashabihat, surah information, and Mishari
  Al-Afasy recitation with word-level timings.
- Reader: ayah-by-ayah list, EN/UR toggles,
  word-by-word mode, per-ayah tafsir, themes and
  similar-ayah links, audio player with ayah and
  word highlighting, bookmarks and last-read in
  localStorage, font-size control, copy ayah.
  Index: surah grid, continue reading, bookmarks,
  surah filter and full-text ayah search.
- "Quran" added to the main nav after Education
  (fallback nav + merged into CMS nav when
  absent). The Quran page is its own lazy chunk
  (~19 kB); data ships as static JSON under
  `/quran/` (metadata, 114 per-surah files,
  search index), generated by
  `scripts/build-quran-data.mjs` from the raw
  downloads in `~/workspace/quran-data/`.
- Audio files stream from
  download.quranicaudio.com (per-surah MP3s);
  the QUL word segments were verified against
  the actual file durations before wiring
  (surah 1: 46.4s file vs segments ending 46.3s;
  surah 2 ends 2:01:04, matching QUL's player).
- Verified: `npm run check` (pass), `npm test`
  (13 tests, pass), `npm run build` (pass).

## 2026-11-05 — Carousel flipped to centre-peak

- The valley arc made the focused photo the
  smallest, so the carousel is now centre-peak
  as asked: the centre photo is the largest,
  shrinking step by step toward the sides —
  three steps each side on desktop, two on
  phones. The centre card stays on top so it
  is never covered by its neighbours.
- Unchanged: the tall strip filling the page,
  the Grid / Carousel switch, category filters,
  click-to-fullscreen with prev/next and
  counter, mouse-wheel navigation, arrow keys
  and phone swipe.
- Verified: `npm run check` (pass), `npm test`
  (13 tests, pass), `npm run build` (pass).

## 2026-11-05 — Carousel enlarged to fill the blank; side Contact tab removed

- Cause of the blank: the sticky-footer change
  pushed the footer to the bottom of the screen,
  but the stretch landed inside the page as an
  empty band between the carousel and the
  footer. The carousel was too short to fill it.
- Fix: the carousel strip is now roughly twice
  as tall (wider aspect, capped at 640px) with
  much bigger valley cards, and the gallery
  section's bottom padding is tighter, so the
  page content fills the screen and the band
  is gone. Cards keep the valley arc; the
  centre card now sits on top so every card
  stays visible where the bigger cards overlap.
  Phones get a taller strip with bigger cards
  too (still five cards).
- The red Contact tab on the left edge (mail
  icon) is removed. The side rail keeps its
  WhatsApp and YouTube links where they are
  configured.
- Verified: `npm run check` (pass), `npm test`
  (13 tests, pass), `npm run build` (pass; the
  taller strip, cap and tighter padding
  confirmed in the built CSS; the Contact tab
  is gone from the built output).

## 2026-11-05 — Footer now sits at the bottom on short pages

- Cause: in carousel mode the Gallery page is
  short, so the page ended well before the
  bottom of the screen and left a large empty
  cream tail below the footer.
- Fix: the page now stretches to the full
  screen height with the footer pushed to the
  bottom (flex column, main content growing
  to fill the space). Short pages — carousel
  gallery, offline live page, status pages —
  end at the footer with no blank tail; long
  pages scroll exactly as before. On phones
  the 64px bottom-navigation clearance is
  unchanged and still sits behind the nav.
- Verified: `npm run check` (pass), `npm test`
  (13 tests, pass), `npm run build` (pass; the
  stretch rules confirmed in the built CSS).

## 2026-11-05 — Fullscreen gallery dialog centred

- Cause: the fullscreen photo dialog sat at the
  top-left of the screen instead of centred.
  The browser centres a fullscreen dialog with
  automatic margins, but the Tailwind base
  reset in this project sets margin 0 on every
  element, which overrode that centring — so
  the dialog stuck to the top-left corner.
- Fix: the gallery dialog now gets its
  automatic margins back, so it centres on
  screen both vertically and horizontally, on
  phones and desktop. This covers the
  fullscreen view opened from both the grid
  and the carousel, since they share the one
  dialog.
- Verified: `npm run check` (pass), `npm test`
  (13 tests, pass), `npm run build` (pass; the
  centred-margin rule confirmed in the built
  CSS).

## 2026-11-05 — Gallery carousel rebuilt as the reference arc

- The first carousel (large centre photo,
  neighbours receding) was the opposite shape
  from the supplied reference, so it was
  rebuilt: the strip now spans the full
  gallery width as a valley arc — tall portrait
  cards at both edges, shrinking step by step
  toward a small centre card, with a perspective
  tilt that reads as a curved wall, exactly the
  reference's silhouette, filled with the real
  campus photos.
- Cards glide along the arc when navigating
  (position and size animate together); newly
  arriving edge cards fade in. The strip stays
  inside the site's side spacing rather than
  breaking out to the screen edges.
- Unchanged: the Grid / Carousel switch, the
  category filters, click-to-fullscreen with
  left/right buttons and counter, mouse-wheel
  navigation over the strip, arrow keys and
  phone swipe. On phones the arc shows five
  cards instead of nine so every card stays
  tappable.
- Verified: `npm run check` (pass), `npm test`
  (13 tests, pass), `npm run build` (pass; the
  valley strip, portrait cards and fade-in
  confirmed in the built CSS).

## 2026-11-05 — Gallery carousel view

- The Gallery page now has a Grid / Carousel
  switch next to the category filters. Grid is
  the normal view as before; Carousel shows
  the same photos (same category filter, so
  future uploads added in the CMS appear
  automatically) as a curved cover-flow: the
  active photo is large in the centre and the
  neighbours recede smaller and tilted along
  an arc, in the site's own emerald/ivory
  styling with real photos.
- The curve is deliberately different from
  the supplied reference: the reference rises
  tall at the edges and dips in the middle,
  while this one peaks at the centre; none of
  the reference's page layout, headings or
  placeholder cards were copied.
- Clicking any carousel photo opens it
  fullscreen with left and right buttons (the
  fullscreen viewer also gained prev/next,
  a counter, arrow-key and swipe navigation,
  which the grid's fullscreen view now shares).
- Rolling the mouse wheel over the carousel
  moves through the photos (throttled, and it
  does not scroll the page while the pointer
  is over the carousel; pinch-zoom gestures
  are left alone). Arrow keys work when the
  carousel is focused, and phones swipe.
- The homepage "Views from the campus"
  preview is unchanged and still links to the
  Gallery page, where the switch lives.
- Verified: `npm run check` (pass), `npm test`
  (13 tests, pass), `npm run build` (pass;
  carousel and dialog-nav styles confirmed in
  the built CSS).

## 2026-11-04 — Full padding audit, desktop + mobile, all public pages

- Audited every public page section for side
  gutters at desktop and phone widths: Home
  (hero, prayer card, intro, programmes,
  slideshow, facilities, principal, history,
  gallery preview, donation callout), About,
  Education, Teachers, Events, Gallery, Live,
  Donate, Donation status, Contact, 404 and
  the maintenance screen, plus header, footer,
  masthead and the bottom navigation.
- One real gap found: the fixed bottom
  navigation appears at 900px and below, but
  the 64px bottom clearance that keeps the
  footer out from under it was only applied at
  600px and below. On tablets and landscape
  phones (601–900px) the footer was hidden
  behind the navigation. Fix: the clearance
  now applies at 900px and below, matching the
  navigation's own range.
- Everything else verified correct: desktop
  gutters 24px, phone gutters 16px, through
  either the page frame or a centred inner
  frame. The prayer-times strip scrolls
  sideways on tablets and becomes two columns
  on phones (not clipped). The admin area was
  spot-checked: no gutter-killing padding
  rules, and its content goes full-width on
  small screens.
- Verified: `npm run check` (pass), `npm test`
  (13 tests, pass), `npm run build` (pass; the
  64px clearance now appears twice in the built
  CSS, once per breakpoint).

## 2026-11-04 — Homepage side spacing (all three screenshots)

- Cause: the theme set section padding as a
  shorthand ("5.5rem top/bottom, 0 sides") with
  a force flag on the intro, facilities and
  history sections. That forced side padding to
  0 and wiped out the 16px phone gutters the
  page frame was supposed to give, so headings,
  paragraph text and the facilities image all
  ran edge to edge. The page frame itself was
  fine — its side padding was being overridden.
- Fix: those three rules now set top and bottom
  padding only, so the page frame's side padding
  survives: 16px on phones, 24px on desktop,
  same as the rest of the site. Vertical spacing
  is unchanged.
- Checked and left alone: the masthead inner
  frame keeps its gutters through width plus
  centred margins (not affected); programme,
  principal and gallery sections centre an inner
  frame and were never affected; the slideshow
  frame fix from the previous change stands.
- Verified: `npm run check` (pass), `npm test`
  (13 tests, pass), `npm run build` (pass; the
  three split rules and the phone gutter rule
  confirmed in the built CSS).

## 2026-11-04 — Slideshow side spacing

- Cause: the campus slideshow frame had no width
  constraint, so its image ran edge to edge on
  phones while its own heading and its 1 / 4 +
  dots row were already inset to the site's page
  width. The section carries no page-frame class.
- Fix: the slideshow frame now uses the same page
  width as its heading and controls row
  (var(--v1-page), max 1280px, centred), so the
  image sits 16px in from each edge on phones and
  24px on desktop, exactly like the rest of the
  site. Caption, controls, aspect ratio and
  rounded corners are untouched.
- Checked and left alone: the facilities section
  ("A campus made for learning") and the history
  section ("Foundation" / "A history rooted in
  Jaltolia") already carry page-frame, which gives
  them the same 16px phone gutters, so their
  images and paragraph text needed no change.
- Verified: `npm run check` (pass), `npm test`
  (13 tests, pass), `npm run build` (pass; new
  frame rule confirmed in the built CSS).

## 2026-11-04 — Genuine-issues fix batch (v2 copy audits)

- Slideshow: only the active slide loads eagerly;
  the other three slides now load lazily.
- Footer legal: #64748b -> #94a3b8 (3.75:1 -> 6.96:1
  on the navy footer).
- Mobile nav: Escape closes it and returns focus
  to the menu button.
- Announcement popup: Escape closes it, Tab stays
  inside while open, focus returns to the element
  that had it before the popup opened.
- Donation heading: trailing period removed in
  English, Urdu and Arabic. The programmes-page
  lead-in keeps its sentence punctuation (body
  copy, not a heading).
- Icons: two tiers, 16 inline and 20 for nav and
  controls (was 12/13/14/15/16/17/18/22 mixed).
- Nav states: aria-current="page" on desktop nav,
  mobile nav and bottom nav (LocalizedLink gained
  an ariaCurrent prop).
- Unchanged by design: the button-emerald gradient
  (AA-vs-reference call still open); the
  !important layer and token work remain bigger
  jobs, not snuck in here.
- Verified: `npm run check` (pass), `npm test`
  (13 tests, pass), `npm run build` (pass).

## 2026-11-04 — Working copy replaced by user-supplied v2 zip

- The user-supplied `Copy_of_peojecrv2_0_twql.zip` is now the
  canonical project copy. The previous working copy was
  retired (not deleted) and its deliverable zip retired.
  This copy is a diverged, newer line: lazy route
  chunks, v1-theme override layer, self-hosted fonts,
  Islamic calendar events, donation status pages, and
  a mobile bottom nav. Impeccable + ui-ux-pro-max
  audits were re-run on this code from scratch.

## 2026-11-04 — Responsive visual audit and content protection

- Audited public routes and signed-out admin routes at desktop, tablet, and
  mobile widths; removed viewport overflow from the contact honeypot, mobile
  sign-in surface, prayer grid, and desktop contact rail.
- Added local gallery fallbacks so the home gallery and `/gallery` remain filled
  before CMS media rows are seeded.
- Added lightweight public-site copy, context-menu, and image-drag deterrence;
  form fields remain selectable and usable.

## 2026-11-04 — Navigation, layout edges, and load performance

- Made public section wrappers full-bleed with centered inner content so page
  backgrounds no longer leave white strips around the viewport.
- Added resilient header/footer navigation fallbacks when the CMS has no
  navigation rows, plus active-link states for desktop and mobile menus.
- Split the public, admin, and not-found route code into lazy chunks. The
  initial client entry dropped from about 667 kB to about 391 kB raw; Admin
  and PublicSite now load only when their route is opened.
- Cached public CMS data and integration settings for 60 seconds, reduced
  unavailable-database connection timeout to 5 seconds, and disabled duplicate
  automatic query retries.
- Parallelized Islamic calendar month requests in small batches and skipped
  already-passed Hijri months for the current year.

## 2026-11-04 — Public theme alignment polish

- Removed the institution address from the header top bar; location details
  remain available in the prayer card, contact page, and footer.
- Removed the fallback city from the compact header prayer indicator so the
  header shows the local Hijri date, local time, and next prayer without a
  fixed Jaltolia label.
- Reworked the programme/education surfaces to match the captured site's
  light course-section treatment: full-width background, compact intro copy,
  green/teal accent rule, bordered cards, and cleaner responsive spacing.

## 2026-11-04 — Local prayer times and managed Islamic events

- Removed the home hero pause control while keeping reduced-motion behavior.
- Added IP-estimated visitor timezone support, local prayer timing cards,
  visitor-local Hijri date in the top bar, next-prayer status, API fallback
  states, and a privacy note that the IP is not stored.
- Added automatic future Islamic dates through AlAdhan calendar conversion for
  Ramadan, Eid, Ashura, Mawlid, Isra and Mi'raj, Shab-e-Barat, Arafah and
  other configured dates. Passed dates disappear automatically; school events
  remain editable from the existing Events CMS.
- Added `/admin/api` for managing prayer and Islamic-calendar provider status,
  endpoints, adjustment settings, and public JSON configuration.
- Added UI polish for schedule/event cards, focus states, responsive layout,
  hover motion, and reduced-motion support based on UI/UX Pro Max guidance.
- Added server tests for IP selection, timezone/Hijri date handling, prayer
  selection, API calendar conversion, and expired-event filtering.

## 2026-11-04 — v2 public theme merge

- Created a fresh v2 application from the project1 React/Vite/tRPC/Drizzle
  implementation without changing project1 or v1.
- Applied the v1-inspired public visual system: navy information bar, compact
  sticky navigation, green/teal identity, gold accents, social contact rail,
  responsive hero, card treatments, and mobile bottom navigation.
- Kept project1's CMS-backed multilingual content, gallery lightbox, contact
  form, donation state, live page, public routes, admin authentication and CMS
  editors intact.
- Added local v1 typography assets under `client/public/theme-assets/` and
  documented the merge in `README.md`.
- Verified with `npm run check`, `npm test`, `npm run build`, and a production
  `/api/health` plus homepage smoke check.

## 2026-11-03 — Admin: five sections un-orphaned, Live section added

### Same data on five admin pages: a routing bug, fixed
- Announcements, Maintenance, Users, Diagnostics and Audit log
  all showed the Overview dashboard. Cause, confirmed in
  `AdminRoute`: the sidebar listed 14 sections but the route
  switch only handled 8 — every unhandled path fell through to
  `default: <Dashboard />`. The five manager components already
  existed and worked; they were simply never routed to. The
  sidebar still highlighted the clicked item and the crumb still
  showed its name, so each page looked loaded while showing
  identical Overview data.
- Fix: the switch now routes `/admin/announcements`,
  `/admin/maintenance`, `/admin/users`, `/admin/diagnostics` and
  `/admin/audit` to their own managers, and `/admin/dashboard`
  gets an explicit case. Two links that were silently broken by
  the same bug now work too: the maintenance banner's "Change
  maintenance settings" and the Overview's "View full audit
  log". Every sidebar entry now has a matching route; unknown
  `/admin/*` paths still fall back to Overview, as before.

### Live option added to the admin
- There was no Live entry in the admin sidebar at all. The
  public `/live` page reads the `live.stream` content block
  (group `live`), which was previously only editable buried
  inside Website settings among six groups. There is now a
  dedicated "Live" sidebar item (`/admin/live`) opening a
  content editor filtered to the live group, so stream status,
  video URL and schedule are edited in one place. The block
  stays in Website settings too, unchanged.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass), impeccable detector over Admin.tsx
  (no findings). Live phone check still owed (this machine
  cannot reach the live server).

## 2026-11-03 — Impeccable polish + both P2 audit fixes

### Contact form: errors now sit on the field itself (P2 fixed)
- The form previously showed only one summary line, so a visitor
  had to guess which field was wrong. Each field now carries its
  own error, in the visitor's language: the message appears under
  the field, the field gets a danger border and
  `aria-invalid`/`aria-describedby`, and the error clears as soon
  as that field is edited. The summary line stays for multi-error
  cases, and submitting with errors focuses the first invalid
  field instead of leaving the visitor at the bottom of the form.
- Checks mirror the server rules (name at least 2 characters,
  email shape + 320 max, message at least 10 characters after
  trimming), and server rejections are still mapped back to their
  field when they arrive, so stricter server rules (like a
  one-letter domain ending) land on the email field, not in a
  generic message. Native `required`/`type=email`/`minLength`
  validation stays as the first line. Success behaviour is
  unchanged: confirmation text + cleared form.

### Reduced motion, made intentional (P2 fixed)
- The old rule was a blanket kill (`animation-duration` +
  `iteration-count` + `transition-duration` on everything). The
  audit flagged that pattern because it can freeze meaningful
  feedback. Checked against this site's actual motion inventory:
  there are no CSS animations at all (no `@keyframes` anywhere)
  and no animated loading indicator, so the animation kill was
  dead rules that only risked freezing a future spinner — it is
  removed. What remains is documented: transitions collapse to
  instant (every state change still applies immediately), smooth
  scrolling switches off, the hero rotation stops outright, the
  slideshow is manual, and framer-motion entrances were already
  gated by `useReducedMotion`.

### Polish pass (impeccable polish playbook, refinement only)
- Whole path re-checked, world preserved: no redesign, no copy
  changes, no new patterns. Verified: page-frame centering for
  the Watermelon pill bar, Teachers/Events empty states,
  submit loading + disabled state, success + error + empty
  states, focus ring, touch targets, and that the pill's dismiss
  button (36px, isolated target) clears the 24px web minimum.
- Mechanical detector re-run over the changed files: exactly one
  finding, the same pre-existing gold left border on the donation
  hadith blockquote, already assessed as intentional (standard
  quotation treatment, gold is the site accent) and kept. No new
  findings from this turn's changes.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass). Live phone check still owed (this
  machine cannot reach the live server).

## 2026-11-02 — Watermelon components + shadcn theme tokens + impeccable audit

### Watermelon UI, installed for real (no preset code needed)
- The pasted `init --preset [CODE] --template next` was NOT run:
  shadcn was already initialized here (components.json, new-york
  style, Tailwind v4), `--template next` is wrong for this Vite
  project, and `[CODE]` is a shadcn theme-preset slot (a code from
  ui.shadcn.com/create), not a Watermelon value — applying a preset
  would have overwritten the brand theme. Watermelon installs
  per-component from its registry instead.
- Registry found: the single-l `watermelon-registry` repo is a
  404; the real registry is `WatermelonCorp/watermellon-registry`
  (double l, MIT, React 19 + Vite + Tailwind 4), served at
  `registry.watermelon.sh/r/<slug>.json`.
- Installed via the shadcn CLI:
  `npx shadcn@latest add https://registry.watermelon.sh/r/announcement-1.json`
  (react-icons added as a dependency by the CLI). One CLI quirk
  fixed by hand: it wrote the block to a root-level
  `components/` folder outside the Vite app root, so it was moved
  to `client/src/components/ui/announcement-1.tsx` where `@/`
  resolves. The CLI also refreshed the stock badge/button files;
  both still export the same variants and the build passes.

### Watermelon announcement block, wired to real data
- The homepage banner strip no longer uses the old solid-emerald
  custom bar. Each CMS banner announcement now renders through the
  Watermelon pill: badge + message + dismiss, full-width bar with
  the content aligned to the site page frame. Visible change: the
  strip is now light (page background) with emerald accents
  instead of solid emerald with ivory text.
- Adaptations (the block's demo copy is gone): message comes from
  the CMS title + body, dismiss actually dismisses for the
  session (as before), the "New" badge appears only for
  announcements created within 14 days (from the row's
  `createdAt`, now typed on the client), the message wraps
  instead of truncating so a school notice never hides text, and
  the rocket-link hover direction flips correctly in RTL. No
  link is shown because announcements carry no link field.
  Popup announcements are unchanged (the pill is a banner, not a
  modal). Dead `.announcement-banner` CSS removed.

### shadcn theme tokens (the missing foundation)
- The project shipped 50+ shadcn components but zero theme
  variables, so the only page using them (404) rendered its
  Button/Card unstyled. Added brand-mapped tokens to
  `client/src/index.css` (`:root` shadcn variables + Tailwind v4
  `@theme inline`): primary = emerald, fonts = DM Sans/DM Serif,
  no new colours introduced. Verified `bg-primary` now compiles.
  Any shadcn-registry component added later renders in brand
  colours automatically.

### Impeccable audit (report-only, per its audit playbook)
- Launcher `context` ran clean (no PRODUCT.md/DESIGN.md exist;
  scoped audit proceeds from code, init offered not blocking).
- Health score **14/20 — Good**: Accessibility 3, Performance 3,
  Theming 2 (the token gap above, now fixed), Responsive 3,
  Implementation Integrity 3.
- P0: none. P1 (fixed this turn): component layer tokenless.
  P2: contact errors are a summary, not per-field errors;
  reduced-motion uses a global `.01ms` kill (state still
  changes, instantly). P3: 9-item desktop nav may crowd around
  1000px (verify on device); most Radix packages installed but
  unused (tree-shaken from the bundle, node_modules weight only).
- Mechanical detector over the changed files returned exactly
  one warning: the gold left border on the donation page
  blockquote. Assessed in context and KEPT intentionally: it is
  a hadith quotation, where a left rule is the standard
  editorial treatment, and gold is the site accent — not a card
  side-tab. Passing, already verified this week: contrast
  (measured), skip link, landmarks, labels, alt text, focus
  ring, hero pause control, WebP, lazy loading, reserved image
  space, 900/600px breakpoints, bleed + touch-target fixes.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass). Live phone check still owed (this
  machine cannot reach the live server).

## 2026-11-02 — ui-ux-pro-max run (skill already installed, no reinstall)

The ui-ux-pro-max skill from nextlevelbuilder was already installed
at ~/workspace/custom-skills/ui-ux-pro-max/ (SKILL.md, searchable
data, references, search script — all present), so nothing was
downloaded. It was run against the live site code: its
`--design-system` query for an Islamic school site, two targeted
`--domain ux` searches (touch targets, auto-rotating content), and
its priority table + pre-delivery checklist, with every text
contrast pair measured from the actual tokens.

### Applied (brand-neutral, from its priority rules)
- Hero rotation finally has a stop control: a small pause/play
  button at the bottom-left of the hero image (clear of the arch),
  labelled in the visitor's language, and rotation now also pauses
  while the hero is hovered or focused. Before, it was timer-only
  with reduced-motion as the only stop — the skill flags that as
  high severity. Reduced-motion still stops it entirely.
- Slideshow dots were 12–14px tap targets. They now have a full
  44px tap area (padding + background-clip) with the visible dot
  unchanged.
- Footer social icons grew from 34px to 44px boxes with 8px gaps.
- Language switcher buttons are taller, clearing the 24px web
  target minimum.
- Viewport zoom re-enabled: `maximum-scale=1` was removed, so
  visitors can pinch-zoom (the skill lists disabling zoom as an
  anti-pattern).

### Verified passing, no change needed
- Text contrast, measured: body ink 12.8:1, muted text 5.0:1 on
  paper (4.6:1 on surface), ivory on emerald 8.4:1 and 12.3:1 on
  emerald-deep, gold-pale on emerald-deep 7.8:1 — all above 4.5:1.
- Lucide icons throughout (no emoji icons), WebP gallery, lazy
  loading outside hero/slideshow, reserved image space (aspect
  ratios + fixed hero height), reduced-motion support, visible
  focus, deep-linked routes, and the manual slideshow already
  offers dots as a button alternative to swiping.

### Deliberately NOT applied
- The skill's `--design-system` output suggested Claymorphism
  styling, an indigo/orange palette, and Baloo 2 / Comic Neue
  fonts. All three were rejected: this site's emerald/ivory/gold
  palette, editorial serif, Islamic arch, and trilingual fonts
  were set by the owner and earlier skill passes already vetoed
  font and palette swaps. Its suggested page pattern
  (hero → features → proof → call to action) already matches the
  site's structure, so no structural change was needed.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass). Live phone check still owed (this machine
  cannot reach the live server).

## 2026-11-02 — Contact form fix, bleed fixes, teacher photo upload, golden arch throughout

### Contact form: two bugs, both fixed
- "Cannot read properties of null (reading 'reset')": the form called
  `event.currentTarget.reset()` after an await, but React nulls
  `currentTarget` once the synchronous part of the handler finishes —
  so the error appeared even when the message had actually been
  sent. The form element is now captured before the await, and the
  form clears correctly after a successful send.
- Raw validation JSON as the error: when the server rejected an
  address, the raw zod issue list was shown verbatim. Failures now
  read like any normal form error, in the visitor's language: an
  invalid email says "Please enter a valid email address", a short
  message says how long it must be, a missing name says so, and the
  too-many-messages case keeps its plain wait-a-few-minutes wording.
  Anything else falls back to "Unable to send your message."

### Bleed fixes (from phone screenshots)
- Slideshow controls: the counter and dots ran at the full viewport
  width, so "1 / 4" sat half off the left edge. The controls row is
  now inset to the same page width as every heading; the photo
  itself stays full-bleed.
- Teachers (and events, same layout): the fixed 260px photo column
  plus a wide display name pushed the text off phones entirely.
  Below 900px each card now stacks — photo on top, text below —
  with wrapping names, so nothing can run off the edge.

### Teacher photos: upload and link
- The teacher editor had only a "Photograph URL" link field. It now
  has both: an Upload photograph button (same JPEG/PNG/WebP/AVIF,
  10 MB rule as the gallery, saved to local uploads) and the link
  field, relabelled "Photograph link (URL)". Either one sets the
  photo; uploading fills the link field automatically.

### Golden arch, throughout the site
- The hero arch you liked is now echoed in four places, same gold
  outline, same arch curve: a small arch above every section
  heading, a small arch above every inner page title (About,
  Teachers, Gallery, and the rest), arch-topped faculty portraits,
  and a centred arch above the big footer wordmark. Nothing else
  about the design changed — it is the same motif, repeated quietly.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass). Live phone check still owed (this machine
  cannot reach the live server).

## 2026-11-02 — Smooth slideshow, slow hero rotation, Urdu/Arabic typography fix

### Campus slideshow: smooth, no arrows
- The arrows are gone from both sides, as asked — navigation is now
  dots below plus swipe on phones. The jump between photos is gone
  too: all four photos are stacked and crossfade over 0.7s instead
  of swapping instantly. Dots are bigger on phones (14px) so they are
  real touch targets, and the caption is smaller on phones. Photos
  load eagerly now, so the next photo is already there when the fade
  starts instead of fading in late.

### Hero: one main image, slow silent rotation
- The 4-image mosaic grid is gone. The hero now shows one main image
  at a time from the same four main madrasa photos (entrance, arched
  hall, morning assembly, corridor), crossfading to the next every
  2 minutes with a slow 3-second fade — quiet by design, no flashy
  motion, and it stops entirely when the visitor prefers reduced
  motion. The gold arch motif and the headline below are unchanged.
  Timing is one number in the code (120 seconds) — say the word and
  it can be slower or faster.

### Urdu/Arabic typography (better-typography skill)
- Cause, confirmed from the stylesheet: every display heading used
  negative letter-spacing (-0.025em to -0.065em) and tight
  line-heights (0.86–1.1). In Latin that looks editorial; in Arabic
  script it collapses the cursive joins, and in Nastaliq Urdu the
  tall ascenders/descenders collide across lines — that is the
  overlapping words, including in forms. Fix, RTL only (Latin
  untouched): letter-spacing reset to zero on all headings, body
  line-height 1.8, headings 1.5, programme lists 1.8, and Nastaliq
  Urdu gets line-height 2 with headings at 1.7/1.5. Form labels and
  fields get 1.8 line-height with roomier padding and an explicit
  16px size (also the iOS no-zoom size), and long RTL words wrap
  instead of escaping their column.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass). Live phone check still owed (this machine
  cannot reach the live server) — please confirm the slideshow fade,
  the hero rotation, and Urdu/Arabic spacing on your phone.

## 2026-11-02 — Campus slideshow, footer repair, full Arabic pass, donation bank details, poster teachers

### Campus slideshow (was: image band)
- "The campus in use" is now a slideshow instead of a squeezed row:
  arrows, dots, a counter, captions, and swipe on phones. One photo at
  a time at 16/9 (4/3 on phones), so every photo is actually visible.
  Manual only — no auto-play, so it respects reduced-motion settings.
  The old band CSS is removed, not left dead.

### Footer repair
- Cause: the footer Explore column was always empty (no footer-area
  navigation rows ever existed) and Important showed nothing because
  its only rows were Privacy/Terms placeholders pointing at "#" (the
  footer already filters those out). Fix: the seed now inserts real
  footer links (Home, About, Gallery, Contact, Donate Us) when the
  footer column is empty, deletes the dead "#" placeholders, and the
  footer hides any column whose list is still empty — so it can never
  look half-built again. Privacy/Terms links stay out until the user
  supplies real legal text. Social icons still need real URLs in the
  footer settings before they appear.

### Arabic (and full-language) pass
- Found and fixed every public string that showed English in Arabic
  mode: hero buttons (the block data held flat English strings),
  contact-form labels and Sending state, the skip link, loading and
  load-error screens, the Sadaqah Jariyah kicker, the About pillars,
  the Jaltolia address lines, all public aria-labels, and the 404
  page (now in the visitor's language, remembered across pages, with
  an emerald button). The contact confirmation message is now sent
  back in the visitor's own language. The seed also backfills empty
  Urdu/Arabic block fields from the seed defaults on existing
  databases, without overwriting admin-written text.

### Donation by bank transfer (until a gateway is configured)
- The Donate page now shows the Jamia's bank details from the poster:
  account name AL JAMEATUL QUADRIA (poster spelling, kept exactly),
  account number, IFSC, and UPI ID boim-445268110068@boi, plus a
  verified UPI QR code (upi://pay, payee prefilled) that opens a UPI
  app when tapped on a phone. Every detail row is tap-to-copy with a
  Copied confirmation, and values stay left-to-right in Urdu/Arabic
  mode so numbers never flip.

### Poster teachers
- The two people from the poster are now on the Teachers page:
  Hazrat Maulana Muhammad Khalilullah Qadri (Principal, Sadr
  al-Mudarrisin, 9934698901) first and Hazrat Maulana Muhammad
  Nawazish Raza Naimi (Teacher, 8051798381) second. Order is by the
  existing Display order number (admin editor already had it), so
  the principal stays on top and reordering is just changing the
  numbers. No photos yet — cards use the campus fallback image until
  the admin uploads portraits. Teachers have no phone column, so each
  number shows as a labelled contact line in the profile text.
  Honest gap: the second person's small role line on the poster was
  not legible, so his designation is the generic Teacher — edit it
  in admin if it should say more.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass). QR image verified pixel-for-pixel against
  its encoded UPI payload, including the required quiet zone. Live
  phone check still owed (this machine cannot reach the live server).

## 2026-11-02 — Homepage image layout fix (Views from the campus, Campus in use)

### Cause (confirmed from code)
- "Views from the campus" (rising gallery) used fixed image heights
  of 20–35rem in 6 narrow columns on desktop, and on phones it fell
  back to 3 narrow columns with only 3 of the 6 images shown (the rest
  hidden) at heights up to 24rem — so photos became tall thin strips
  with most of each photo cropped away, and half the gallery missing.
  On tablets there was no breakpoint at all, so the 6-column strip
  layout applied unchanged.
- "Campus in use" (image band) had no tablet breakpoint either, so
  between phone and desktop widths it stayed as 4 images squeezed in
  one row, and its hover-expand effect could stick on touch screens
  (no hover), crushing the other images.

### Fixed (using the installed redesign + landing-page skills, brand kept)
- Rising gallery: fixed rem heights replaced by proportional aspect
  ratios (3/4, with a gentle 2/3 stagger on two tiles), so tiles scale
  with their column instead of becoming strips. Desktop keeps the
  staggered 6-column rising look; tablets get a clean 3-column grid;
  phones get a 2-column grid showing all 6 photos at a uniform 3/4
  portrait ratio — nothing hidden any more.
- Image band: tablets get a 2×2 grid (4/3 tiles); phones get a single
  full-width column (16/9 tiles) so each photo is actually visible;
  the hover-expand is disabled on touch devices (`hover: none`) so
  tapping can no longer crush the other images. Desktop hover-expand
  is unchanged.
- Not changed: fonts, emerald/ivory/gold colours, the Islamic arch,
  the hero mosaic, or any photo — only the boxes the photos sit in.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass). The live phone check is still owed, since
  this machine cannot reach the live server — please confirm on your
  phone that both sections now look right.

## 2026-11-02 — Small design-skill fixes applied; redesign audit reported (not applied)

### Applied (from the landing-page-design audit)
- Favicon: the site mark (`/alqadriya-mark.svg`) is now linked in the
  page head, so the browser tab shows the institution's mark instead
  of a default icon.
- Motion: the two CSS transitions that used the browser-default `ease`
  curve now use the skill's base curve
  `cubic-bezier(0.22,1,0.36,1)`, and the button transition was raised
  from 180ms to 300ms (the skill's minimum is 200ms).

### Not applied — blocked, honestly
- Footer privacy/terms links: still waiting on the user's legal text.
  Inventing a privacy policy, or linking to pages that do not exist,
  would be worse than the missing links (the skill itself forbids
  dead links), so this stays open until real legal content is supplied.

### Audit only
- The companion `redesign-existing-projects` skill was installed and
  its audit was run. Its findings are reported to the user for veto
  before any fix, per the skill's own rule. No redesign change was
  applied from it in this build.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass; built files contain the favicon link and the
  new transition curve).

## 2026-11-02 — Google Maps link next to the location

### Added
- The institution's Google Maps link now appears right under the address
  in two places: the footer (every page) and the contact page details,
  as "View on Google Maps" (localised in Urdu and Arabic too). It opens
  in a new tab. If the contact.details block ever gets its own mapUrl,
  that value overrides this link; otherwise the link above is used.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass; built files contain the Maps link and its label).

## 2026-11-02 — Root cause found: database tables were never migrated

### Cause (from the user's server log)
- The log shows the very first seed query failing:
  `Failed query: select "id" from "contentBlocks" limit $1`, thrown from
  `ensureCmsSeed` via `getPublicSiteData`. The admin account itself was
  fine ("Admin account configured: yes") — the database connection
  worked, but the CMS tables do not exist in that database, because
  `npm run db:migrate` was never applied to it. That one missing step
  makes every public and admin page fail at the first query, which is
  what the endless "Loading data…" was all along.
- The drizzle error hid this behind "Failed query: ...", with the
  underlying Postgres reason truncated in the console, so it looked
  like a slow or broken query instead of a missing migration.

### Fixed
- The migration itself is not a code change — run it once on the
  server (see below). What changed in code is that this failure can
  no longer hide: a missing-tables error is now translated into
  "Database tables are missing. Run 'npm run db:migrate' once on this
  server, then reload the page." (and a permission failure into the
  equivalent grants message), and that message is what the admin error
  panel shows.
- Diagnostics now always loads, even with missing tables, and reports
  "Database tables: OK" or "Missing or unreachable — run npm run
  db:migrate once on the server, then reload", plus the database's
  own error text (sanitised, no credentials) so the cause is visible
  without reading the console.

### Action required on the server (one time)
```sh
npm run db:migrate
```
Run it in the server console with the existing database URL in place.
If it says `drizzle-kit` is not found, run `npm install` first, then
migrate again. Re-running it is safe — applied migrations are skipped.
After it succeeds, just reload the page; no restart is needed.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass). No live database was available from here, so
  the migration itself must still be run on the live server.

## 2026-11-02 — The 6-minute "loading" was hiding a failed query

### Cause (found in code after the user's 6-minute report)
- The Dashboard and Diagnostics pages rendered `LoadingPanel` whenever
  `isLoading || !data`. A query that had already FAILED therefore kept
  showing "Loading data…" forever — the slow-loading hint then appeared
  after 10 seconds on top of a failure, which made it look like a slow
  query. The 60-second timeout did not end it either, because the page
  never rendered the error state. So "6 minutes loading" was most likely
  a failed query wearing a loading mask, not a 6-minute query.
- Second cause: the timeout used `AbortSignal.timeout`, which older
  phone browsers do not have, so the fail-fast could itself fail on
  the user's phone.

### Fixed
- Every admin page now renders a real error panel instead of loading
  when its query fails: "Could not load this page: <actual error>"
  with a Retry button. Dashboard and Diagnostics no longer use the
  `|| !data` loading mask; all other managers (content, gallery,
  teachers, events, messages, email, donations, announcements,
  maintenance, users, audit) got the same error panel.
- The timeout is now a manual AbortController, which works on older
  browsers, and an abort is converted into a plain readable error
  ("Request timed out after 60 seconds — the server or database did
  not respond.") instead of a silent AbortError that React Query can
  leave stuck in "pending".
- Server logs now warn on slow admin work, visible in the Pterodactyl
  console: `[slow-query] dashboard took …ms`, `[slow-query] list …`,
  `[slow-query] seed took …ms` (only when a query takes over 5 seconds).

### What to report back after deploying
- Which admin page, and the exact error message the error panel now
  shows (instead of "Loading data…"). That message is the real cause.
- Any `[slow-query]` lines in the Pterodactyl console, with their times.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass; built files contain the timeout error text
  and the "Could not load this page" panel).

## 2026-11-02 — Admin speed: why pages took minutes, and the fix

### Cause (confirmed from code, not guessed)
- Every admin page used to pay for the seed + database-repair pass on the
  first request of a process, and that pass wrote unconditionally: 11
  navigation updates, a full gallery select per old folder (7 selects),
  and content-block rewrites — roughly 25 database queries before the
  page's own queries even started. The dashboard then added 8 separate
  count queries on top. On a database that answers slowly (remote
  Postgres, cold pool, or a busy shared host), a few seconds per query
  times ~30 queries is exactly the ~3 minutes of "Loading data…" you saw.
  No single query was slow on its own — the count of queries was.

### Fixed
- Seed fast path: the repair pass now checks first and only writes rows
  that actually differ. In steady state it does ~7 cheap selects and
  zero writes, instead of ~25 queries with writes on every first load.
  (The once-per-process guard from the previous build still stands, so
  later loads in the same process skip the pass entirely.)
- Dashboard: all eight counts are now one SQL statement instead of eight
  separate count queries.
- Cache (the Redis idea, without an extra server): dashboard and admin
  lists are now cached in the app's own memory for 30 seconds. On a
  single Pterodactyl server this is faster than Redis — no extra service
  to provision and no network round trip per lookup; Redis only wins
  with several app servers sharing one cache, and the cache module
  (server/_core/cache.ts) is the one place to swap that backend later.
  Every successful write through the app clears the cache, so a save you
  just made is never hidden behind a stale entry. If the database is
  edited outside the app, entries can be up to 30 seconds stale.
- Fail fast instead of spinning: admin requests now time out at 60
  seconds with a visible error (a healthy admin query returns in
  seconds, so 60s is a fault, not a slow page), and retries were cut
  from 3 to 1 so a hung query cannot stretch into minutes. The loading
  panel now also says, after 10 seconds, that the database is probably
  slow and points at Diagnostics.

### Added
- Diagnostics now shows "Database response time" in milliseconds for a
  single test query. If that number is large (hundreds of ms or more),
  the database connection itself is the bottleneck — no amount of app
  caching will fix a slow database, and that number is what to report
  back. If it is small (under ~50 ms) and pages are still slow, the
  remaining cause is the app server's CPU/network, not the database.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass). No live-database timing was available from
  here, so the Diagnostics number above is the check to run on the live
  server after deploying.

## 2026-11-02 — Editor Save button, SMTP test, templates, admin speed

### Fixed
- The Save button was not missing — it was below the fold and unreachable
  on a phone. Editor drawers grew taller than the screen with no scrollable
  height, so a tall form (like SMTP) pushed Save off-screen with no way to
  scroll to it. Drawers are now capped at the visible height and scroll
  internally, and the Save actions stick to the bottom of the drawer, so
  Save is always visible. This fixes every editor drawer, not just SMTP.

### Added
- SMTP editor: a "Send test email" button for saved profiles (new profiles
  still say "save first, then test"). It asks for any normal address and
  sends a real test mail through that profile. The Test button in the
  profile list already did this; it is now also inside the editor.
- The test mail now uses the editable `smtp.test` template when it is
  enabled (it was previously seeded but ignored in favour of fixed text).
- Email templates: a guide above the template list explains, per template,
  when it is sent (contact.admin to your contact recipients, contact.
  confirmation to the visitor, donation templates reserved while donations
  stay blocked, general.notification with {{message}} only, smtp.test for
  the Test button). Variable buttons insert {{name}}, {{email}} or
  {{message}} at the cursor in whichever body field you clicked last.
  Only those three variables are replaced when a mail is sent.
- Credential reference is now labelled "(optional)" with help text in the
  editor: it is an optional note only (for example, where you keep the
  password). It is never used to send mail, and it can be left blank when
  you enter a password above.

### Faster admin
- The seed + database-repair pass used to re-run on every single admin and
  public request (navigation upserts, gallery URL migration, content-block
  rewrites — roughly twenty extra database queries per request). It now
  runs once per server process; later requests skip it.
- Admin data no longer refetches every time you switch back to the tab,
  and list data is cached for 30 seconds (saves still refetch immediately,
  so a change you just made shows at once). First load after a restart
  still does the one-time seed, so the speed gain shows most on the
  second page visit onward.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass; built files contain the sticky drawer actions,
  the drawer Test button, and the variable insert buttons).

## 2026-11-02 — Admin sidebar: scrollable + tap-outside to close

### Fixed
- On a phone the admin sidebar could not scroll: it was a fixed flex
  column with no overflow, so when its 14 links plus the bottom actions
  were taller than the viewport, Sign out and the lower items were pushed
  below the fold and unreachable. The sidebar now scrolls independently
  (`overflow-y: auto`, `100dvh` height).
- Tapping outside the sidebar did nothing. A backdrop now covers the rest
  of the screen while the menu is open on mobile, and tapping it closes
  the menu; Escape closes it too, and the Public website link also closes
  it. The backdrop is hidden on desktop, where the sidebar is permanent.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass; built CSS/JS contain the backdrop and the
  scrollable sidebar rules).

## 2026-11-02 — Gallery folder (WebP) + admin sign-in diagnosis

### Changed
- All campus photos now live in one folder, `client/public/assets/gallery/`,
  as WebP (quality 80, 29 files, 2.9 MB total): the 19 cropped building
  photos plus the 10 assembly photos in their face-hidden form. The old
  scattered folders (primary/students/madarsa/library/classrooms/general/
  principal) are removed, and every code, seed, hero, masthead, facilities,
  principal-fallback and SEO reference now points at the gallery folder.
  Board logos stay in `assets/reference/` (they are not gallery photos).
- The gallery seed now includes the courtyard-wide-1 photo, which was
  previously only stored under the principal fallback name and never
  appeared in the gallery. The seed also migrates a live database: old
  gallery URLs and old URLs inside stored content blocks are rewritten to
  the gallery folder on the next public-page load, so no manual migration
  is needed.

### Admin sign-in
- The server console now prints "Admin account configured: yes/NO" at
  boot, so a misconfigured account is visible without logging in.
- Documented the two most common causes of "Email or password is
  incorrect": values left only in `.env.example` are never read (the file
  must be named exactly `.env`, or set as Pterodactyl Variables, which win
  over `.env`), and a password containing `#` in `.env` must be in double
  quotes, otherwise dotenv cuts the value off at `#` (verified: an
  unquoted dummy password with `#` was read truncated, the quoted form
  signs in). Panel Variables do not have the `#` problem. The server must
  be restarted after changing either source.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass), production smoke test: quoted-`#` password from
  a `.env` file signs in, wrong password returns a clean "incorrect"
  message, all 29 gallery files return 200, old asset paths return 404,
  `/`, `/gallery`, `/education` return 200.

## 2026-11-02 — Live-site fixes: admin sign-in, navigation, gallery, Live, SMTP

### Fixed
- Admin sign-in "Unable to transform response from server": the server's
  same-origin gate compared the browser Origin with the Host header, which
  differs behind a Pterodactyl proxy/port-forward, so every sign-in was
  rejected with a plain-JSON 403 that the client could not parse as a tRPC
  response. The gate now trusts `sec-fetch-site: same-origin/same-site/none`
  and still rejects explicit `cross-site` fetches. Verified with a proxied
  login (mismatched Origin/Host) returning a valid 200 response.
- Admin session cookie was marked Secure in production even when the site
  was opened over plain HTTP (IP:port), so the browser dropped it and
  sign-in could never stick. Secure is now set only when the request itself
  arrived over HTTPS (directly or via `X-Forwarded-Proto`).
- Sign-in button was invisible on the login page: the green accent variable
  was only defined inside the admin app shell, and the login page renders
  outside it, leaving cream text on a transparent button. The variable is
  now defined on the login page too, with a fallback colour.
- Morning assembly image: the hero and the gallery seed pointed at
  `/assets/primary/morning-assembly.webp`, a file that never existed. Both
  now point at the real `/assets/students/morning-assembly-high-angle.webp`,
  and the seed repairs the same URL in an already-seeded database.

### Added
- Header navigation now holds all nine pages, in order: Home, About,
  Gallery, Contact, Donate Us, Education, Teachers, Events, Live. The
  seed upserts navigation by label, so a live database seeded with the old
  footer split is corrected on the next public-page load. A new
  `/education` page shows the Islamic and primary programme paths plus
  campus facilities.
- Gallery: every image tile now has a Rename button that updates its
  English title without opening the full editor.
- Live page: YouTube embeds now use youtube-nocookie with modestbranding
  and no related videos, accept `youtube.com/live/` and `/shorts/` links,
  and are cropped 135% top-and-bottom like the movie site's trailers so
  the title bar and logo strip are hidden while playing. YouTube branding
  cannot be removed entirely by any embed option; this is the same
  crop-and-modestbranding technique, not a removal.
- SMTP: no separate encryption key is needed any more. Add a profile in
  Admin > Email settings and save its password directly; it is still
  encrypted server-side, using `ADMIN_SESSION_SECRET` when no dedicated
  `SMTP_ENCRYPTION_KEY` is set. Contact-form messages already send via the
  default profile to the notification recipients plus a confirmation to the
  sender, and the Test button verifies a profile.

### Verified
- `npm run check` (pass), `npm test` (4 files, 10 tests, pass),
  `npm run build` (pass), production smoke test: health ok, proxied admin
  login 200 with a session cookie, cross-site login still 403, `/`,
  `/education`, `/admin`, `/about` all 200, morning-assembly asset 200.

## 2026-11-02 — npm only (Pterodactyl fix)

### Cause
The Pterodactyl server crashed on startup with exit 127: its Install Command
tried a global install of another package manager, which failed because the
container user cannot write to `/usr/local/lib` (`ENOENT` on
`mkdir '/usr/local/lib/node_modules/pnpm'`), so the start command then failed
with `command not found`. No global install is needed any more.

### Changed
- Removed the previous package manager entirely: no `packageManager` field,
  no workspace file, no lockfile for it, and no global install step.
  `package-lock.json` is now the only lockfile; install with plain `npm install`.
- Removed the `@builder.io/vite-plugin-jsx-loc` dev dependency and its Vite
  plugin call. It only added editor location markers, nothing in the app reads
  them, and its peer range (Vite 4/5) conflicts with the project's Vite 7
  under npm's strict peer resolution — that conflict also blocked `npm install`.
- Dropped the unused wouter patch (it only wrote `window.__WOUTER_ROUTES__`,
  which no code reads); wouter runs unpatched.
- Dockerfile now uses `npm ci` + `npm run build` + `node dist/index.js`.
- Pterodactyl panel settings: Install Command `npm install && npm run build`,
  Start Command `npm start`. After uploading a new zip, run Reinstall or
  `npm install && npm run build` in the console before starting.

### Verified
- `npm install` (611 packages, `package-lock.json` written), `npm run check`
  (pass), `npm test` (4 files, 10 tests, pass), `npm run build` (pass;
  pre-existing chunk-size advisory only), `npm run db:check` (pass).

## 2026-11-02 — Clean rebuild: local admin, local uploads, PostgreSQL only

### Removed

- All platform dependencies: OAuth/session/storage/API/debug/LLM/image/voice/map/notification/heartbeat modules, the platform config script and debug collector, the local logo CDN URL (now `/alqadriya-mark.svg`), unrouted example/showcase pages and their chat/map/dialog components, and the `@aws-sdk/*`, `jose`, and `axios` packages (lockfile regenerated).
- The public footer admin link and its footer setting; the admin URL is now typed directly (`/admin`).
- Legacy MySQL migrations from `drizzle/` (archived, not deleted, at `docs/archive/mysql-migrations/` with a do-not-run note).

### Added

- Local admin sign-in (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`; HMAC-signed httpOnly SameSite=Lax cookie, 7 days) replacing third-party OAuth; `/admin` and `/admin/login` both serve the sign-in form when signed out.
- Local uploads under `server/uploads/` served at `/uploads/`, with the same validation as before.
- Announcements table + `drizzle/postgres/0001_announcements.sql`, maintenance mode, users administration, diagnostics, audit-log viewer, and extended dashboard statistics — all admin-guarded, Zod-validated, and audit-logged.
- `BUILD_TAG` (`alqadriya-clean-2026-11-02`) shown in Diagnostics.

### Verified

- `npm install`, `npm run check` (pass), `npm test` (4 files, 10 tests, pass), `npm run build` (pass; pre-existing chunk-size advisory only), `npm run db:check` (pass), no-database production smoke test (health ok, homepage 200, unconfigured admin login returns FORBIDDEN, `auth.me` null). No local PostgreSQL was available, so no live migration was applied.

### Still owner-only

- Provision reachable PostgreSQL, set its URL as a protected variable, run `npm run db:migrate` there; real HTTPS origin; real SMTP profile + key + send test; verified principal/contact/social/legal facts and live-stream URL; Stripe stays inactive; any old-record transfer needs an explicit decision + backup.


## 2026-11-02 — Institutional website and CMS implementation

### Added

- Full multilingual AL-JAMEATUL QADRIYA public experience for Home, About, Teachers, Events, Gallery, Live, Donate and Contact.
- Ivory, emerald and gold editorial identity with restrained arch/geometric treatment, authentic supplied-campus WebP photography, responsive layouts and reduced-motion support.
- English, Urdu and Arabic content selection with correct document language/direction and localized programme/history structured data.
- Managed MySQL CMS schema and applied migration for content blocks, navigation, gallery/categories, teachers, events, contact messages, SMTP profiles/recipients/templates, donation records, integration configuration and audit logs. This is retained as the historical original database migration.
- Protected administrator sign-in/dashboard and operational CMS editors, gallery image upload endpoint, real dashboard metrics and message/status workflows.
- Idempotent verified-content seed: 12 content blocks, 11 navigation items, 7 gallery categories and 28 authentic campus images.
- Contact persistence, honeypot, durable per-email rate limit and SMTP notification/confirmation flow with encrypted passwords and priority-based safe failover.
- Donation information and administration records with a transparent Stripe-in-India block; no payment collection or card storage.
- Route manifest, raw HTML SEO documents, no-JavaScript public content, SEO regression tests, robots endpoint and canonical/sitemap support when a genuine public origin is supplied.
- Institutional SVG mark and platform `app.config.ts` logo metadata.

### Security and accessibility hardening

- Administrator-only routes/procedures, same-origin mutation checks, public integration DTO redaction, server-side image signature/size/MIME checks, SVG rejection, output-safe email variable interpolation and gallery category integrity validation.
- Skip link, responsive focus styles, meaningful image text, keyboard gallery preview and labelled administration dialog semantics with Escape dismissal.

### Verified

- Applied the initial CMS migration with `npm run db:push` before the PostgreSQL conversion.
- Passed the original site validation: `npm test` (3 files, 9 tests), `npm run check`, `npm run build`, health/route/SEO checks, public visual review, gallery lightbox review and unauthenticated admin login review.

## 2026-11-02 — PostgreSQL conversion for Pterodactyl

### Changed

- Replaced the runtime MySQL Drizzle schema/adapter with PostgreSQL (`postgres-js`), including PostgreSQL enum types, serial identifiers, timezone-aware timestamps, PostgreSQL conflict handling for user upserts, and `RETURNING id` for contact and SMTP inserts.
- Retained existing MySQL migration files as legacy history and created a separate PostgreSQL migration journal under `drizzle/postgres/`; `db:generate`, `db:migrate`, and `db:check` now target PostgreSQL.
- Added strict DSN protocol validation, `.env.example`, PostgreSQL/Pterodactyl setup instructions, and a regression test that prevents a MySQL URL being used with the PostgreSQL driver.

### Verified

- `npm run db:generate` and `npm run db:check` succeeded.
- The PostgreSQL migration applied to a disposable local PostgreSQL 16 database; app-level checks passed for seed/read operations, auth upsert and `updatedAt`, CMS timestamp updates, contact insert/`RETURNING`, and SMTP insert/`RETURNING`. Scratch database resources were removed after testing.
- `npm test` passed (4 files, 10 tests); `npm run check`, `npm run build`, and `git diff --check` passed.
- PostgreSQL conversion pushed to canonical `main` as `cb7fe51ce2c3b2459fb8322a86075091f17a8a80`; no production publish was performed.

## 2026-11-02 — Pterodactyl source transfer

- Uploaded 477 files (about 11 MiB staged) to the new remote directory `/alqadriya-project/` using the authorized SFTP key. Included the project source, public assets, docs, `.git`, `.env.example`, and the requested `.env`; its database/API/SMTP fields were blank, with `PORT=3000` as the initial default. Excluded `node_modules`, `dist`, transient logs/caches, backups, and real credentials. SFTP denied a `chmod` request; the remote `.env` is mode `0644` and must not receive secrets until permissions are secured. Use protected Pterodactyl variables instead.
- Verified remote checksums for `.env`, `.env.example`, `package.json`, `BUILD_STATE.md`, the PostgreSQL initial migration, `server/db.ts`, and a nested campus image; the remote `.git`, migration tree, and asset tree are present.
- This was file transfer only. No PostgreSQL URL has been configured, no target database migration was applied, existing MySQL records were not copied, and the Pterodactyl application was not built or started.

## Remaining configuration blockers

- Pterodactyl PostgreSQL service/URL, database migration application, Node startup/port configuration, and post-configuration runtime checks remain pending.
- Existing records from the previous database have not been copied; any transfer of CMS edits, identities, contact messages or SMTP records needs an approved data migration and source backup.
- Platform integration values or host-compatible replacements, OAuth callback/public origin, SMTP credentials/key, verified contact/social/legal facts, live URL and a principal portrait still require owner configuration.
- Stripe does not currently support charities or donations to them in India; checkout remains blocked.
