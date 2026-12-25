CREATE TYPE "public"."contact_status" AS ENUM('new', 'read', 'archived');--> statement-breakpoint
CREATE TYPE "public"."delivery_status" AS ENUM('not_configured', 'queued', 'sent', 'failed');--> statement-breakpoint
CREATE TYPE "public"."donation_frequency" AS ENUM('one_time', 'monthly');--> statement-breakpoint
CREATE TYPE "public"."donation_status" AS ENUM('pending', 'succeeded', 'failed', 'cancelled', 'blocked');--> statement-breakpoint
CREATE TYPE "public"."integration_status" AS ENUM('not_configured', 'blocked', 'test', 'live', 'disabled');--> statement-breakpoint
CREATE TYPE "public"."navigation_area" AS ENUM('header', 'footer', 'important');--> statement-breakpoint
CREATE TYPE "public"."recipient_purpose" AS ENUM('contact', 'donation', 'general', 'admin');--> statement-breakpoint
CREATE TYPE "public"."smtp_connection_status" AS ENUM('unverified', 'verified', 'failed');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('user', 'admin');--> statement-breakpoint
CREATE TABLE "auditLogs" (
	"id" serial PRIMARY KEY NOT NULL,
	"actorUserId" integer,
	"action" varchar(180) NOT NULL,
	"entity" varchar(120) NOT NULL,
	"entityId" varchar(120),
	"details" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contactMessages" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(180) NOT NULL,
	"email" varchar(320) NOT NULL,
	"phone" varchar(64),
	"subject" varchar(240),
	"message" text NOT NULL,
	"status" "contact_status" DEFAULT 'new' NOT NULL,
	"deliveryStatus" "delivery_status" DEFAULT 'not_configured' NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contentBlocks" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" varchar(128) NOT NULL,
	"group" varchar(64) NOT NULL,
	"titleEn" text,
	"titleUr" text,
	"titleAr" text,
	"bodyEn" text,
	"bodyUr" text,
	"bodyAr" text,
	"data" text,
	"published" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contentBlocks_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "donations" (
	"id" serial PRIMARY KEY NOT NULL,
	"donorName" varchar(180),
	"donorEmail" varchar(320),
	"amountMinor" integer NOT NULL,
	"currency" varchar(8) NOT NULL,
	"frequency" "donation_frequency" DEFAULT 'one_time' NOT NULL,
	"provider" varchar(64) NOT NULL,
	"providerReference" varchar(320),
	"status" "donation_status" DEFAULT 'pending' NOT NULL,
	"verifiedAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "emailTemplates" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" varchar(128) NOT NULL,
	"subject" varchar(320) NOT NULL,
	"htmlBody" text NOT NULL,
	"plainTextBody" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "emailTemplates_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(160) NOT NULL,
	"titleEn" varchar(240) NOT NULL,
	"titleUr" varchar(320),
	"titleAr" varchar(320),
	"descriptionEn" text,
	"descriptionUr" text,
	"descriptionAr" text,
	"eventDate" timestamp with time zone,
	"eventTime" varchar(160),
	"locationEn" varchar(240),
	"locationUr" varchar(320),
	"locationAr" varchar(320),
	"coverImageUrl" varchar(1024),
	"galleryImageIds" text,
	"featured" boolean DEFAULT false NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "galleryCategories" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(96) NOT NULL,
	"nameEn" varchar(120) NOT NULL,
	"nameUr" varchar(180),
	"nameAr" varchar(180),
	"sortOrder" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "galleryCategories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "galleryImages" (
	"id" serial PRIMARY KEY NOT NULL,
	"categoryId" integer NOT NULL,
	"storageKey" varchar(512),
	"url" varchar(1024) NOT NULL,
	"titleEn" varchar(180),
	"titleUr" varchar(240),
	"titleAr" varchar(240),
	"captionEn" text,
	"captionUr" text,
	"captionAr" text,
	"altEn" varchar(360) NOT NULL,
	"altUr" varchar(420),
	"altAr" varchar(420),
	"width" integer,
	"height" integer,
	"sortOrder" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "integrationConfigs" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" varchar(128) NOT NULL,
	"provider" varchar(120) NOT NULL,
	"status" "integration_status" DEFAULT 'not_configured' NOT NULL,
	"publicConfig" text,
	"privateReference" varchar(180),
	"note" text,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "integrationConfigs_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "navigationItems" (
	"id" serial PRIMARY KEY NOT NULL,
	"area" "navigation_area" NOT NULL,
	"labelEn" varchar(120) NOT NULL,
	"labelUr" varchar(180),
	"labelAr" varchar(180),
	"href" varchar(512) NOT NULL,
	"external" boolean DEFAULT false NOT NULL,
	"sortOrder" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notificationRecipients" (
	"id" serial PRIMARY KEY NOT NULL,
	"purpose" "recipient_purpose" NOT NULL,
	"email" varchar(320) NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "smtpProfiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"profileName" varchar(180) NOT NULL,
	"host" varchar(240) NOT NULL,
	"port" integer NOT NULL,
	"secure" boolean DEFAULT true NOT NULL,
	"username" varchar(320),
	"credentialReference" varchar(180),
	"passwordEncrypted" text,
	"fromName" varchar(180) NOT NULL,
	"fromEmail" varchar(320) NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"isDefault" boolean DEFAULT false NOT NULL,
	"priority" integer DEFAULT 100 NOT NULL,
	"connectionStatus" "smtp_connection_status" DEFAULT 'unverified' NOT NULL,
	"lastTestedAt" timestamp with time zone,
	"lastTestMessage" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "teachers" (
	"id" serial PRIMARY KEY NOT NULL,
	"photoUrl" varchar(1024),
	"nameEn" varchar(180) NOT NULL,
	"nameUr" varchar(240),
	"nameAr" varchar(240),
	"designationEn" varchar(180),
	"designationUr" varchar(240),
	"designationAr" varchar(240),
	"qualificationEn" text,
	"qualificationUr" text,
	"qualificationAr" text,
	"subjectsEn" text,
	"subjectsUr" text,
	"subjectsAr" text,
	"biographyEn" text,
	"biographyUr" text,
	"biographyAr" text,
	"experienceEn" varchar(180),
	"sortOrder" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"openId" varchar(64) NOT NULL,
	"name" text,
	"email" varchar(320),
	"loginMethod" varchar(64),
	"role" "user_role" DEFAULT 'user' NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"lastSignedIn" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_openId_unique" UNIQUE("openId")
);
