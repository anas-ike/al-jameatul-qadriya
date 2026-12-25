import fs from "node:fs";
import path from "node:path";

// Local file storage for admin uploads. Files live under server/uploads/
// and are served by Express at /uploads/<key>. Nothing is sent to an
// external storage service.
export const UPLOADS_DIR = path.resolve(import.meta.dirname, "..", "uploads");

function safeKey(key: string): string {
  const cleaned = key.replace(/\\/g, "/").split("/").filter(part => part && part !== "." && part !== "..").join("/");
  if (!cleaned) throw new Error("Invalid storage key.");
  return cleaned;
}

export async function storagePut(key: string, body: Buffer, _mime: string): Promise<{ key: string; url: string }> {
  const cleaned = safeKey(key);
  const target = path.join(UPLOADS_DIR, cleaned);
  await fs.promises.mkdir(path.dirname(target), { recursive: true });
  await fs.promises.writeFile(target, body);
  return { key: cleaned, url: `/uploads/${cleaned}` };
}

export async function storageDelete(key: string): Promise<void> {
  const target = path.join(UPLOADS_DIR, safeKey(key));
  await fs.promises.rm(target, { force: true });
}
