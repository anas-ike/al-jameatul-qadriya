import fs from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { contentBlocks, galleryImages } from "../drizzle/schema";
import { getDb } from "./db";
import { UPLOADS_DIR } from "./storage";

/**
 * ImageKit CDN integration.
 *
 * Every admin upload is saved to the project files first (local backup) and
 * then uploaded to ImageKit; the site displays the CDN URL. When ImageKit is
 * not configured (no IMAGEKIT_PRIVATE_KEY in .env) or an upload fails, the
 * local /uploads URL is used instead so uploads never break.
 */

const PROJECT_ROOT = path.resolve(import.meta.dirname, "..");
const MAP_PATH = path.join(PROJECT_ROOT, "cdn-map.json");
const UPLOAD_ENDPOINT = "https://upload.imagekit.io/api/v1/files/upload";

export function imagekitConfigured(): boolean {
  return Boolean(process.env.IMAGEKIT_PRIVATE_KEY && process.env.IMAGEKIT_URL_ENDPOINT);
}

function imagekitFolder(): string {
  return process.env.IMAGEKIT_FOLDER || "/Al jameatul quadriya";
}

/** Turn a title/name into a safe file-name slug (metadata-based file names). */
export function slugifyName(input: string, fallback: string): string {
  const slug = input
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || fallback;
}

export type CdnUploadResult = { url: string; fileId: string };

/** Upload one file buffer to ImageKit. Returns null (never throws) on failure. */
export async function uploadToImageKit(body: Buffer, fileName: string, mime: string): Promise<CdnUploadResult | null> {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) return null;
  const configuredFolder = imagekitFolder();
  const attempt = async (folder: string): Promise<CdnUploadResult | null | "retry"> => {
    try {
      const form = new FormData();
      form.append("file", new Blob([new Uint8Array(body)], { type: mime }), fileName);
      form.append("fileName", fileName);
      form.append("folder", folder);
      form.append("useUniqueFileName", "false");
      const response = await fetch(UPLOAD_ENDPOINT, {
        method: "POST",
        headers: { Authorization: "Basic " + Buffer.from(privateKey + ":").toString("base64") },
        body: form,
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok) {
        const detail = (await response.text().catch(() => "")).slice(0, 300);
        console.error("[ImageKit] upload failed with status", response.status, "for", fileName, "folder", folder, detail);
        return response.status === 400 && folder.includes(" ") ? "retry" : null;
      }
      const data = (await response.json()) as { url?: string; fileId?: string };
      if (!data.url) {
        console.error("[ImageKit] upload response had no URL for", fileName);
        return null;
      }
      return { url: data.url, fileId: data.fileId ?? "" };
    } catch (error) {
      console.error("[ImageKit] upload error for", fileName, error instanceof Error ? error.message : "unknown error");
      return null;
    }
  };
  const first = await attempt(configuredFolder);
  if (first !== "retry") return first;
  // ImageKit's upload API allows only letters, digits, /, _ and - in folder
  // names, so a folder with spaces is rejected. Retry with hyphens.
  const hyphenated = configuredFolder.replace(/ /g, "-");
  console.error("[ImageKit] retrying with hyphenated folder", hyphenated);
  const second = await attempt(hyphenated);
  return second === "retry" ? null : second;
}

type CdnMap = Record<string, { url: string; size: number }>;

async function readCdnMap(): Promise<CdnMap> {
  try {
    return JSON.parse(await fs.readFile(MAP_PATH, "utf8")) as CdnMap;
  } catch {
    return {};
  }
}

async function writeCdnMap(map: CdnMap): Promise<void> {
  await fs.writeFile(MAP_PATH, JSON.stringify(map, null, 2), "utf8");
}

/** Directory that holds the built (or dev) static assets, e.g. dist/public. */
async function staticRoot(): Promise<string | null> {
  for (const candidate of [path.join(PROJECT_ROOT, "dist", "public"), path.join(PROJECT_ROOT, "client", "public")]) {
    try {
      await fs.access(path.join(candidate, "assets"));
      return candidate;
    } catch {
      // try next candidate
    }
  }
  return null;
}

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

export type CdnSyncResult = {
  configured: boolean;
  uploaded: string[];
  skipped: number;
  failed: string[];
  map: Record<string, string>;
};

/**
 * One-time (repeatable) migration: upload every local site image to ImageKit,
 * rewrite gallery database URLs to the CDN, and record the mapping in
 * cdn-map.json at the project root. Local originals stay in place as backup.
 * Files whose size matches the recorded map entry are skipped, so re-running
 * after replacing a file re-uploads only what changed.
 */
