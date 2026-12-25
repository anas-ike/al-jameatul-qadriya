# AL-JAMEATUL QADRIYA — Website

**Knowledge is Light.**

Official website of **AL-JAMEATUL QADRIYA**, an Islamic educational
institution in Jaltolia, Siwan, Bihar, India — live at
[aljameatulqadriya.com](https://aljameatulqadriya.com).

Islamic education alongside primary schooling (through Class 8):
Dars-e-Nizami, Hifz-ul-Quran, Qira'at, Daur-e-Hifz and Islamic studies.
The institution's story began on 31 December 1990.

## Features

- **Trilingual public site** — English, Urdu and Arabic (RTL), with the
  golden-arch identity throughout.
- **Quran reader** (`/quran`) — all 114 surahs as a mushaf-style page or
  ayah-by-ayah cards, English (Saheeh International) and Urdu (Junagarhi)
  translations, word-by-word meanings with audio word highlighting, tafsir,
  bookmarks and last-read position. Audio streams from QuranicAudio
  (Mishari Al-Afasy). Data built from QUL (Quranic Universal Library)
  datasets into static JSON under `client/public/quran/`.
- **Prayer times & Islamic calendar** — visitor-local prayer card and
  upcoming Islamic dates (AlAdhan), with Gulf-timezone date handling.
- **Gallery** — centre-peak carousel of real campus photos, served via
  ImageKit CDN with local files as backup.
- **Donations** — bank transfer and UPI details with copy-to-clipboard rows
  and a UPI QR code.
- **Admin CMS** (`/admin`) — content blocks (trilingual), gallery, teachers,
  events, announcements, maintenance mode, contact messages, email/SMTP
  settings, users, diagnostics, audit log, and an **Alerts** tab where admin
  notifications live (never on public pages).
- **SEO** — per-page titles/descriptions, canonical URLs, crawler-visible
  fallback content, sitemap with 126 URLs (including all 114 surah pages),
  robots.txt, Open Graph tags.
- **Production hardening** — security headers including a tuned
  Content-Security-Policy, public pages that never 500 or stall on a slow
  database, boot-time cache warm-up.

## Tech stack

- React 19 + Vite (client), Express + tRPC (server), Drizzle ORM with
  PostgreSQL (`postgres-js` driver). No third-party platform, OAuth
  provider, or managed storage required.
- Self-hosted fonts (DM Sans, Amiri, Scheherazade New) plus Google Fonts
  (DM Serif Display, Noto Nastaliq Urdu).
- ImageKit CDN for images (optional; local files are the fallback).

## Getting started

```bash
npm install
cp .env.example .env   # fill in real values — see below
npm run db:migrate     # apply PostgreSQL migrations from drizzle/postgres/
npm run dev            # development server (honors PORT, default 3000)
```

Production:

```bash
npm run build          # builds dist/index.js and dist/public/
npm start              # serve
```

Checks:

```bash
npm run check          # TypeScript
npm test               # application tests
```

## Configuration

Configuration comes from a real `.env` file (never `.env.example`, which is
a template only) or platform environment variables, which win over `.env`.
See `.env.example` for the full list. Key values:

- `DATABASE_URL` (or `POSTGRES_DATABASE_URL`) — PostgreSQL connection string.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — the administrator account. There is no
  default password. If the password contains `#`, wrap it in double quotes
  in `.env`.
- `ADMIN_SESSION_SECRET` — session signing secret (also encrypts stored
  SMTP passwords unless `SMTP_ENCRYPTION_KEY` is set).
- `PUBLIC_SITE_URL` — canonical public origin.
- `IMAGEKIT_PRIVATE_KEY` / `IMAGEKIT_PUBLIC_KEY` / `IMAGEKIT_URL_ENDPOINT` /
  `IMAGEKIT_FOLDER` — optional ImageKit CDN. Note: ImageKit's upload API
  rejects folder names with spaces; use a hyphenated folder.

**Never commit a real `.env`.** It is gitignored.

## Project layout

- `client/` — React app (public pages, Quran reader, admin CMS).
- `server/` — Express + tRPC API, CMS logic, SEO rendering, ImageKit sync.
- `shared/` — shared types/constants.
- `drizzle/` — schema and PostgreSQL migrations.
- `scripts/` — data build scripts (e.g. `build-quran-data.mjs`).
- `project_prompt.md` — master build prompt describing the whole site.
- `CHANGELOG.md` — what changed, round by round.
- `DEPLOY_PTERODACTYL.md` — deployment notes for the Pterodactyl panel.

## Deployment

The live site runs on a Pterodactyl panel (Node 24): install runs
`npm install && npm run db:migrate && npm run build`, start runs
`npm start`. See `DEPLOY_PTERODACTYL.md`.
