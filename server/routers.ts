import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { adminAccountConfigured, signAdminSession, verifyAdminCredentials } from "./_core/auth";
import { getSessionCookieMaxAgeMs, getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { cmsActions, cmsInput } from "./cms";

// Failed admin sign-ins per email: 10 per 15 minutes, then refused until
// the window slides. Keyed by email (not IP) because the app sits behind
// proxies where the socket address is not the visitor; a successful
// sign-in clears the count. Trade-off: an attacker can lock the admin
// sign-in for up to 15 minutes, in exchange for capping password guessing.
const loginFailures = new Map<string, number[]>();
const LOGIN_MAX_FAILURES = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
function loginRateLimited(email: string): boolean {
  const now = Date.now();
  const recent = (loginFailures.get(email) || []).filter(t => now - t < LOGIN_WINDOW_MS);
  loginFailures.set(email, recent);
  return recent.length >= LOGIN_MAX_FAILURES;
}
function recordLoginFailure(email: string) {
  const list = loginFailures.get(email) || [];
  list.push(Date.now());
  loginFailures.set(email, list);
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    login: publicProcedure.input(z.object({ email: z.string().trim().email().max(320), password: z.string().min(1).max(4096) })).mutation(({ input, ctx }) => {
      if (!adminAccountConfigured()) {
        throw new TRPCError({ code: "FORBIDDEN", message: "The admin account is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD in the server environment." });
      }
      const emailKey = input.email.trim().toLowerCase();
      if (loginRateLimited(emailKey)) {
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Too many sign-in attempts. Please try again in a few minutes." });
      }
      if (!verifyAdminCredentials(input.email, input.password)) {
        recordLoginFailure(emailKey);
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Email or password is incorrect." });
      }
      loginFailures.delete(emailKey);
      const email = emailKey;
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, signAdminSession(email), { ...cookieOptions, maxAge: getSessionCookieMaxAgeMs() });
      return { success: true, user: { email, role: "admin" as const } } as const;
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  cms: router({
    publicSite: publicProcedure.query(() => cmsActions.getPublicSiteData()),
    submitContact: publicProcedure.input(cmsInput.contactInput).mutation(({ input }) => cmsActions.submitContactMessage(input)),
    admin: router({
      dashboard: adminProcedure.query(() => cmsActions.dashboardData()),
      list: adminProcedure.input(cmsInput.adminEntity).query(({ input }) => cmsActions.listAdmin(input)),
      saveContent: adminProcedure.input(cmsInput.contentInput).mutation(({ input, ctx }) => cmsActions.saveContent(input, ctx.user.id)),
      saveNavigation: adminProcedure.input(cmsInput.navigationInput).mutation(({ input, ctx }) => cmsActions.saveNavigation(input, ctx.user.id)),
      saveCategory: adminProcedure.input(cmsInput.categoryInput).mutation(({ input, ctx }) => cmsActions.saveCategory(input, ctx.user.id)),
      saveImage: adminProcedure.input(cmsInput.imageInput).mutation(({ input, ctx }) => cmsActions.saveImage(input, ctx.user.id)),
      saveTeacher: adminProcedure.input(cmsInput.teacherInput).mutation(({ input, ctx }) => cmsActions.saveTeacher(input, ctx.user.id)),
      saveEvent: adminProcedure.input(cmsInput.eventInput).mutation(({ input, ctx }) => cmsActions.saveEvent(input, ctx.user.id)),
      saveSmtp: adminProcedure.input(cmsInput.smtpInput).mutation(({ input, ctx }) => cmsActions.saveSmtp(input, ctx.user.id)),
      saveRecipient: adminProcedure.input(cmsInput.recipientInput).mutation(({ input, ctx }) => cmsActions.saveRecipient(input, ctx.user.id)),
      saveTemplate: adminProcedure.input(cmsInput.emailTemplateInput).mutation(({ input, ctx }) => cmsActions.saveTemplate(input, ctx.user.id)),
      saveIntegration: adminProcedure.input(cmsInput.integrationInput).mutation(({ input, ctx }) => cmsActions.saveIntegration(input, ctx.user.id)),
      updateMessageStatus: adminProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["new", "read", "archived"]) })).mutation(({ input, ctx }) => cmsActions.updateMessageStatus(input.id, input.status, ctx.user.id)),
      testSmtp: adminProcedure.input(z.object({ profileId: z.number().int().positive(), recipient: z.string().email() })).mutation(({ input, ctx }) => cmsActions.testSmtp(input.profileId, input.recipient, ctx.user.id)),
      remove: adminProcedure.input(z.object({ entity: cmsInput.adminEntity, id: z.number().int().positive() })).mutation(({ input, ctx }) => cmsActions.remove(input.entity, input.id, ctx.user.id)),
      saveAnnouncement: adminProcedure.input(cmsInput.announcementInput).mutation(({ input, ctx }) => cmsActions.saveAnnouncement(input, ctx.user.id)),
      maintenance: adminProcedure.query(() => cmsActions.getMaintenance()),
      setMaintenance: adminProcedure.input(cmsInput.maintenanceInput).mutation(({ input, ctx }) => cmsActions.setMaintenance(input, ctx.user.id)),
      updateUserRole: adminProcedure.input(cmsInput.userRoleInput).mutation(({ input, ctx }) => cmsActions.updateUserRole(input, ctx.user.id)),
      deleteUser: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input, ctx }) => cmsActions.deleteUser(input.id, ctx.user.id)),
      diagnostics: adminProcedure.query(() => cmsActions.diagnostics()),
      alerts: adminProcedure.query(() => cmsActions.alerts()),
    }),
  }),
});

export type AppRouter = typeof appRouter;
