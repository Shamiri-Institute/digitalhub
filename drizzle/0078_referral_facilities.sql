CREATE TYPE "public"."facility_ownership" AS ENUM('PUBLIC', 'FAITH_BASED', 'PRIVATE');--> statement-breakpoint
CREATE TYPE "public"."facility_service" AS ENUM('COUNSELLING', 'PSYCHIATRY', 'ADOLESCENT_CLINIC', 'GBV_POST_RAPE_CARE', 'SUBSTANCE_USE');--> statement-breakpoint
CREATE TABLE "referral_facilities" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"archived_at" timestamp with time zone,
	"hub_id" varchar(255) NOT NULL,
	"name" text NOT NULL,
	"county" text,
	"sub_county" text,
	"level" smallint,
	"ownership" "facility_ownership" NOT NULL,
	"address" text,
	"hours" text,
	"services" "facility_service"[] DEFAULT '{}' NOT NULL,
	"mental_health_contact_name" text NOT NULL,
	"mental_health_contact_phone" text NOT NULL,
	"mental_health_contact_email" text,
	"handles_emergencies" boolean DEFAULT false NOT NULL,
	"emergency_phone" text,
	CONSTRAINT "referral_facilities_level_check" CHECK ("referral_facilities"."level" BETWEEN 2 AND 6),
	CONSTRAINT "referral_facilities_emergency_phone_check" CHECK (NOT "referral_facilities"."handles_emergencies" OR "referral_facilities"."emergency_phone" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "referral_facilities" ADD CONSTRAINT "referral_facilities_hub_id_fkey" FOREIGN KEY ("hub_id") REFERENCES "public"."hubs"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "referral_facilities_hub_id_idx" ON "referral_facilities" USING btree ("hub_id") WHERE "referral_facilities"."archived_at" IS NULL;