import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { registerSeoRoutes, serveStatic, setupVite } from "./vite";
import { COOKIE_NAME } from "../../shared/const";
import { parseCookies, verifyAdminSession } from "./auth";
import { adminAccountConfigured } from "./auth";
import { UPLOADS_DIR } from "../storage";
import { storagePut } from "../storage";
import { imagekitConfigured, slugifyName, syncLocalImagesToCdn, uploadToImageKit } from "../imagekit";
import { auditLogs } from "../../drizzle/schema";
import { getDb } from "../db";
import { getClientIp, getLocalPrayerInfo } from "../localTime";
import { getPublicIntegrationConfig, getPublicSiteData } from "../cms";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const allowedMimes = new Map([
  ["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"], ["image/avif", "avif"],
]);

function hasValidImageSignature(body: Buffer, mime: string) {
  if (mime === "image/jpeg") return body.length > 3 && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff;
  if (mime === "image/png") return body.length > 8 && body.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === "image/webp") return body.length > 12 && body.subarray(0, 4).toString() === "RIFF" && body.subarray(8, 12).toString() === "WEBP";
  if (mime === "image/avif") return body.length > 12 && body.subarray(4, 8).toString() === "ftyp" && body.subarray(8, 12).toString().includes("avif");
  return false;
}

function trustedMutationRequest(req: express.Request) {
  // Browsers send sec-fetch-site for fetch/XHR. A cross-site page gets
  // "cross-site" here and is rejected. A same-origin request is trusted
  // even when a proxy or Pterodactyl port-forwarding makes the Host header
  // differ from the browser's Origin (that mismatch used to reject every
  // admin sign-in behind a proxy, and the plain-JSON 403 it returned was
  // not a tRPC response, so the client only reported
  // "Unable to transform response from server").
  const fetchSite = req.get("sec-fetch-site");
  if (fetchSite === "cross-site") return false;
  if (fetchSite === "same-origin" || fetchSite === "same-site" || fetchSite === "none") return true;
  // No sec-fetch-site (non-browser client): fall back to an origin check.
  const origin = req.get("origin");
  const host = req.get("x-forwarded-host") || req.get("host");
  if (!origin || !host) return false;
  try {
    if (new URL(origin).host === host) return true;
    const configuredOrigin = process.env.PUBLIC_SITE_URL?.replace(/\/$/, "");
    return Boolean(configuredOrigin && origin === configuredOrigin);
  } catch { return false; }
}

