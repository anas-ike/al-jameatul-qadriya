import express, { type Express } from "express";
import fs from "fs";
import { type Server } from "http";
import { nanoid } from "nanoid";
import path from "path";
import { createServer as createViteServer } from "vite";
import viteConfig from "../../vite.config";
import { getPublicSiteData } from "../cms";
import { publicRobots, publicSitemap, renderSeoDocument } from "../seo";

async function documentFor(pathname: string, template: string) {
  try {
    // Production site: a slow/unavailable database must never 500 or stall a
    // public page. If live data takes over 3s, serve the shell with default
    // SEO content; the app loads live data client-side.
    const data = await Promise.race([
      getPublicSiteData(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("public data timeout")), 3000)),
    ]);
    return renderSeoDocument(template, pathname, data);
  } catch (error) {
    console.error("[seo] document fallback:", error instanceof Error ? error.message : error);
    return renderSeoDocument(template, pathname, { content: [] });
  }
}

export function registerSeoRoutes(app: Express) {
  app.get("/robots.txt", async (_req, res) => {
    try { return res.type("text/plain").send(publicRobots(await getPublicSiteData())); }
    catch { return res.type("text/plain").send(publicRobots({ content: [] })); }
  });
  app.get("/sitemap.xml", async (_req, res) => {
    try {
      const sitemap = publicSitemap(await getPublicSiteData()) ?? publicSitemap({ content: [] });
      return res.type("application/xml").send(sitemap);
    } catch { return res.type("application/xml").send(publicSitemap({ content: [] })); }
  });
}

export async function setupVite(app: Express, server: Server) {
  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    server: { middlewareMode: true, hmr: { server }, allowedHosts: true as const },
    appType: "custom",
  });
  const renderHtmlRoute = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      const clientTemplate = path.resolve(import.meta.dirname, "../..", "client", "index.html");
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(`src="/src/main.tsx"`, `src="/src/main.tsx?v=${nanoid()}"`);
      const response = await documentFor(req.path, template);
      const page = await vite.transformIndexHtml(req.originalUrl, response.html);
      res.status(response.status).set({ "Content-Type": "text/html" }).end(page);
    } catch (error) {
      vite.ssrFixStacktrace(error as Error);
      next(error);
    }
  };
  app.use((req, res, next) => {
    if (req.method !== "GET" || path.extname(req.path) || req.path.startsWith("/@") || req.path.startsWith("/src/") || req.path.startsWith("/node_modules/")) return next();
    return renderHtmlRoute(req, res, next);
  });
  app.use(vite.middlewares);
}

export async function serveStatic(app: Express) {
  const distPath = process.env.NODE_ENV === "development" ? path.resolve(import.meta.dirname, "../..", "dist", "public") : path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) console.error("Could not find the build directory; run npm run build before production start.");
  app.use(express.static(distPath, { index: false }));
  app.use("*", async (req, res, next) => {
    try {
      const template = await fs.promises.readFile(path.resolve(distPath, "index.html"), "utf-8");
      const response = await documentFor(req.originalUrl.split("?")[0] || "/", template);
      res.status(response.status).type("html").send(response.html);
    } catch (error) { next(error); }
  });
}
