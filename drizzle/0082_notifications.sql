SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TABLE "implementer_members" ADD CONSTRAINT "implementer_members_id_user_id_key" UNIQUE("id","user_id");--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" text PRIMARY KEY NOT NULL,
	"recipient_id" varchar(255) NOT NULL,
	"recipient_membership_id" integer,
	"actor_id" varchar(255),
	"subject_type" varchar(64) NOT NULL,
	"subject_id" text,
	"event" varchar(64) NOT NULL,
	"data" jsonb,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "created_by_membership_id" integer;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "holder_membership_id" integer;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_membership_id_fkey" FOREIGN KEY ("recipient_membership_id") REFERENCES "public"."implementer_members"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_membership_id_recipient_id_fkey" FOREIGN KEY ("recipient_membership_id","recipient_id") REFERENCES "public"."implementer_members"("id","user_id") ON DELETE no action ON UPDATE cascade DEFERRABLE INITIALLY DEFERRED;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "notifications_recipient_id_created_at_idx" ON "notifications" USING btree ("recipient_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_recipient_id_created_at_unread_idx" ON "notifications" USING btree ("recipient_id","created_at") WHERE "notifications"."read_at" is null;--> statement-breakpoint
CREATE INDEX "notifications_recipient_id_subject_type_subject_id_idx" ON "notifications" USING btree ("recipient_id","subject_type","subject_id");--> statement-breakpoint
CREATE INDEX "notifications_recipient_membership_id_recipient_id_idx" ON "notifications" USING btree ("recipient_membership_id","recipient_id");--> statement-breakpoint
CREATE INDEX "notifications_actor_id_idx" ON "notifications" USING btree ("actor_id");--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_created_by_membership_id_fkey" FOREIGN KEY ("created_by_membership_id") REFERENCES "public"."implementer_members"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_holder_membership_id_fkey" FOREIGN KEY ("holder_membership_id") REFERENCES "public"."implementer_members"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "tickets_created_by_membership_id_idx" ON "tickets" USING btree ("created_by_membership_id");--> statement-breakpoint
CREATE INDEX "tickets_holder_membership_id_idx" ON "tickets" USING btree ("holder_membership_id");