async function startServer() {
  const app = express();
  const server = createServer(app);

  app.disable("x-powered-by");
  // Baseline security headers. CSP is tuned to the origins the site really
  // loads (Google Fonts, ImageKit images, Quran audio CDN, YouTube-nocookie
  // live embed) and verified against the live pages after deploy.
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (process.env.NODE_ENV === "production") {
      res.setHeader("Content-Security-Policy", [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https://ik.imagekit.io",
        "media-src 'self' https://download.quranicaudio.com",
        "connect-src 'self'",
        "frame-src https://www.youtube-nocookie.com",
        "frame-ancestors 'self'",
        "base-uri 'self'",
        "form-action 'self'",
        "object-src 'none'",
      ].join("; "));
    }
    const proto = (req.get("x-forwarded-proto") || req.protocol || "").split(",")[0].trim().toLowerCase();
    if (proto === "https") res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    next();
  });
  // Canonical host: www permanently redirects to the apex domain.
  app.use((req, res, next) => {
    if (req.hostname === "www.aljameatulqadriya.com") {
      return res.redirect(301, `https://aljameatulqadriya.com${req.originalUrl}`);
    }
    next();
  });

  app.post("/api/admin/uploads", express.raw({ type: ["image/jpeg", "image/png", "image/webp", "image/avif"], limit: MAX_IMAGE_BYTES }), async (req, res) => {
    try {
      if (!trustedMutationRequest(req)) return res.status(403).json({ error: "A same-origin browser request is required." });
      const adminEmail = verifyAdminSession(parseCookies(req.headers.cookie)[COOKIE_NAME]);
      if (!adminEmail) return res.status(403).json({ error: "Administrator permission is required." });
      const mime = req.get("content-type")?.split(";")[0].trim().toLowerCase() || "";
      const extension = allowedMimes.get(mime);
      const body = req.body as Buffer | undefined;
      if (!extension || !body || !Buffer.isBuffer(body) || body.length === 0 || body.length > MAX_IMAGE_BYTES || !hasValidImageSignature(body, mime)) {
        return res.status(415).json({ error: "Upload a valid JPEG, PNG, WebP, or AVIF image up to 10 MB. SVG files are not accepted." });
      }
      // Local copy first (backup), then ImageKit CDN. The file name comes
      // from the caller's metadata hint (photo title / person's name).
      const slug = slugifyName(typeof req.query.name === "string" ? req.query.name : "", "photo");
      const fileName = `${slug}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
      const stored = await storagePut(`gallery/${new Date().getUTCFullYear()}/${fileName}`, body, mime);
      const cdn = await uploadToImageKit(body, fileName, mime);
      const db = await getDb();
      if (db) await db.insert(auditLogs).values({ actorUserId: 0, action: "gallery.uploaded", entity: "storageObject", entityId: stored.key, details: `MIME type: ${mime}; bytes: ${body.length}${cdn ? `; CDN: ${cdn.url}` : "; CDN: not configured or upload failed, local URL used"}` });
      return res.status(201).json({ key: stored.key, url: cdn?.url ?? stored.url, localUrl: stored.url, cdn: Boolean(cdn) });
    } catch (error) {
      console.error("[Upload] failed", error instanceof Error ? error.message : "unknown error");
      return res.status(500).json({ error: "The image could not be uploaded. Please try again." });
    }
  });

  // One-time (repeatable) migration of local images to the ImageKit CDN.
  app.post("/api/admin/sync-cdn", async (req, res) => {
    try {
      if (!trustedMutationRequest(req)) return res.status(403).json({ error: "A same-origin browser request is required." });
      const adminEmail = verifyAdminSession(parseCookies(req.headers.cookie)[COOKIE_NAME]);
      if (!adminEmail) return res.status(403).json({ error: "Administrator permission is required." });
      if (!imagekitConfigured()) return res.status(400).json({ configured: false, error: "ImageKit is not configured. Add IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT to the project .env, then restart." });
      const result = await syncLocalImagesToCdn();
      return res.json(result);
    } catch (error) {
      console.error("[ImageKit] sync failed", error instanceof Error ? error.message : "unknown error");
      return res.status(500).json({ error: "The CDN sync could not be completed. Please try again." });
    }
  });

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ limit: "1mb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/.well-known/security.txt", (_req, res) => res.type("text/plain").send([
    "Contact: https://aljameatulqadriya.com/contact",
    "Expires: 2027-12-26T00:00:00.000Z",
    "Preferred-Languages: en, ur, ar",
    "Canonical: https://aljameatulqadriya.com/.well-known/security.txt",
    "",
  ].join("\n")));
  app.get("/api/local-time", async (req, res) => {
    try {
      const integration = await getPublicIntegrationConfig("prayer.aladhan");
      let settings: unknown;
      try { settings = integration?.publicConfig ? JSON.parse(integration.publicConfig) : undefined; } catch { settings = undefined; }
      const info = await getLocalPrayerInfo(getClientIp(req), new Date(), fetch, integration?.status === "disabled" ? { enabled: false } : settings);
      return res.set("Cache-Control", "private, no-store").json(info);
    } catch (error) {
      console.error("[Local time] failed", error instanceof Error ? error.message : "unknown error");
      return res.status(503).json({ error: "Local prayer information is temporarily unavailable." });
    }
  });
  registerSeoRoutes(app);
  // Local uploads, served read-only from the uploads directory.
  app.use("/uploads", express.static(UPLOADS_DIR, { maxAge: "7d", index: false, dotfiles: "deny", setHeaders: res => res.setHeader("X-Content-Type-Options", "nosniff") }));
  app.use("/api/trpc", (req, res, next) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && !trustedMutationRequest(req)) {
      return res.status(403).json({ error: "Cross-site state-changing requests are not allowed." });
    }
    return next();
  });
  app.use("/api/trpc", createExpressMiddleware({ router: appRouter, createContext }));
  if (process.env.NODE_ENV === "development") await setupVite(app, server);
  else await serveStatic(app);

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => { console.log(`Server listening on port ${port}`); console.log(`[Admin auth] Admin account configured: ${adminAccountConfigured() ? "yes" : "NO - set ADMIN_EMAIL and ADMIN_PASSWORD in .env (not .env.example) or as Pterodactyl Variables, then restart"}`); });
  // Warm the public-data cache so the first visitor after a restart does not
  // pay the cold database cost.
  getPublicSiteData().catch(error => console.error("[warmup] public data:", error instanceof Error ? error.message : error));
}

startServer().catch(error => { console.error(error); process.exit(1); });
