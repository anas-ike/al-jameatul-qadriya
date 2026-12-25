import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { ENV } from "./env";

const SESSION_DAYS = 7;

let generatedSecret: string | null = null;
let warnedAboutGeneratedSecret = false;

/** Session secret from env, or a process-local random one (sessions then do
 *  not survive restarts). A generated secret is never written to disk. */
export function getSessionSecret(): string {
  const configured = ENV.adminSessionSecret;
  if (configured) return configured;
  if (!generatedSecret) generatedSecret = randomBytes(32).toString("hex");
  if (!warnedAboutGeneratedSecret) {
    warnedAboutGeneratedSecret = true;
    console.warn("[Admin auth] ADMIN_SESSION_SECRET is not set; using a process-local secret. Admin sessions will not survive a restart.");
  }
  return generatedSecret;
}

function hashSecret(value: string) {
  return createHash("sha256").update(value).digest();
}

/** Constant-time comparison of two strings via their SHA-256 digests, so
 *  differing lengths do not leak through an early return. */
export function secretsEqual(a: string, b: string): boolean {
  const da = hashSecret(a);
  const db = hashSecret(b);
  return timingSafeEqual(da, db);
}

export function adminAccountConfigured(): boolean {
  return Boolean(ENV.adminEmail && ENV.adminPassword);
}

/** Verify an env-based admin email + password pair. Passwords are never
 *  logged, and a missing account is reported the same way as a wrong one. */
export function verifyAdminCredentials(email: string, password: string): boolean {
  if (!adminAccountConfigured()) return false;
  const emailOk = secretsEqual(email.trim().toLowerCase(), ENV.adminEmail.trim().toLowerCase());
  const passwordOk = secretsEqual(password, ENV.adminPassword);
  return emailOk && passwordOk;
}

export function signAdminSession(email: string): string {
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = `${email}\n${expiresAt}`;
  const signature = createHmac("sha256", getSessionSecret()).update(payload).digest("hex");
  return Buffer.from(`${payload}\n${signature}`, "utf8").toString("base64url");
}

/** Returns the admin email for a valid, unexpired session token, else null. */
export function verifyAdminSession(token: string | undefined | null): string | null {
  if (!token) return null;
  let decoded: string;
  try {
    decoded = Buffer.from(token, "base64url").toString("utf8");
  } catch {
    return null;
  }
  const parts = decoded.split("\n");
  if (parts.length !== 3) return null;
  const [email, expiresRaw, signature] = parts as [string, string, string];
  const expiresAt = Number(expiresRaw);
  if (!email || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;
  const expected = createHmac("sha256", getSessionSecret()).update(`${email}\n${expiresRaw}`).digest("hex");
  if (signature.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  // The session is only valid for the configured env admin account.
  if (!ENV.adminEmail || email.trim().toLowerCase() !== ENV.adminEmail.trim().toLowerCase()) return null;
  return email;
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const pair of header.split(";")) {
    const index = pair.indexOf("=");
    if (index <= 0) continue;
    const name = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();
    if (name && !(name in out)) out[name] = decodeURIComponent(value);
  }
  return out;
}
