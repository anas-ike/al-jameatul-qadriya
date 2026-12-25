# Pterodactyl / PostgreSQL deployment notes

This project runs on PostgreSQL only (Drizzle ORM, `postgres-js` driver) with
a local admin account. No third-party OAuth, platform API, or managed
storage is required. SFTP transfers files only; a Pterodactyl Node.js server
must separately build and start the app, and a PostgreSQL database must be
provisioned and reachable from that server.

## Runtime setup

Use a Node.js 22 egg/container and configure its Startup command to run
`npm start` after dependencies have been installed. Set `PORT` to the
server allocation supplied by Pterodactyl; the app binds to `0.0.0.0`.

npm only — no global package-manager install is needed, which is what
failed before (the container user cannot write to `/usr/local/lib`, so a
global install crashed with exit 127 before the app ever started).

In the Pterodactyl panel, set:

- Install Command: `npm install && npm run build`
- Start Command: `npm start`

Or run the same three commands from the server console:

```sh
npm install
npm run build
npm start
```

After uploading a new zip, either click Reinstall (so the Install Command
runs again) or run `npm install && npm run build` in the console before
starting — otherwise the server will start the old build.

## Admin sign-in troubleshooting

If sign-in says "Email or password is incorrect", the account IS loaded
but the typed values do not match what the server loaded. Check, in order:

1. The file must be named exactly `.env` in the server root. Values left
   only in `.env.example` are never read — that file is a template.
2. Restart the server after changing `.env` or panel Variables; they are
   read once at startup. The console now prints
   "Admin account configured: yes/NO" at boot.
3. Panel Variables win over `.env`. If both exist with different values,
   sign in with the panel values.
4. In `.env`, a password containing `#` must be in double quotes, or
   dotenv cuts the value off at `#`. Panel Variables do not have this
   problem.
5. Email matching ignores case and surrounding spaces; the password must
   match exactly, with no extra spaces.

If sign-in instead says "The admin account is not configured", no
`ADMIN_EMAIL`/`ADMIN_PASSWORD` reached the server at all — see points 1–2.

## PostgreSQL

Provision a PostgreSQL database separately in Pterodactyl or with the
database provider. Obtain the connection URL from its own secure
configuration screen; do not paste it into chat. Add `DATABASE_URL` as a
protected Pterodactyl startup/environment variable, or use
`POSTGRES_DATABASE_URL` if the host reserves `DATABASE_URL`. The application
accepts only `postgres://` or `postgresql://` URLs and refuses any other
scheme. Once the URL is configured and accessible, apply the checked-in
PostgreSQL migrations once:

```sh
npm run db:migrate
```

If the server log shows `Failed query: select "id" from "contentBlocks"`,
the migrations have not been applied to this database yet — that one
missing step makes every public and admin page fail at the first seed
query. Run the command above once in the server console (if it says
`drizzle-kit` is not found, run `npm install` first, then migrate
again). The command is safe to re-run: already-applied migrations are
skipped. After it succeeds, just reload the page; no restart is needed
because the seed retries on the next request.

The active migration history is `drizzle/postgres/` (initial schema plus
the announcements table). Historical MySQL migrations are archived under
`docs/archive/mysql-migrations/` for reference only and must never be run
against PostgreSQL. A clean database is seeded with the verified default
CMS content on first app use. Existing records from any previous database
are not automatically copied; preserve the old database and arrange a
separately approved migration if those records need transfer. This rebuild
did not copy contact messages, users, or SMTP credentials.

## Environment

Use `.env.example` as the sanitized name/value template — it contains no
usable credentials. The actual `.env` file is ignored by Git. Prefer
Pterodactyl's protected variables for real secrets, and never put them in
Git or chat. Configure through protected settings:

- `PORT` — the Pterodactyl allocation (takes precedence over any placeholder).
- `DATABASE_URL` or `POSTGRES_DATABASE_URL` — PostgreSQL connection URL.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` — the local admin account. There is no
  default password; set both before first sign-in.
- `ADMIN_SESSION_SECRET` — signs admin session cookies; set a long random
  value so sessions survive restarts.
- `PUBLIC_SITE_URL` — real HTTPS public origin (canonical/sitemap output).
- `SMTP_ENCRYPTION_KEY` (optional) — required before saving SMTP passwords.

Uploads are stored locally under `server/uploads/` on the app server, so
back up that directory with the database if uploaded gallery images must
survive a reinstall. The public site works without a database (empty
content states), but admin and contact storage require PostgreSQL.

## Current limitations

- No PostgreSQL connection URL was supplied, so the migration has not been
  applied to a target database and no Pterodactyl runtime has been started.
- Existing records from a previous database have not been transferred. A
  clean PostgreSQL database is populated by the application's idempotent
  default seed.
- SMTP, live domain, principal portrait/contact facts, and Pterodactyl
  Startup configuration still require owner-provided values and live
  verification.
- Stripe donations remain intentionally unavailable (India charity/
  donation eligibility block); do not activate checkout.
