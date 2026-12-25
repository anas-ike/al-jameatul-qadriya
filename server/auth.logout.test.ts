import { afterEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";

type CookieCall = {
  name: string;
  value?: unknown;
  options: Record<string, unknown>;
};

function createContext(): { ctx: TrpcContext; cookies: CookieCall[]; cleared: CookieCall[] } {
  const cookies: CookieCall[] = [];
  const cleared: CookieCall[] = [];
  const ctx: TrpcContext = {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      cookie: (name: string, value: unknown, options: Record<string, unknown>) => {
        cookies.push({ name, value, options });
      },
      clearCookie: (name: string, options: Record<string, unknown>) => {
        cleared.push({ name, options });
      },
    } as TrpcContext["res"],
  };
  return { ctx, cookies, cleared };
}

describe("local admin auth", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("signs in with the env admin account and sets a same-site httpOnly session cookie", async () => {
    vi.stubEnv("ADMIN_EMAIL", "admin@example.org");
    vi.stubEnv("ADMIN_PASSWORD", "test-only-password");
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-only-session-secret");
    const { ctx, cookies } = createContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.login({ email: "admin@example.org", password: "test-only-password" });
    expect(result.success).toBe(true);
    expect(cookies).toHaveLength(1);
    expect(cookies[0]?.name).toBe(COOKIE_NAME);
    expect(cookies[0]?.options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
    expect(typeof cookies[0]?.value).toBe("string");
  });

  it("rejects a wrong admin password without setting a cookie", async () => {
    vi.stubEnv("ADMIN_EMAIL", "admin@example.org");
    vi.stubEnv("ADMIN_PASSWORD", "test-only-password");
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-only-session-secret");
    const { ctx, cookies } = createContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.auth.login({ email: "admin@example.org", password: "wrong" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(cookies).toHaveLength(0);
  });

  it("clears the session cookie on logout and reports success", async () => {
    const { ctx, cleared } = createContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result).toEqual({ success: true });
    expect(cleared).toHaveLength(1);
    expect(cleared[0]?.name).toBe(COOKIE_NAME);
    expect(cleared[0]?.options).toMatchObject({ maxAge: -1, httpOnly: true, sameSite: "lax", path: "/" });
  });
});
