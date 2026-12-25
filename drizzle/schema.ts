import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

const createdTimestamp = (name: string) => timestamp(name, { withTimezone: true, mode: "date" }).defaultNow().notNull();
const updatedTimestamp = (name: string) => timestamp(name, { withTimezone: true, mode: "date" }).defaultNow().$onUpdate(() => new Date()).notNull();

export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);
export const navigationAreaEnum = pgEnum("navigation_area", ["header", "footer", "important"]);
export const contactStatusEnum = pgEnum("contact_status", ["new", "read", "archived"]);
export const deliveryStatusEnum = pgEnum("delivery_status", ["not_configured", "queued", "sent", "failed"]);
export const smtpConnectionStatusEnum = pgEnum("smtp_connection_status", ["unverified", "verified", "failed"]);
export const recipientPurposeEnum = pgEnum("recipient_purpose", ["contact", "donation", "general", "admin"]);
export const donationFrequencyEnum = pgEnum("donation_frequency", ["one_time", "monthly"]);
export const donationStatusEnum = pgEnum("donation_status", ["pending", "succeeded", "failed", "cancelled", "blocked"]);
export const integrationStatusEnum = pgEnum("integration_status", ["not_configured", "blocked", "test", "live", "disabled"]);
export const announcementDisplayEnum = pgEnum("announcement_display", ["banner", "popup"]);
export const announcementTargetEnum = pgEnum("announcement_target", ["all", "home", "routes"]);

/** Application users (local admin account is env-based, see server/_core/auth.ts). */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: userRoleEnum("role").default("user").notNull(),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
  lastSignedIn: createdTimestamp("lastSignedIn"),
});

/** Localized content blocks and configuration, indexed by a stable CMS key. */
export const contentBlocks = pgTable("contentBlocks", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 128 }).notNull().unique(),
  group: varchar("group", { length: 64 }).notNull(),
  titleEn: text("titleEn"),
  titleUr: text("titleUr"),
  titleAr: text("titleAr"),
  bodyEn: text("bodyEn"),
  bodyUr: text("bodyUr"),
  bodyAr: text("bodyAr"),
  data: text("data"),
  published: boolean("published").default(true).notNull(),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
});

export const navigationItems = pgTable("navigationItems", {
  id: serial("id").primaryKey(),
  area: navigationAreaEnum("area").notNull(),
  labelEn: varchar("labelEn", { length: 120 }).notNull(),
  labelUr: varchar("labelUr", { length: 180 }),
  labelAr: varchar("labelAr", { length: 180 }),
  href: varchar("href", { length: 512 }).notNull(),
  external: boolean("external").default(false).notNull(),
  sortOrder: integer("sortOrder").default(0).notNull(),
  published: boolean("published").default(true).notNull(),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
});

export const galleryCategories = pgTable("galleryCategories", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 96 }).notNull().unique(),
  nameEn: varchar("nameEn", { length: 120 }).notNull(),
  nameUr: varchar("nameUr", { length: 180 }),
  nameAr: varchar("nameAr", { length: 180 }),
  sortOrder: integer("sortOrder").default(0).notNull(),
  published: boolean("published").default(true).notNull(),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
});

export const galleryImages = pgTable("galleryImages", {
  id: serial("id").primaryKey(),
  categoryId: integer("categoryId").notNull(),
  storageKey: varchar("storageKey", { length: 512 }),
  url: varchar("url", { length: 1024 }).notNull(),
  titleEn: varchar("titleEn", { length: 180 }),
  titleUr: varchar("titleUr", { length: 240 }),
  titleAr: varchar("titleAr", { length: 240 }),
  captionEn: text("captionEn"),
  captionUr: text("captionUr"),
  captionAr: text("captionAr"),
  altEn: varchar("altEn", { length: 360 }).notNull(),
  altUr: varchar("altUr", { length: 420 }),
  altAr: varchar("altAr", { length: 420 }),
  width: integer("width"),
  height: integer("height"),
  sortOrder: integer("sortOrder").default(0).notNull(),
  published: boolean("published").default(true).notNull(),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
});

export const teachers = pgTable("teachers", {
  id: serial("id").primaryKey(),
  photoUrl: varchar("photoUrl", { length: 1024 }),
  nameEn: varchar("nameEn", { length: 180 }).notNull(),
  nameUr: varchar("nameUr", { length: 240 }),
  nameAr: varchar("nameAr", { length: 240 }),
  designationEn: varchar("designationEn", { length: 180 }),
  designationUr: varchar("designationUr", { length: 240 }),
  designationAr: varchar("designationAr", { length: 240 }),
  qualificationEn: text("qualificationEn"),
  qualificationUr: text("qualificationUr"),
  qualificationAr: text("qualificationAr"),
  subjectsEn: text("subjectsEn"),
  subjectsUr: text("subjectsUr"),
  subjectsAr: text("subjectsAr"),
  biographyEn: text("biographyEn"),
  biographyUr: text("biographyUr"),
  biographyAr: text("biographyAr"),
  experienceEn: varchar("experienceEn", { length: 180 }),
  sortOrder: integer("sortOrder").default(0).notNull(),
  published: boolean("published").default(false).notNull(),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 160 }).notNull().unique(),
  titleEn: varchar("titleEn", { length: 240 }).notNull(),
  titleUr: varchar("titleUr", { length: 320 }),
  titleAr: varchar("titleAr", { length: 320 }),
  descriptionEn: text("descriptionEn"),
  descriptionUr: text("descriptionUr"),
  descriptionAr: text("descriptionAr"),
  eventDate: timestamp("eventDate", { withTimezone: true, mode: "date" }),
  eventTime: varchar("eventTime", { length: 160 }),
  locationEn: varchar("locationEn", { length: 240 }),
  locationUr: varchar("locationUr", { length: 320 }),
  locationAr: varchar("locationAr", { length: 320 }),
  coverImageUrl: varchar("coverImageUrl", { length: 1024 }),
  galleryImageIds: text("galleryImageIds"),
  featured: boolean("featured").default(false).notNull(),
  published: boolean("published").default(false).notNull(),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
});

