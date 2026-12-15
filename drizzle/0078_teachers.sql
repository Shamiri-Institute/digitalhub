ALTER TYPE "public"."implementer_roles" ADD VALUE 'TEACHER';--> statement-breakpoint
CREATE TABLE "teachers" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"archived_at" timestamp with time zone,
	"implementer_id" varchar(255) NOT NULL,
	"school_id" varchar(255) NOT NULL,
	"teacher_name" text NOT NULL,
	"teacher_email" text NOT NULL,
	"cell_number" text,
	"title" text,
	"confidentiality_accepted_at" timestamp with time zone,
	"added_by_clinical_lead_id" text
);
--> statement-breakpoint
ALTER TABLE "teachers" ADD CONSTRAINT "teachers_implementer_id_fkey" FOREIGN KEY ("implementer_id") REFERENCES "public"."implementers"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "teachers" ADD CONSTRAINT "teachers_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "teachers" ADD CONSTRAINT "teachers_added_by_clinical_lead_id_fkey" FOREIGN KEY ("added_by_clinical_lead_id") REFERENCES "public"."clinical_leads"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "teachers_school_id_active_key" ON "teachers" USING btree ("school_id") WHERE "teachers"."archived_at" IS NULL;--> statement-breakpoint
CREATE INDEX "teachers_implementer_id_idx" ON "teachers" USING btree ("implementer_id");--> statement-breakpoint
CREATE INDEX "teachers_school_id_idx" ON "teachers" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "teachers_added_by_clinical_lead_id_idx" ON "teachers" USING btree ("added_by_clinical_lead_id");--> statement-breakpoint
-- The function from 0014 with a TEACHER branch. Postgres rejects a new enum value used in the
-- transaction that added it; plpgsql casts 'TEACHER' only when the function first runs, after commit.
CREATE OR REPLACE FUNCTION implementer_members_identifier_exists() RETURNS trigger AS $$
DECLARE
  membership implementer_members%ROWTYPE;
BEGIN
  SELECT * INTO membership FROM implementer_members WHERE id = NEW.id;
  IF NOT FOUND OR membership.identifier IS NULL OR (CASE membership.role
    WHEN 'ADMIN' THEN EXISTS (SELECT 1 FROM admin_users WHERE id = membership.identifier)
    WHEN 'HUB_COORDINATOR' THEN EXISTS (SELECT 1 FROM hub_coordinators WHERE id = membership.identifier)
    WHEN 'SUPERVISOR' THEN EXISTS (SELECT 1 FROM supervisors WHERE id = membership.identifier)
    WHEN 'FELLOW' THEN EXISTS (SELECT 1 FROM fellows WHERE id = membership.identifier)
    WHEN 'CLINICAL_LEAD' THEN EXISTS (SELECT 1 FROM clinical_leads WHERE id = membership.identifier)
    WHEN 'CLINICAL_TEAM' THEN EXISTS (SELECT 1 FROM clinical_teams WHERE id = membership.identifier)
    WHEN 'OPERATIONS' THEN EXISTS (SELECT 1 FROM ops_users WHERE id = membership.identifier)
    WHEN 'TEACHER' THEN EXISTS (SELECT 1 FROM teachers WHERE id = membership.identifier)
  END) THEN
    RETURN NULL;
  END IF;
  RAISE EXCEPTION 'implementer_members % points at % %, which does not exist',
    membership.id, membership.role, membership.identifier
    USING ERRCODE = 'foreign_key_violation';
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER teachers_keeps_memberships AFTER UPDATE OF id OR DELETE ON teachers
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION profile_keeps_memberships('TEACHER');
