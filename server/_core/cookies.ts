import type { CookieOptions, Request } from "express";
import { ENV } from "./env";

export function getSessionCookieOptions(req: Request): CookieOptions {
  // Same-site local admin session: no cross-site embedding is needed, so
  // Lax is sufficient. Secure must follow the actual request, not the
  // environment: marking a cookie Secure in production while the site is
  // opened over plain HTTP (e.g. a Pterodactyl IP:port address) makes the
  // browser drop the session cookie, so sign-in can never stick.
  const header = typeof req.get === "function" ? req.get("x-forwarded-proto") : (req.headers?.["x-forwarded-proto"] as string | undefined);
  const forwardedProto = (Array.isArray(header) ? header[0] : header)?.split(",")[0]?.trim().toLowerCase();
  const secure = forwardedProto === "https" || req.protocol === "https";
  void ENV;
  return { httpOnly: true, path: "/", sameSite: "lax", secure };
}

export function getSessionCookieMaxAgeMs() {
  return 7 * 24 * 60 * 60 * 1000;
}