export const contactMessages = pgTable("contactMessages", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  phone: varchar("phone", { length: 64 }),
  subject: varchar("subject", { length: 240 }),
  message: text("message").notNull(),
  status: contactStatusEnum("status").default("new").notNull(),
  deliveryStatus: deliveryStatusEnum("deliveryStatus").default("not_configured").notNull(),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
});

export const smtpProfiles = pgTable("smtpProfiles", {
  id: serial("id").primaryKey(),
  profileName: varchar("profileName", { length: 180 }).notNull(),
  host: varchar("host", { length: 240 }).notNull(),
  port: integer("port").notNull(),
  secure: boolean("secure").default(true).notNull(),
  username: varchar("username", { length: 320 }),
  credentialReference: varchar("credentialReference", { length: 180 }),
  passwordEncrypted: text("passwordEncrypted"),
  fromName: varchar("fromName", { length: 180 }).notNull(),
  fromEmail: varchar("fromEmail", { length: 320 }).notNull(),
  enabled: boolean("enabled").default(false).notNull(),
  isDefault: boolean("isDefault").default(false).notNull(),
  priority: integer("priority").default(100).notNull(),
  connectionStatus: smtpConnectionStatusEnum("connectionStatus").default("unverified").notNull(),
  lastTestedAt: timestamp("lastTestedAt", { withTimezone: true, mode: "date" }),
  lastTestMessage: text("lastTestMessage"),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
});

export const notificationRecipients = pgTable("notificationRecipients", {
  id: serial("id").primaryKey(),
  purpose: recipientPurposeEnum("purpose").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
});

export const emailTemplates = pgTable("emailTemplates", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 128 }).notNull().unique(),
  subject: varchar("subject", { length: 320 }).notNull(),
  htmlBody: text("htmlBody").notNull(),
  plainTextBody: text("plainTextBody").notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  updatedAt: updatedTimestamp("updatedAt"),
  createdAt: createdTimestamp("createdAt"),
});

export const donations = pgTable("donations", {
  id: serial("id").primaryKey(),
  donorName: varchar("donorName", { length: 180 }),
  donorEmail: varchar("donorEmail", { length: 320 }),
  amountMinor: integer("amountMinor").notNull(),
  currency: varchar("currency", { length: 8 }).notNull(),
  frequency: donationFrequencyEnum("frequency").default("one_time").notNull(),
  provider: varchar("provider", { length: 64 }).notNull(),
  providerReference: varchar("providerReference", { length: 320 }),
  status: donationStatusEnum("status").default("pending").notNull(),
  verifiedAt: timestamp("verifiedAt", { withTimezone: true, mode: "date" }),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
});

export const integrationConfigs = pgTable("integrationConfigs", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 128 }).notNull().unique(),
  provider: varchar("provider", { length: 120 }).notNull(),
  status: integrationStatusEnum("status").default("not_configured").notNull(),
  publicConfig: text("publicConfig"),
  privateReference: varchar("privateReference", { length: 180 }),
  note: text("note"),
  updatedAt: updatedTimestamp("updatedAt"),
  createdAt: createdTimestamp("createdAt"),
});

export const auditLogs = pgTable("auditLogs", {
  id: serial("id").primaryKey(),
  actorUserId: integer("actorUserId"),
  action: varchar("action", { length: 180 }).notNull(),
  entity: varchar("entity", { length: 120 }).notNull(),
  entityId: varchar("entityId", { length: 120 }),
  details: text("details"),
  createdAt: createdTimestamp("createdAt"),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type ContentBlock = typeof contentBlocks.$inferSelect;
export type GalleryCategory = typeof galleryCategories.$inferSelect;
export type GalleryImage = typeof galleryImages.$inferSelect;
export type Teacher = typeof teachers.$inferSelect;
export type Event = typeof events.$inferSelect;

/** Site announcements: banner or popup notices shown on public pages. */
export const announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  titleEn: varchar("titleEn", { length: 240 }).notNull(),
  titleUr: varchar("titleUr", { length: 320 }),
  titleAr: varchar("titleAr", { length: 320 }),
  bodyEn: text("bodyEn"),
  bodyUr: text("bodyUr"),
  bodyAr: text("bodyAr"),
  display: announcementDisplayEnum("display").default("banner").notNull(),
  target: announcementTargetEnum("target").default("all").notNull(),
  targetRoutes: text("targetRoutes"),
  startsAt: timestamp("startsAt", { withTimezone: true, mode: "date" }),
  endsAt: timestamp("endsAt", { withTimezone: true, mode: "date" }),
  active: boolean("active").default(true).notNull(),
  createdAt: createdTimestamp("createdAt"),
  updatedAt: updatedTimestamp("updatedAt"),
});

export type Announcement = typeof announcements.$inferSelect;