export async function syncLocalImagesToCdn(): Promise<CdnSyncResult> {
  const result: CdnSyncResult = { configured: imagekitConfigured(), uploaded: [], skipped: 0, failed: [], map: {} };
  if (!result.configured) return result;

  const map = await readCdnMap();
  const root = await staticRoot();

  type Target = { localPath: string; filePath: string; fileName: string; rowId?: number };
  const targets: Target[] = [];

  if (root) {
    for (const sub of ["gallery", "reference"]) {
      const dir = path.join(root, "assets", sub);
      let names: string[] = [];
      try {
        names = await fs.readdir(dir);
      } catch {
        names = [];
      }
      for (const name of names) {
        if (!MIME_BY_EXT[path.extname(name).toLowerCase()]) continue;
        targets.push({ localPath: `/assets/${sub}/${name}`, filePath: path.join(dir, name), fileName: name });
      }
    }
    const qrPath = path.join(root, "assets", "donation-upi-qr.png");
    try {
      await fs.access(qrPath);
      targets.push({ localPath: "/assets/donation-upi-qr.png", filePath: qrPath, fileName: "donation-upi-qr.png" });
    } catch {
      // QR not present; skip
    }
  }

  const db = await getDb();
  const rowIdsByPath = new Map<string, number[]>();
  if (db) {
    const rows = await db.select({ id: galleryImages.id, url: galleryImages.url, titleEn: galleryImages.titleEn, altEn: galleryImages.altEn }).from(galleryImages);
    for (const row of rows) {
      if (!row.url.startsWith("/assets/") && !row.url.startsWith("/uploads/")) continue;
      const ids = rowIdsByPath.get(row.url) ?? [];
      ids.push(row.id);
      rowIdsByPath.set(row.url, ids);
      const filePath = row.url.startsWith("/uploads/")
        ? path.join(UPLOADS_DIR, row.url.replace("/uploads/", ""))
        : root
          ? path.join(root, row.url)
          : null;
      if (!filePath) continue;
      const ext = path.extname(row.url).toLowerCase() || ".jpg";
      const fileName = slugifyName(row.titleEn || row.altEn || path.basename(row.url), path.basename(row.url, ext)) + ext;
      targets.push({ localPath: row.url, filePath, fileName, rowId: row.id });
    }
  }

  const seen = new Set<string>();
  for (const target of targets) {
    if (seen.has(target.localPath)) continue;
    seen.add(target.localPath);
    let body: Buffer;
    try {
      body = await fs.readFile(target.filePath);
    } catch {
      result.failed.push(target.localPath);
      continue;
    }
    const known = map[target.localPath];
    if (known && known.size === body.length) {
      result.skipped += 1;
      result.map[target.localPath] = known.url;
    } else {
      const mime = MIME_BY_EXT[path.extname(target.fileName).toLowerCase()] || "image/jpeg";
      const uploaded = await uploadToImageKit(body, target.fileName, mime);
      if (!uploaded) {
        result.failed.push(target.localPath);
        continue;
      }
      map[target.localPath] = { url: uploaded.url, size: body.length };
      result.map[target.localPath] = uploaded.url;
      result.uploaded.push(target.localPath);
    }
    if (db && target.rowId && result.map[target.localPath]) {
      await db.update(galleryImages).set({ url: result.map[target.localPath] }).where(eq(galleryImages.id, target.rowId));
    }
  }

  // Gallery rows whose URL matches a static file processed above were
  // deduped out of the loop; point them at the CDN now.
  if (db) {
    for (const [localPath, rowIds] of rowIdsByPath) {
      const cdnUrl = result.map[localPath];
      if (!cdnUrl) continue;
      for (const rowId of rowIds) {
        await db.update(galleryImages).set({ url: cdnUrl }).where(eq(galleryImages.id, rowId));
      }
    }
  }

  // Content blocks can carry image paths in their data JSON (facilities
  // image, principal fallback, SEO og:image); point those at the CDN too.
  if (db) {
    const blocks = await db.select({ id: contentBlocks.id, data: contentBlocks.data }).from(contentBlocks);
    for (const block of blocks) {
      if (!block.data) continue;
      let next = block.data;
      for (const [localPath, cdnUrl] of Object.entries(result.map)) {
        if (next.includes(localPath)) next = next.split(localPath).join(cdnUrl);
      }
      if (next !== block.data) {
        await db.update(contentBlocks).set({ data: next }).where(eq(contentBlocks.id, block.id));
      }
    }
  }

  await writeCdnMap(map);
  return result;
}
