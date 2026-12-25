CREATE TYPE "public"."announcement_display" AS ENUM('banner', 'popup');--> statement-breakpoint
CREATE TYPE "public"."announcement_target" AS ENUM('all', 'home', 'routes');--> statement-breakpoint
CREATE TABLE "announcements" (
	"id" serial PRIMARY KEY NOT NULL,
	"titleEn" varchar(240) NOT NULL,
	"titleUr" varchar(320),
	"titleAr" varchar(320),
	"bodyEn" text,
	"bodyUr" text,
	"bodyAr" text,
	"display" "announcement_display" DEFAULT 'banner' NOT NULL,
	"target" "announcement_target" DEFAULT 'all' NOT NULL,
	"targetRoutes" text,
	"startsAt" timestamp with time zone,
	"endsAt" timestamp with time zone,
	"active" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
