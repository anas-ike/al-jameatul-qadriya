// Runtime values are read at use time. No third-party platform variables
// are required: the admin account and database are configured locally.
export const BUILD_TAG = "alqadriya-clean-2026-11-02";

export const ENV = {
  get databaseUrl() { return process.env.POSTGRES_DATABASE_URL ?? process.env.DATABASE_URL ?? ""; },
  get isProduction() { return process.env.NODE_ENV === "production"; },
  get publicSiteUrl() { return process.env.PUBLIC_SITE_URL ?? ""; },
  get adminEmail() { return process.env.ADMIN_EMAIL ?? ""; },
  get adminPassword() { return process.env.ADMIN_PASSWORD ?? ""; },
  get adminSessionSecret() { return process.env.ADMIN_SESSION_SECRET ?? ""; },
  get smtpEncryptionKey() { return process.env.SMTP_ENCRYPTION_KEY ?? ""; },
};
