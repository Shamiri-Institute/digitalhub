CREATE TYPE "public"."parent_consent" AS ENUM('WRITTEN', 'PHONE_WITNESSED', 'NOT_YET', 'PARENT_MAY_HARM');--> statement-breakpoint
CREATE TYPE "public"."referral_closure_outcome" AS ENUM('CARE_COMPLETED', 'CONTINUING_CARE_PRIVATELY', 'REFERRED_ONWARD_ATTENDING', 'SEEN_SELF_NAVIGATING', 'FAMILY_DECLINED', 'STUDENT_LEFT_SCHOOL');--> statement-breakpoint
CREATE TYPE "public"."referral_event_audience" AS ENUM('ALL', 'CLINICAL');--> statement-breakpoint
CREATE TYPE "public"."referral_follow_up_type" AS ENUM('CHECK_IN', 'VISIT_DAY', 'DAY_30', 'DAY_90', 'CLOSING');--> statement-breakpoint
CREATE TYPE "public"."referral_service" AS ENUM('COUNSELLING', 'PSYCHIATRY_REVIEW', 'ADOLESCENT_CLINIC', 'GBV_POST_RAPE_CARE', 'SUBSTANCE_USE', 'NOT_SURE');--> statement-breakpoint
CREATE TYPE "public"."referral_urgency" AS ENUM('EMERGENCY', 'URGENT', 'PRIORITY', 'ROUTINE');--> statement-breakpoint
CREATE TYPE "public"."school_attendance" AS ENUM('YES', 'PARTLY', 'NO');--> statement-breakpoint
CREATE TYPE "public"."sha_status" AS ENUM('REGISTERED', 'NOT_REGISTERED', 'UNKNOWN');--> statement-breakpoint
CREATE TYPE "public"."teacher_referral_event_type" AS ENUM('CREATED', 'BRIEF_SENT', 'BRIEF_OPENED', 'CONFIRMED', 'CONSENT_RECORDED', 'SUBMITTED', 'INFO_REQUESTED', 'TEACHER_REPLIED', 'ACCEPTED', 'FACILITY_ASSIGNED', 'FACILITY_CHANGED', 'APPOINTMENT_SET', 'REBOOK_REQUESTED', 'STAGE_UPDATED', 'NOTE_ADDED', 'CONCERN_RAISED', 'SUPPORT_REQUESTED', 'SELF_NAVIGATION', 'CLOSED');--> statement-breakpoint
CREATE TYPE "public"."teacher_referral_origin" AS ENUM('TEACHER', 'CLINICAL_LEAD');--> statement-breakpoint
CREATE TYPE "public"."teacher_referral_status" AS ENUM('BRIEF_SENT', 'CONSENT_PENDING', 'SELF_NAVIGATING', 'SUBMITTED', 'INFO_NEEDED', 'ACCEPTED', 'FACILITY_ASSIGNED', 'APPOINTMENT_SET', 'DID_NOT_ATTEND', 'SEEN', 'IN_CARE', 'REFERRED_ONWARD', 'CARE_COMPLETED', 'CLOSED');--> statement-breakpoint
CREATE SEQUENCE "public"."teacher_referral_reference_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "teacher_referrals" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"reference" text DEFAULT ('SHR-' || substring('0000' || nextval('teacher_referral_reference_seq') from '0*([0-9]{5,})$')) NOT NULL,
	"origin" "teacher_referral_origin" NOT NULL,
	"entered_from_paper" boolean DEFAULT false NOT NULL,
	"school_id" varchar(255) NOT NULL,
	"student_id" varchar(255) NOT NULL,
	"boarding" boolean,
	"guardian_contact" text,
	"case_id" text,
	"clinical_lead_id" text,
	"urgency" "referral_urgency" NOT NULL,
	"service" "referral_service" NOT NULL,
	"signs" text[] DEFAULT '{}' NOT NULL,
	"concern_note" text,
	"asked_about_suicide" boolean,
	"abuse_concern" boolean,
	"reported_to_principal" boolean,
	"parent_may_harm" boolean,
	"sexual_assault_72h" boolean,
	"principal_approved" boolean,
	"student_assent" boolean,
	"parent_consent" "parent_consent",
	"consent_witness" text,
	"sha_status" "sha_status",
	"escort" text,
	"follow_up_date" date,
	"status" "teacher_referral_status" NOT NULL,
	"facility_id" text,
	"facility_how" text,
	"facility_contact_person" text,
	"appointment_at" timestamp with time zone,
	"appointment_with" text,
	"appointment_bring" text,
	"referred_onward_to" text,
	"info_request" text,
	"feedback_next_step" text,
	"feedback_school_support" text,
	"closure_outcome" "referral_closure_outcome",
	"self_nav_reason" text,
	"submitted_at" timestamp with time zone,
	"info_requested_at" timestamp with time zone,
	"paused_for" interval DEFAULT '0' NOT NULL,
	"first_seen_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"due_at" timestamp with time zone GENERATED ALWAYS AS (((submitted_at AT TIME ZONE 'UTC') + CASE urgency WHEN 'EMERGENCY' THEN interval '1 hour' WHEN 'URGENT' THEN interval '72 hours' WHEN 'PRIORITY' THEN interval '168 hours' ELSE interval '720 hours' END + paused_for) AT TIME ZONE 'UTC') STORED,
	CONSTRAINT "teacher_referrals_brief_origin_check" CHECK ("teacher_referrals"."origin" <> 'CLINICAL_LEAD' OR ("teacher_referrals"."case_id" IS NOT NULL AND "teacher_referrals"."clinical_lead_id" IS NOT NULL)),
	CONSTRAINT "teacher_referrals_consent_witness_check" CHECK ("teacher_referrals"."parent_consent" <> 'PHONE_WITNESSED' OR "teacher_referrals"."consent_witness" IS NOT NULL),
	CONSTRAINT "teacher_referrals_submitted_at_check" CHECK ("teacher_referrals"."status" NOT IN ('SUBMITTED', 'INFO_NEEDED', 'ACCEPTED', 'FACILITY_ASSIGNED', 'APPOINTMENT_SET', 'DID_NOT_ATTEND', 'SEEN', 'IN_CARE', 'REFERRED_ONWARD', 'CARE_COMPLETED') OR "teacher_referrals"."submitted_at" IS NOT NULL),
	CONSTRAINT "teacher_referrals_facility_id_check" CHECK ("teacher_referrals"."status" NOT IN ('FACILITY_ASSIGNED', 'APPOINTMENT_SET', 'DID_NOT_ATTEND', 'SEEN', 'IN_CARE', 'REFERRED_ONWARD', 'CARE_COMPLETED') OR "teacher_referrals"."facility_id" IS NOT NULL),
	CONSTRAINT "teacher_referrals_appointment_at_check" CHECK ("teacher_referrals"."status" <> 'APPOINTMENT_SET' OR "teacher_referrals"."appointment_at" IS NOT NULL),
	CONSTRAINT "teacher_referrals_first_seen_at_check" CHECK ("teacher_referrals"."status" NOT IN ('SEEN', 'IN_CARE', 'REFERRED_ONWARD', 'CARE_COMPLETED') OR "teacher_referrals"."first_seen_at" IS NOT NULL),
	CONSTRAINT "teacher_referrals_info_requested_at_check" CHECK (("teacher_referrals"."status" = 'INFO_NEEDED') = ("teacher_referrals"."info_requested_at" IS NOT NULL)),
	CONSTRAINT "teacher_referrals_paused_for_check" CHECK ("teacher_referrals"."paused_for" >= interval '0'),
	CONSTRAINT "teacher_referrals_closed_at_check" CHECK (("teacher_referrals"."status" = 'CLOSED') = ("teacher_referrals"."closed_at" IS NOT NULL)),
	CONSTRAINT "teacher_referrals_closure_outcome_check" CHECK ("teacher_referrals"."status" <> 'CLOSED' OR "teacher_referrals"."closure_outcome" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "teacher_referral_briefs" (
	"referral_id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"parent_script" text,
	"student_script" text,
	"warning_signs" text,
	"do_not_disclose" text,
	"practical_notes" text
);
--> statement-breakpoint
CREATE TABLE "teacher_referral_clinical_notes" (
	"referral_id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"note" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "teacher_referral_events" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"referral_id" text NOT NULL,
	"actor_role" "implementer_roles" NOT NULL,
	"actor_id" text NOT NULL,
	"type" "teacher_referral_event_type" NOT NULL,
	"audience" "referral_event_audience" NOT NULL,
	"from_status" "teacher_referral_status",
	"to_status" "teacher_referral_status",
	"payload" jsonb
);
--> statement-breakpoint
CREATE TABLE "teacher_referral_follow_ups" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"referral_id" text NOT NULL,
	"logged_by_teacher_id" text NOT NULL,
	"type" "referral_follow_up_type" NOT NULL,
	"follow_up_date" date NOT NULL,
	"still_in_care" boolean,
	"seen_at_facility" boolean,
	"school_attendance" "school_attendance",
	"student_rating" smallint,
	"note" text,
	"concern_raised" boolean DEFAULT false NOT NULL,
	CONSTRAINT "teacher_referral_follow_ups_student_rating_check" CHECK ("teacher_referral_follow_ups"."student_rating" BETWEEN 1 AND 5)
);
--> statement-breakpoint
ALTER TABLE "teacher_referrals" ADD CONSTRAINT "teacher_referrals_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "teacher_referrals" ADD CONSTRAINT "teacher_referrals_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "teacher_referrals" ADD CONSTRAINT "teacher_referrals_case_id_student_id_fkey" FOREIGN KEY ("case_id","student_id") REFERENCES "public"."clinical_screening_info"("id","student_id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "teacher_referrals" ADD CONSTRAINT "teacher_referrals_clinical_lead_id_fkey" FOREIGN KEY ("clinical_lead_id") REFERENCES "public"."clinical_leads"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "teacher_referrals" ADD CONSTRAINT "teacher_referrals_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "public"."referral_facilities"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "teacher_referral_briefs" ADD CONSTRAINT "teacher_referral_briefs_referral_id_fkey" FOREIGN KEY ("referral_id") REFERENCES "public"."teacher_referrals"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "teacher_referral_clinical_notes" ADD CONSTRAINT "teacher_referral_clinical_notes_referral_id_fkey" FOREIGN KEY ("referral_id") REFERENCES "public"."teacher_referrals"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "teacher_referral_events" ADD CONSTRAINT "teacher_referral_events_referral_id_fkey" FOREIGN KEY ("referral_id") REFERENCES "public"."teacher_referrals"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "teacher_referral_follow_ups" ADD CONSTRAINT "teacher_referral_follow_ups_referral_id_fkey" FOREIGN KEY ("referral_id") REFERENCES "public"."teacher_referrals"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "teacher_referral_follow_ups" ADD CONSTRAINT "teacher_referral_follow_ups_logged_by_teacher_id_fkey" FOREIGN KEY ("logged_by_teacher_id") REFERENCES "public"."teachers"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "teacher_referrals_reference_key" ON "teacher_referrals" USING btree ("reference");--> statement-breakpoint
CREATE INDEX "teacher_referrals_school_id_status_idx" ON "teacher_referrals" USING btree ("school_id","status");--> statement-breakpoint
CREATE INDEX "teacher_referrals_status_due_at_idx" ON "teacher_referrals" USING btree ("status","due_at");--> statement-breakpoint
CREATE INDEX "teacher_referrals_student_id_school_id_idx" ON "teacher_referrals" USING btree ("student_id","school_id");--> statement-breakpoint
CREATE INDEX "teacher_referrals_case_id_student_id_idx" ON "teacher_referrals" USING btree ("case_id","student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "teacher_referrals_case_id_open_key" ON "teacher_referrals" USING btree ("case_id") WHERE "teacher_referrals"."status" <> 'CLOSED';--> statement-breakpoint
CREATE INDEX "teacher_referrals_clinical_lead_id_idx" ON "teacher_referrals" USING btree ("clinical_lead_id");--> statement-breakpoint
CREATE INDEX "teacher_referrals_facility_id_idx" ON "teacher_referrals" USING btree ("facility_id");--> statement-breakpoint
CREATE INDEX "teacher_referral_events_referral_id_occurred_at_idx" ON "teacher_referral_events" USING btree ("referral_id","occurred_at");--> statement-breakpoint
CREATE INDEX "teacher_referral_follow_ups_referral_id_idx" ON "teacher_referral_follow_ups" USING btree ("referral_id");--> statement-breakpoint
CREATE INDEX "teacher_referral_follow_ups_logged_by_teacher_id_idx" ON "teacher_referral_follow_ups" USING btree ("logged_by_teacher_id");--> statement-breakpoint

-- Briefs, clinical notes and the timeline are never edited after insert. DELETE stays possible so a
-- referral can be removed whole (its rows cascade).
CREATE FUNCTION teacher_referral_rows_are_final() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION '% rows are never updated', TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER teacher_referral_briefs_final BEFORE UPDATE ON teacher_referral_briefs
FOR EACH ROW EXECUTE FUNCTION teacher_referral_rows_are_final();--> statement-breakpoint

CREATE TRIGGER teacher_referral_clinical_notes_final BEFORE UPDATE ON teacher_referral_clinical_notes
FOR EACH ROW EXECUTE FUNCTION teacher_referral_rows_are_final();--> statement-breakpoint

CREATE TRIGGER teacher_referral_events_final BEFORE UPDATE ON teacher_referral_events
FOR EACH ROW EXECUTE FUNCTION teacher_referral_rows_are_final();--> statement-breakpoint

-- A referral is made for a student at its school, and while it is open the student stays there. A
-- foreign key cannot say "while open", so two triggers do. A closed referral is checked only when it
-- is written or its student or school changes, so it keeps its school after the student moves.
-- FOR SHARE makes a referral write wait for a move of the student in progress, and a move wait for
-- the referral write, so the second one sees what the first committed.
CREATE FUNCTION teacher_referral_student_at_school() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status <> 'CLOSED'
    OR NEW.student_id IS DISTINCT FROM OLD.student_id
    OR NEW.school_id IS DISTINCT FROM OLD.school_id THEN
    PERFORM 1 FROM students WHERE id = NEW.student_id AND school_id = NEW.school_id FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'teacher_referrals: the student is not at the referral''s school'
        USING ERRCODE = 'restrict_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER teacher_referrals_student_at_school
BEFORE INSERT OR UPDATE OF student_id, school_id, status ON teacher_referrals
FOR EACH ROW EXECUTE FUNCTION teacher_referral_student_at_school();--> statement-breakpoint

CREATE FUNCTION student_with_open_referral_stays() RETURNS trigger AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM teacher_referrals WHERE student_id = OLD.id AND status <> 'CLOSED') THEN
    RAISE EXCEPTION 'students: a student with an open teacher referral stays at its school'
      USING ERRCODE = 'restrict_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER students_open_referral_stays BEFORE UPDATE OF school_id ON students
FOR EACH ROW WHEN (OLD.school_id IS DISTINCT FROM NEW.school_id)
EXECUTE FUNCTION student_with_open_referral_stays();
