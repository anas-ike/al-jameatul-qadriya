import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { COOKIE_NAME } from "../../shared/const";
import { parseCookies, verifyAdminSession } from "./auth";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

/** Local admin session only. A valid session cookie yields a synthetic
 *  admin user (id 0, no database row): the env account is the admin account,
 *  and admin access never requires a third-party user record. */
export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;
  try {
    const cookies = parseCookies(opts.req.headers.cookie);
    const email = verifyAdminSession(cookies[COOKIE_NAME]);
    if (email) {
      const now = new Date();
      user = {
        id: 0,
        openId: `local-admin:${email}`,
        name: "Administrator",
        email,
        loginMethod: "local",
        role: "admin",
        createdAt: now,
        updatedAt: now,
        lastSignedIn: now,
      };
    }
  } catch {
    user = null;
  }
  return { req: opts.req, res: opts.res, user };
}
