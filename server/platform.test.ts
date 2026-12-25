import { afterEach, describe, expect, it, vi } from "vitest";
import { getSessionCookieOptions } from "./_core/cookies";
import { signAdminSession, verifyAdminSession } from "./_core/auth";
import { storageDelete, storagePut, UPLOADS_DIR } from "./storage";
import { COOKIE_NAME } from "../shared/const";
import fs from "node:fs";
import path from "node:path";

afterEach(() => { vi.unstubAllEnvs(); });

describe("local platform integration", () => {
  it("uses a same-site httpOnly session cookie", () => {
    expect(COOKIE_NAME).toBe("alqadriya_admin_session");
    expect(getSessionCookieOptions({ protocol: "http", headers: {} } as never)).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
  });

  it("signs and verifies a local admin session, and rejects a tampered token", () => {
    vi.stubEnv("ADMIN_EMAIL", "admin@example.org");
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-only-session-secret");
    const token = signAdminSession("admin@example.org");
    expect(verifyAdminSession(token)).toBe("admin@example.org");
    const tampered = token.slice(0, -2) + "xx";
    expect(verifyAdminSession(tampered)).toBeNull();
    expect(verifyAdminSession("not-a-token")).toBeNull();
  });

  it("stores uploads locally under /uploads/", async () => {
    const key = `test/${Date.now()}-local-upload.txt`;
    const stored = await storagePut(key, Buffer.from("hello uploads"), "text/plain");
    expect(stored.url).toBe(`/uploads/${key}`);
    expect(fs.existsSync(path.join(UPLOADS_DIR, key))).toBe(true);
    await storageDelete(key);
    expect(fs.existsSync(path.join(UPLOADS_DIR, key))).toBe(false);
  });
});
