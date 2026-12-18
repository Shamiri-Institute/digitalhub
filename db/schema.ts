import { sql } from "drizzle-orm";

import { json, jsonb } from "#/db/json";
import { objectId } from "#/lib/crypto";
import type { SurveyForm } from "#/lib/survey/form";
import type { Layout } from "#/lib/survey/layout";
import type { FailedPage, FieldReadDetail, ReadPage } from "#/lib/survey/scan-wire";
import { MAX_COPIES_PER_FILE } from "#/lib/survey/serial";
import type { TranscriptGap, TranscriptSegment } from "#/lib/transcription/transcribe";
import {
  bigserial,
  boolean,
  check,
  date,
  doublePrecision,
  foreignKey,
  index,
  integer,
  interval,
  pgEnum,
  pgSequence,
  pgTable,
  primaryKey,
  real,
  serial,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

import {
  AdaptationType,
  AdminTeam,
  ApprovalStatus,
  FacilityOwnership,
  FacilityService,
  FollowUpPlanOptions,
  GroupType,
  ImplementerRole,
  ParentConsent,
  QuestionnaireType,
  ReferralClosureOutcome,
  ReferralEventAudience,
  ReferralFollowUpType,
  ReferralService,
  ReferralUrgency,
  RecordingProcessingStatus,
  RiskNotCompletedReason,
  RiskScreenOutcome,
  SCAN_REJECTIONS_NAMING_A_PAGE,
  SchoolAttendance,
  SessionStatus,
  ShaStatus,
  SupervisorHandoffStatus,
  SupportType,
  SurveyAnswerReadStatus,
  SurveyAnswerReviewStatus,
  SurveyAnswerSource,
  SurveyAuditActor,
  SurveyFieldKind,
  SurveyPrintStatus,
  SurveyQuestionnaireStatus,
  SurveyScanPageStatus,
  SurveyScanRejection,
  SurveyStatus,
  SurveyUploadStatus,
  SurveyVersionPrefill,
  SurveyVersionStatus,
  TeacherReferralEventType,
  TeacherReferralOrigin,
  TeacherReferralStatus,
  TicketCategory,
  TicketEventKind,
  TicketPriorityLevel,
  TicketStatus,
  TranscriptionStatus,
  FidelityRatingStatus,
  TriageActionTaken,
  caseStatusOptions,
  referralStatusOptions,
  riskStatusOptions,
  sessionTypes,
  enumValues,
} from "./enums";

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue | undefined };
export const followUpPlanOptionsEnum = pgEnum(
  "FollowUpPlanOptions",
  enumValues(FollowUpPlanOptions),
);
export const groupTypeEnum = pgEnum("GroupType", enumValues(GroupType));
export const sessionStatusEnum = pgEnum("SessionStatus", enumValues(SessionStatus));
export const adaptationTypeEnum = pgEnum("adaptation_types", enumValues(AdaptationType));
export const adminTeamEnum = pgEnum("admin_team", enumValues(AdminTeam));
export const approvalStatusEnum = pgEnum("approval_status", enumValues(ApprovalStatus));
export const caseStatusOptionsEnum = pgEnum("caseStatusOptions", enumValues(caseStatusOptions));
export const implementerRoleEnum = pgEnum("implementer_roles", enumValues(ImplementerRole));
export const questionnaireTypeEnum = pgEnum("questionnaire_types", enumValues(QuestionnaireType));
export const recordingProcessingStatusEnum = pgEnum(
  "recording_processing_status",
  enumValues(RecordingProcessingStatus),
);
export const transcriptionStatusEnum = pgEnum(
  "transcription_status",
  enumValues(TranscriptionStatus),
);
export const fidelityRatingStatusEnum = pgEnum(
  "fidelity_rating_status",
  enumValues(FidelityRatingStatus),
);
export const referralStatusOptionsEnum = pgEnum(
  "referralStatusOptions",
  enumValues(referralStatusOptions),
);
export const riskStatusOptionsEnum = pgEnum("riskStatusOptions", enumValues(riskStatusOptions));
export const riskNotCompletedReasonEnum = pgEnum(
  "risk_not_completed_reasons",
  enumValues(RiskNotCompletedReason),
);
export const riskScreenOutcomeEnum = pgEnum("risk_screen_outcomes", enumValues(RiskScreenOutcome));
export const sessionTypesEnum = pgEnum("session_types", enumValues(sessionTypes));
export const supervisorHandoffStatusEnum = pgEnum(
  "supervisor_handoff_statuses",
  enumValues(SupervisorHandoffStatus),
);
export const supportTypeEnum = pgEnum("support_types", enumValues(SupportType));
export const ticketCategoryEnum = pgEnum("ticket_category", enumValues(TicketCategory));
export const ticketPriorityLevelEnum = pgEnum(
  "ticket_priority_level",
  enumValues(TicketPriorityLevel),
);
export const ticketStatusEnum = pgEnum("ticket_status", enumValues(TicketStatus));
export const ticketEventKindEnum = pgEnum("ticket_event_kind", enumValues(TicketEventKind));
export const triageActionTakenEnum = pgEnum("triage_action_taken", enumValues(TriageActionTaken));
export const surveyStatusEnum = pgEnum("survey_status", enumValues(SurveyStatus));
export const surveyVersionStatusEnum = pgEnum(
  "survey_version_status",
  enumValues(SurveyVersionStatus),
);
export const surveyVersionPrefillEnum = pgEnum(
  "survey_version_prefill",
  enumValues(SurveyVersionPrefill),
);
export const surveyAuditActorEnum = pgEnum("survey_audit_actor", enumValues(SurveyAuditActor));
export const surveyPrintStatusEnum = pgEnum("survey_print_status", enumValues(SurveyPrintStatus));
export const surveyUploadStatusEnum = pgEnum(
  "survey_upload_status",
  enumValues(SurveyUploadStatus),
);
export const surveyQuestionnaireStatusEnum = pgEnum(
  "survey_questionnaire_status",
  enumValues(SurveyQuestionnaireStatus),
);
export const surveyFieldKindEnum = pgEnum("survey_field_kind", enumValues(SurveyFieldKind));
export const surveyScanPageStatusEnum = pgEnum(
  "survey_scan_page_status",
  enumValues(SurveyScanPageStatus),
);
export const surveyAnswerSourceEnum = pgEnum(
  "survey_answer_source",
  enumValues(SurveyAnswerSource),
);
export const surveyAnswerReviewStatusEnum = pgEnum(
  "survey_answer_review_status",
  enumValues(SurveyAnswerReviewStatus),
);
export const surveyAnswerReadStatusEnum = pgEnum(
  "survey_answer_read_status",
  enumValues(SurveyAnswerReadStatus),
);
export const surveyScanRejectionEnum = pgEnum(
  "survey_scan_rejection",
  enumValues(SurveyScanRejection),
);
export const facilityOwnershipEnum = pgEnum("facility_ownership", enumValues(FacilityOwnership));
export const facilityServiceEnum = pgEnum("facility_service", enumValues(FacilityService));
export const teacherReferralStatusEnum = pgEnum(
  "teacher_referral_status",
  enumValues(TeacherReferralStatus),
);
export const teacherReferralOriginEnum = pgEnum(
  "teacher_referral_origin",
  enumValues(TeacherReferralOrigin),
);
export const referralUrgencyEnum = pgEnum("referral_urgency", enumValues(ReferralUrgency));
export const referralServiceEnum = pgEnum("referral_service", enumValues(ReferralService));
export const parentConsentEnum = pgEnum("parent_consent", enumValues(ParentConsent));
export const shaStatusEnum = pgEnum("sha_status", enumValues(ShaStatus));
export const referralClosureOutcomeEnum = pgEnum(
  "referral_closure_outcome",
  enumValues(ReferralClosureOutcome),
);
export const teacherReferralEventTypeEnum = pgEnum(
  "teacher_referral_event_type",
  enumValues(TeacherReferralEventType),
);
export const referralEventAudienceEnum = pgEnum(
  "referral_event_audience",
  enumValues(ReferralEventAudience),
);
export const referralFollowUpTypeEnum = pgEnum(
  "referral_follow_up_type",
  enumValues(ReferralFollowUpType),
);
export const schoolAttendanceEnum = pgEnum("school_attendance", enumValues(SchoolAttendance));

export const verification = pgTable(
  "verifications",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("verification")),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp("expires_at", { precision: 3, mode: "date" }).notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

export const rateLimit = pgTable(
  "rate_limits",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("ratelimit")),
    key: text().notNull(),
    count: integer().notNull(),
    lastRequest: doublePrecision("last_request").notNull(),
  },
  (table) => [uniqueIndex("rate_limits_key_key").on(table.key)],
);

export const account = pgTable(
  "accounts",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("account")),
    userId: text("user_id").notNull(),
    providerId: text("provider_id").notNull(),
    accountId: text("account_id").notNull(),
    refreshToken: text("refresh_token"),
    accessToken: text("access_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { precision: 3, mode: "date" }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { precision: 3, mode: "date" }),
    scope: text(),
    idToken: text("id_token"),
    password: text(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    uniqueIndex("accounts_provider_id_account_id_key").on(table.providerId, table.accountId),
    index("accounts_user_id_idx").on(table.userId),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "accounts_user_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
);

export const session = pgTable(
  "sessions",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("authsession")),
    token: text().notNull(),
    userId: text("user_id").notNull(),
    expiresAt: timestamp("expires_at", { precision: 3, mode: "date" }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    uniqueIndex("sessions_token_key").on(table.token),
    index("sessions_user_id_idx").on(table.userId),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "sessions_user_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
);

/**
 * Each cookie choice of a signed-in user, kept as proof of consent. Rows are only added, so a
 * withdrawal is a new row. `givenAt` comes from the cookie and is earlier than `createdAt` for a
 * choice made before signing in.
 */
export const cookieConsent = pgTable(
  "cookie_consents",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("cookieconsent")),
    userId: text("user_id").notNull(),
    replay: boolean().notNull(),
    performance: boolean().notNull(),
    noticeVersion: integer("notice_version").notNull(),
    givenAt: timestamp("given_at", { precision: 3, mode: "date" }).notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    // The same choice reaches the server from every page load; it is kept once.
    uniqueIndex("cookie_consents_choice_key").on(
      table.userId,
      table.givenAt,
      table.noticeVersion,
      table.replay,
      table.performance,
    ),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "cookie_consents_user_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
);

export const implementer = pgTable(
  "implementers",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    visibleId: varchar("visible_id", { length: 100 }).notNull(),
    implementerName: text("implementer_name").notNull(),
    implementerType: text("implementer_type").notNull(),
    pointPersonName: text("point_person_name"),
    pointPersonPhone: text("point_person_phone"),
    pointPersonEmail: text("point_person_email"),
  },
  (table) => [
    // A constraint, not uniqueIndex(): student_outcomes.implementer_id references this column and
    // drizzle-kit creates foreign keys before indexes.
    unique("implementers_visible_id_key").on(table.visibleId),
  ],
);

export const interventionSessionRating = pgTable(
  "intervention_session_ratings",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    sessionId: varchar("session_id", { length: 255 }).notNull(),
    supervisorId: varchar("supervisor_id", { length: 255 }).notNull(),
    studentBehaviorRating: integer("student_behavior_rating"),
    adminSupportRating: integer("admin_support_rating"),
    workloadRating: integer("workload_rating"),
    challenges: text(),
    positiveHighlights: text("positive_highlights"),
    recommendations: text(),
    headcount: integer(),
  },
  (table) => [
    uniqueIndex("intervention_session_ratings_session_id_supervisor_id_key").using(
      "btree",
      table.sessionId,
      table.supervisorId,
    ),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [interventionSession.id],
      name: "intervention_session_ratings_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("intervention_session_ratings_supervisor_id_idx").on(table.supervisorId),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "intervention_session_ratings_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const studentVisibleNumber = pgSequence("student_visible_number_seq");

export const student = pgTable(
  "students",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    studentName: varchar("student_name", { length: 255 }),
    visibleId: varchar("visible_id", { length: 100 }).notNull(),
    schoolId: varchar("school_id", { length: 255 }),
    admissionNumber: varchar("admission_number", { length: 255 }),
    age: integer(),
    gender: varchar({ length: 10 }),
    form: integer(),
    stream: varchar({ length: 255 }),
    condition: varchar({ length: 255 }),
    intervention: varchar({ length: 255 }),
    tribe: varchar({ length: 255 }),
    county: varchar({ length: 255 }),
    financialStatus: varchar("financial_status", { length: 255 }),
    home: varchar({ length: 255 }),
    siblings: varchar({ length: 255 }),
    religion: varchar({ length: 255 }),
    groupName: varchar("group_name", { length: 255 }),
    survivingParents: varchar("surviving_parents", { length: 255 }),
    parentsDead: varchar("parents_dead", { length: 255 }),
    fathersEducation: varchar("fathers_education", { length: 255 }),
    mothersEducation: varchar("mothers_education", { length: 255 }),
    coCurricular: varchar("co_curricular", { length: 255 }),
    sports: varchar({ length: 255 }),
    isClinicalCase: boolean("is_clinical_case"),
    phoneNumber: varchar("phone_number", { length: 255 }),
    mpesaNumber: varchar("mpesa_number", { length: 255 }),
    droppedOut: boolean("dropped_out"),
    dropOutReason: text("drop_out_reason"),
    droppedOutAt: timestamp("dropped_out_at", { withTimezone: true, mode: "date" }),
    assignedGroupId: text("assigned_group_id"),
    yearOfBirth: integer("year_of_birth"),
    questionnaireType: questionnaireTypeEnum("questionnaire_type"),
  },
  (table) => [
    index("students_assigned_group_id_idx").using("btree", table.assignedGroupId),
    index("students_school_id_idx").using("btree", table.schoolId),
    foreignKey({
      columns: [table.schoolId],
      foreignColumns: [school.id],
      name: "students_school_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    foreignKey({
      columns: [table.assignedGroupId],
      foreignColumns: [interventionGroup.id],
      name: "students_assigned_group_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    // A constraint, not uniqueIndex(): student_outcomes.shamiri_id references this column and
    // drizzle-kit creates foreign keys before indexes.
    unique("students_visible_id_key").on(table.visibleId),
  ],
);

export const interventionSessionNote = pgTable(
  "intervention_session_notes",
  {
    id: serial().primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    sessionId: varchar("session_id", { length: 255 }).notNull(),
    kind: varchar({ length: 255 }).notNull(),
    content: text().notNull(),
    supervisorId: varchar("supervisor_id", { length: 255 }).notNull(),
  },
  (table) => [
    index("intervention_session_notes_session_id_idx").on(table.sessionId),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [interventionSession.id],
      name: "intervention_session_notes_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("intervention_session_notes_supervisor_id_idx").on(table.supervisorId),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "intervention_session_notes_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const hub = pgTable(
  "hubs",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    hubName: varchar("hub_name", { length: 255 }).notNull(),
    implementerId: varchar("implementer_id", { length: 255 }).notNull(),
    projectId: varchar("project_id", { length: 100 }).notNull(),
  },
  (table) => [
    uniqueIndex("hubs_implementer_id_project_id_name_key").on(
      table.implementerId,
      table.projectId,
      sql`lower(trim(${table.hubName}))`,
    ),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.id],
      name: "hubs_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("hubs_project_id_idx").on(table.projectId),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [project.id],
      name: "hubs_project_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const fellowAttendance = pgTable(
  "fellow_attendances",
  {
    id: serial().primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    fellowId: varchar("fellow_id", { length: 255 }).notNull(),
    sessionNumber: integer("session_number"),
    sessionDate: timestamp("session_date", { precision: 3, mode: "date" }),
    supervisorId: varchar("supervisor_id", { length: 255 }),
    attended: boolean(),
    absenceReason: text("absence_reason"),
    groupId: varchar("group_id", { length: 255 }),
    sessionId: text("session_id"),
    processedAt: timestamp("processed_at", { precision: 3, mode: "date" }),
    absenceComments: text("absence_comments"),
    markedBy: text("marked_by"),
  },
  (table) => [
    // 2024 data holds 193 duplicate rows that predate payout statements; they stay as they are.
    uniqueIndex("fellow_attendances_fellow_id_session_id_key")
      .on(table.fellowId, table.sessionId)
      .where(sql`${table.createdAt} >= '2024-09-01'`),
    index("fellow_attendances_fellow_id_idx").on(table.fellowId),
    foreignKey({
      columns: [table.fellowId],
      foreignColumns: [fellow.id],
      name: "fellow_attendances_fellow_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("fellow_attendances_session_id_idx").on(table.sessionId),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [interventionSession.id],
      name: "fellow_attendances_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("fellow_attendances_group_id_idx").on(table.groupId),
    foreignKey({
      columns: [table.groupId],
      foreignColumns: [interventionGroup.id],
      name: "fellow_attendances_group_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("fellow_attendances_marked_by_idx").on(table.markedBy),
    foreignKey({
      columns: [table.markedBy],
      foreignColumns: [user.id],
      name: "fellow_attendances_marked_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("fellow_attendances_supervisor_id_idx").on(table.supervisorId),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "fellow_attendances_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const fellow = pgTable(
  "fellows",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    fellowName: varchar("fellow_name", { length: 255 }),
    fellowEmail: varchar("fellow_email", { length: 255 }),
    mpesaName: varchar("mpesa_name", { length: 255 }),
    mpesaNumber: varchar("mpesa_number", { length: 255 }),
    idNumber: varchar("id_number", { length: 255 }),
    cellNumber: varchar("cell_number", { length: 255 }),
    county: varchar({ length: 255 }),
    subCounty: varchar("sub_county", { length: 255 }),
    dateOfBirth: date("date_of_birth", { mode: "date" }),
    gender: text(),
    transferred: boolean(),
    hubId: varchar("hub_id", { length: 255 }),
    implementerId: varchar("implementer_id", { length: 255 }),
    supervisorId: varchar("supervisor_id", { length: 255 }),
    droppedOut: boolean("dropped_out"),
    dropOutReason: text("drop_out_reason"),
    droppedOutAt: timestamp("dropped_out_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [
    index("fellows_hub_id_idx").using("btree", table.hubId),
    foreignKey({
      columns: [table.hubId],
      foreignColumns: [hub.id],
      name: "fellows_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("fellows_implementer_id_idx").on(table.implementerId),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.id],
      name: "fellows_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("fellows_supervisor_id_idx").on(table.supervisorId),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "fellows_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const hubCoordinator = pgTable(
  "hub_coordinators",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    visibleId: varchar("visible_id", { length: 100 }).notNull(),
    coordinatorName: varchar("coordinator_name", { length: 255 }).notNull(),
    coordinatorEmail: varchar("coordinator_email", { length: 255 }),
    idNumber: varchar("id_number", { length: 255 }),
    cellNumber: varchar("cell_number", { length: 255 }),
    mpesaNumber: varchar("mpesa_number", { length: 255 }),
    implementerId: varchar("implementer_id", { length: 255 }).notNull(),
    county: varchar({ length: 255 }),
    subCounty: varchar("sub_county", { length: 255 }),
    dateOfBirth: date("date_of_birth", { mode: "date" }),
    gender: varchar({ length: 10 }),
    droppedOut: boolean("dropped_out"),
    assignedHubId: varchar("assigned_hub_id", { length: 255 }),
  },
  (table) => [
    uniqueIndex("hub_coordinators_coordinator_email_key").using("btree", table.coordinatorEmail),
    uniqueIndex("hub_coordinators_visible_id_key").using("btree", table.visibleId),
    index("hub_coordinators_implementer_id_idx").on(table.implementerId),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.id],
      name: "hub_coordinators_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("hub_coordinators_assigned_hub_id_idx").on(table.assignedHubId),
    foreignKey({
      columns: [table.assignedHubId],
      foreignColumns: [hub.id],
      name: "hub_coordinators_assigned_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const school = pgTable(
  "schools",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    schoolName: varchar("school_name", { length: 255 }).notNull(),
    schoolType: varchar("school_type", { length: 255 }),
    schoolEmail: varchar("school_email", { length: 255 }),
    schoolCounty: varchar("school_county", { length: 255 }),
    schoolDemographics: varchar("school_demographics", { length: 255 }),
    visibleId: varchar("visible_id", { length: 100 }).notNull(),
    hubId: varchar("hub_id", { length: 255 }),
    pointPersonName: varchar("point_person_name", { length: 255 }),
    pointPersonPhone: varchar("point_person_phone", { length: 255 }),
    pointPersonEmail: varchar("point_person_email", { length: 255 }),
    numbersExpected: integer("numbers_expected"),
    boardingDay: varchar("boarding_day", { length: 255 }),
    longitude: doublePrecision(),
    latitude: doublePrecision(),
    droppedOut: boolean("dropped_out"),
    preSessionDate: timestamp("pre_session_date", { precision: 3, mode: "date" }),
    dropoutReason: text("dropout_reason"),
    principalName: text("principal_name"),
    principalPhone: text("principal_phone"),
    assignedSupervisorId: varchar("assigned_supervisor_id", { length: 255 }),
    schoolSubCounty: varchar("school_sub_county", { length: 255 }),
    droppedOutAt: timestamp("dropped_out_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [
    uniqueIndex("schools_visible_id_key").using("btree", table.visibleId),
    uniqueIndex("schools_id_hub_id_key").on(table.id, table.hubId),
    index("schools_hub_id_idx").on(table.hubId),
    check("schools_boarding_day_check", sql`${table.boardingDay} in ('Day', 'Boarding', 'Both')`),
    foreignKey({
      columns: [table.hubId],
      foreignColumns: [hub.id],
      name: "schools_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("schools_assigned_supervisor_id_idx").on(table.assignedSupervisorId),
    foreignKey({
      columns: [table.assignedSupervisorId],
      foreignColumns: [supervisor.id],
      name: "schools_assigned_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const interventionSession = pgTable(
  "intervention_sessions",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    sessionName: varchar("session_name", { length: 255 }),
    sessionType: varchar("session_type", { length: 255 }),
    schoolId: varchar("school_id", { length: 255 }),
    occurred: boolean().notNull(),
    yearOfImplementation: integer("year_of_implementation").notNull(),
    projectId: varchar("project_id", { length: 100 }),
    scheduleHistory: jsonb("schedule_history").$type<JsonValue>(),
    sessionEndTime: timestamp("session_end_time", { precision: 3, mode: "date" }),
    status: sessionStatusEnum().default("Scheduled"),
    sessionId: varchar("session_id", { length: 255 }),
    venue: text(),
    sessionDate: timestamp("session_date", {
      precision: 6,
      withTimezone: true,
      mode: "date",
    }).notNull(),
    hubId: varchar("hub_id", { length: 255 }).notNull(),
  },
  (table) => [
    index("intervention_sessions_school_id_hub_id_idx").on(table.schoolId, table.hubId),
    index("intervention_sessions_project_id_idx").on(table.projectId),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [project.id],
      name: "intervention_sessions_project_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("intervention_sessions_session_id_hub_id_idx").on(table.sessionId, table.hubId),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [sessionName.id],
      name: "intervention_sessions_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.schoolId],
      foreignColumns: [school.id],
      name: "intervention_sessions_school_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("intervention_sessions_hub_id_idx").on(table.hubId),
    index("intervention_sessions_hub_id_session_date_idx").on(table.hubId, table.sessionDate),
    foreignKey({
      columns: [table.hubId],
      foreignColumns: [hub.id],
      name: "intervention_sessions_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.schoolId, table.hubId],
      foreignColumns: [school.id, school.hubId],
      name: "intervention_sessions_school_id_hub_id_fkey",
    }),
    foreignKey({
      columns: [table.sessionId, table.hubId],
      foreignColumns: [sessionName.id, sessionName.hubId],
      name: "intervention_sessions_session_id_hub_id_fkey",
    }),
  ],
);

export const supervisor = pgTable(
  "supervisors",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    hubId: varchar("hub_id", { length: 255 }),
    supervisorName: varchar("supervisor_name", { length: 255 }),
    supervisorEmail: varchar("supervisor_email", { length: 255 }),
    idNumber: varchar("id_number", { length: 255 }),
    cellNumber: varchar("cell_number", { length: 255 }),
    mpesaNumber: varchar("mpesa_number", { length: 20 }),
    implementerId: varchar("implementer_id", { length: 255 }).notNull(),
    county: varchar({ length: 255 }),
    subCounty: varchar("sub_county", { length: 255 }),
    dateOfBirth: date("date_of_birth", { mode: "date" }),
    gender: varchar({ length: 10 }),
    droppedOut: boolean("dropped_out"),
    mpesaName: varchar("mpesa_name", { length: 255 }),
    personalEmail: varchar("personal_email", { length: 255 }),
    dropOutReason: text("drop_out_reason"),
  },
  (table) => [
    index("supervisors_hub_id_idx").on(table.hubId),
    foreignKey({
      columns: [table.hubId],
      foreignColumns: [hub.id],
      name: "supervisors_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("supervisors_implementer_id_idx").on(table.implementerId),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.id],
      name: "supervisors_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const user = pgTable(
  "users",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("user")),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    name: text(),
    email: text(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    image: text(),
    activeProjectId: varchar("active_project_id", { length: 255 }),
  },
  (table) => [
    uniqueIndex("users_email_key").using("btree", table.email),
    uniqueIndex("users_lower_email_key").on(sql`lower(${table.email})`),
    index("users_active_project_id_idx").on(table.activeProjectId),
    foreignKey({
      columns: [table.activeProjectId],
      foreignColumns: [project.id],
      name: "users_active_project_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const studentOutcome = pgTable(
  "student_outcomes",
  {
    id: text().primaryKey().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    shamiriId: text("shamiri_id"),
    timePoint: integer("time_point").notNull(),
    yearOfImplementation: integer("year_of_implementation").notNull(),
    date: date("date", { mode: "date" }),
    condition: text().notNull(),
    implementerId: text("implementer_id"),
    phq1: integer("phq_1"),
    phq2: integer("phq_2"),
    phq3: integer("phq_3"),
    phq4: integer("phq_4"),
    phq5: integer("phq_5"),
    phq6: integer("phq_6"),
    phq7: integer("phq_7"),
    phq8: integer("phq_8"),
    phqFunctioning: integer("phq_functioning"),
    gad1: integer("gad_1"),
    gad2: integer("gad_2"),
    gad3: integer("gad_3"),
    gad4: integer("gad_4"),
    gad5: integer("gad_5"),
    gad6: integer("gad_6"),
    gad7: integer("gad_7"),
    gadFunctioning: integer("gad_functioning"),
    mspss1: integer("mspss_1"),
    mspss2: integer("mspss_2"),
    mspss3: integer("mspss_3"),
    mspss4: integer("mspss_4"),
    mspss5: integer("mspss_5"),
    mspss6: integer("mspss_6"),
    mspss7: integer("mspss_7"),
    mspss8: integer("mspss_8"),
    mspss9: integer("mspss_9"),
    mspss10: integer("mspss_10"),
    mspss11: integer("mspss_11"),
    mspss12: integer("mspss_12"),
    gq1: integer("gq_1"),
    gq2: integer("gq_2"),
    gq3: integer("gq_3"),
    gq4: integer("gq_4"),
    gq5: integer("gq_5"),
    gq6: integer("gq_6"),
    pcs1: integer("pcs_1"),
    pcs2: integer("pcs_2"),
    pcs3: integer("pcs_3"),
    pcs4: integer("pcs_4"),
    pcs5: integer("pcs_5"),
    pcs6: integer("pcs_6"),
    pcs7: integer("pcs_7"),
    pcs8: integer("pcs_8"),
    pcs9: integer("pcs_9"),
    pcs10: integer("pcs_10"),
    pcs11: integer("pcs_11"),
    pcs12: integer("pcs_12"),
    pcs13: integer("pcs_13"),
    pcs14: integer("pcs_14"),
    pcs15: integer("pcs_15"),
    pcs16: integer("pcs_16"),
    pcs17: integer("pcs_17"),
    pcs18: integer("pcs_18"),
    pcs19: integer("pcs_19"),
    pcs20: integer("pcs_20"),
    pcs21: integer("pcs_21"),
    pcs22: integer("pcs_22"),
    pcs23: integer("pcs_23"),
    pcs24: integer("pcs_24"),
    pcr3: integer("pcr_3"),
    pcr5: integer("pcr_5"),
    pcr6: integer("pcr_6"),
    pcr8: integer("pcr_8"),
    pcr10: integer("pcr_10"),
    pcr12: integer("pcr_12"),
    pcr13: integer("pcr_13"),
    pcr16: integer("pcr_16"),
    pcr17: integer("pcr_17"),
    pcr19: integer("pcr_19"),
    pcr21: integer("pcr_21"),
    pcr23: integer("pcr_23"),
    personalityQ1: integer("personality_q1"),
    personalityQ2: integer("personality_q2"),
    personalityQ3: integer("personality_q3"),
    personalityQ4: integer("personality_q4"),
    personalityQ5: integer("personality_q5"),
    personalityRQ1: integer("personality_rq1"),
    personalityRQ4: integer("personality_rq4"),
    swemwbs1: integer("swemwbs_1"),
    swemwbs2: integer("swemwbs_2"),
    swemwbs3: integer("swemwbs_3"),
    swemwbs4: integer("swemwbs_4"),
    swemwbs5: integer("swemwbs_5"),
    swemwbs6: integer("swemwbs_6"),
    swemwbs7: integer("swemwbs_7"),
    pils1: integer("pils_1"),
    pils2: integer("pils_2"),
    pils3: integer("pils_3"),
    pils4: integer("pils_4"),
    pils5: integer("pils_5"),
    pils6: integer("pils_6"),
    pils7: integer("pils_7"),
    pils8: integer("pils_8"),
    pils9: integer("pils_9"),
    pils10: integer("pils_10"),
    pils11: integer("pils_11"),
    pils12: integer("pils_12"),
    epochE1: integer("epoch_e1"),
    epochE2: integer("epoch_e2"),
    epochE3: integer("epoch_e3"),
    epochE4: integer("epoch_e4"),
    epochP1: integer("epoch_p1"),
    epochP2: integer("epoch_p2"),
    epochP3: integer("epoch_p3"),
    epochP4: integer("epoch_p4"),
    epochO1: integer("epoch_o1"),
    epochO2: integer("epoch_o2"),
    epochO3: integer("epoch_o3"),
    epochO4: integer("epoch_o4"),
    epochC1: integer("epoch_c1"),
    epochC2: integer("epoch_c2"),
    epochC3: integer("epoch_c3"),
    epochC4: integer("epoch_c4"),
    epochH1: integer("epoch_h1"),
    epochH2: integer("epoch_h2"),
    epochH3: integer("epoch_h3"),
    epochH4: integer("epoch_h4"),
    ucla1: integer("ucla_1"),
    ucla2: integer("ucla_2"),
    ucla3: integer("ucla_3"),
    ucla4: integer("ucla_4"),
    ucla5: integer("ucla_5"),
    ucla6: integer("ucla_6"),
    ucla7: integer("ucla_7"),
    ucla8: integer("ucla_8"),
    pcsc1: integer("pcsc_1"),
    pcsc2: integer("pcsc_2"),
    pcsc3: integer("pcsc_3"),
    pcsc4: integer("pcsc_4"),
    pcsc5: integer("pcsc_5"),
    pcsc6: integer("pcsc_6"),
    pcsc7: integer("pcsc_7"),
    pcsc8: integer("pcsc_8"),
    scs1: integer("scs_1"),
    scs2: integer("scs_2"),
    scs3: integer("scs_3"),
    scs4: integer("scs_4"),
    scs5: integer("scs_5"),
    scs6: integer("scs_6"),
    sps1: integer("sps_1"),
    sps2: integer("sps_2"),
    sps3: integer("sps_3"),
    sps4: integer("sps_4"),
    sps5: integer("sps_5"),
    sps6: integer("sps_6"),
    sps7: integer("sps_7"),
    sps8: integer("sps_8"),
    sps9: integer("sps_9"),
    sps10: integer("sps_10"),
    sps11: integer("sps_11"),
    sps12: integer("sps_12"),
    iptq1: integer("iptq_1"),
    iptq2: integer("iptq_2"),
    iptq3: integer("iptq_3"),
    moc1: integer("moc_1"),
    moc2: integer("moc_2"),
    moc3: integer("moc_3"),
    moc4: integer("moc_4"),
    moc5: integer("moc_5"),
    moc6: integer("moc_6"),
    moc7: integer("moc_7"),
    moc8: integer("moc_8"),
    moc9: integer("moc_9"),
    moc10: integer("moc_10"),
    fb1Accept: integer("fb1_accept"),
    fb2Feas: integer("fb2_feas"),
  },
  (table) => [
    index("student_outcomes_shamiri_id_idx").on(table.shamiriId),
    foreignKey({
      columns: [table.shamiriId],
      foreignColumns: [student.visibleId],
      name: "student_outcomes_shamiri_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("student_outcomes_implementer_id_idx").on(table.implementerId),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.visibleId],
      name: "student_outcomes_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const studentReportingNotes = pgTable(
  "student_reporting_notes",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("studentnote")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    supervisorId: varchar("supervisor_id", { length: 255 }),
    studentId: varchar("student_id", { length: 255 }).notNull(),
    notes: text().notNull(),
    addedBy: text("added_by"),
  },
  (table) => [
    index("student_reporting_notes_supervisor_id_idx").on(table.supervisorId),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "student_reporting_notes_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("student_reporting_notes_student_id_idx").on(table.studentId),
    foreignKey({
      columns: [table.studentId],
      foreignColumns: [student.id],
      name: "student_reporting_notes_student_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("student_reporting_notes_addedBy_idx").on(table.addedBy),
    foreignKey({
      columns: [table.addedBy],
      foreignColumns: [user.id],
      name: "student_reporting_notes_addedBy_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const fellowReportingNotes = pgTable(
  "fellow_reporting_notes",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("fellownote")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    supervisorId: varchar("supervisor_id", { length: 255 }).notNull(),
    fellowId: varchar("fellow_id", { length: 255 }).notNull(),
    notes: text().notNull(),
  },
  (table) => [
    index("fellow_reporting_notes_supervisor_id_idx").on(table.supervisorId),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "fellow_reporting_notes_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("fellow_reporting_notes_fellow_id_idx").on(table.fellowId),
    foreignKey({
      columns: [table.fellowId],
      foreignColumns: [fellow.id],
      name: "fellow_reporting_notes_fellow_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const overallFellowEvaluation = pgTable(
  "overall_fellow_evaluations",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("fellowevaluation")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { withTimezone: true, mode: "date" }),
    supervisorId: varchar("supervisor_id", { length: 255 }).notNull(),
    fellowId: varchar("fellow_id", { length: 255 }).notNull(),
    fellowBehaviourNotes: text("fellow_behaviour_notes").notNull(),
    programDeliveryNotes: text("program_delivery_notes").notNull(),
    dressingAndGroomingNotes: text("dressing_and_grooming_notes").notNull(),
    punctualityNotes: text("punctuality_notes").notNull(),
  },
  (table) => [
    index("overall_fellow_evaluations_supervisor_id_idx").on(table.supervisorId),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "overall_fellow_evaluations_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("overall_fellow_evaluations_fellow_id_idx").on(table.fellowId),
    foreignKey({
      columns: [table.fellowId],
      foreignColumns: [fellow.id],
      name: "overall_fellow_evaluations_fellow_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const implementerMember = pgTable(
  "implementer_members",
  {
    id: serial().primaryKey().notNull(),
    implementerId: varchar("implementer_id", { length: 255 }).notNull(),
    userId: varchar("user_id", { length: 255 }).notNull(),
    identifier: varchar({ length: 255 }),
    role: implementerRoleEnum().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" }).default(
      sql`CURRENT_TIMESTAMP`,
    ),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("implementer_members_implementer_id_idx").on(table.implementerId),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.id],
      name: "implementer_members_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("implementer_members_user_id_idx").on(table.userId),
    // For notifications: a notification's role must belong to its recipient.
    unique("implementer_members_id_user_id_key").on(table.id, table.userId),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "implementer_members_user_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const clinicalExpertCaseNotes = pgTable(
  "clinical_expert_case_notes",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("expertnote")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    name: varchar({ length: 255 }).notNull(),
    caseId: text("case_id").notNull(),
    comment: text().notNull(),
  },
  (table) => [
    index("clinical_expert_case_notes_caseId_idx").on(table.caseId),
    foreignKey({
      columns: [table.caseId],
      foreignColumns: [clinicalScreeningInfo.id],
      name: "clinical_expert_case_notes_caseId_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const clinicalCaseTransferTrail = pgTable(
  "clinical_case_transfer_trail",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("casetransfer")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    date: timestamp({ withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    from: varchar({ length: 255 }).notNull(),
    fromRole: varchar("from_role", { length: 255 }).notNull(),
    to: varchar({ length: 255 }).notNull(),
    toRole: varchar("to_role", { length: 255 }).notNull(),
    caseId: text("case_id").notNull(),
    referralStatus: referralStatusOptionsEnum("referral_status"),
  },
  (table) => [
    index("clinical_case_transfer_trail_caseId_idx").on(table.caseId),
    foreignKey({
      columns: [table.caseId],
      foreignColumns: [clinicalScreeningInfo.id],
      name: "clinical_case_transfer_trail_caseId_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const fellowComplaints = pgTable(
  "fellow_complaints",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("fellowcomplaint")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    complaint: text().notNull(),
    supervisorId: varchar("supervisor_id", { length: 255 }),
    fellowId: varchar("fellow_id", { length: 255 }).notNull(),
    comments: text(),
    createdBy: text("created_by"),
  },
  (table) => [
    index("fellow_complaints_fellow_id_idx").on(table.fellowId),
    foreignKey({
      columns: [table.fellowId],
      foreignColumns: [fellow.id],
      name: "fellow_complaints_fellow_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("fellow_complaints_supervisor_id_idx").on(table.supervisorId),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "fellow_complaints_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("fellow_complaints_created_by_idx").on(table.createdBy),
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [user.id],
      name: "fellow_complaints_created_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const clinicalSessionAttendance = pgTable(
  "clinical_session_attendance",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("csess")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    date: timestamp({ withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    // Who ran the session: the supervisor or the clinical lead who marked it.
    supervisorId: varchar("supervisor_id", { length: 255 }),
    session: varchar({ length: 255 }).notNull(),
    caseId: text("case_id").notNull(),
    attendanceStatus: boolean("attendance_status"),
    clinicalLeadId: text("clinical_lead_id"),
  },
  (table) => [
    index("clinical_session_attendance_caseId_idx").on(table.caseId),
    // ENG-2399: three legacy sessions keep a second note on the same case, label and date.
    uniqueIndex("clinical_session_attendance_case_id_session_date_key")
      .on(table.caseId, table.session, table.date)
      .where(
        sql`id NOT IN ('csess_01jxz4tc7pfzv9e2wc4sta5n9n', 'csess_01k0gwykc9ejg9znamq2dnys9d', 'csess_01kj3dq591e6xv54aanbf3vsfj')`,
      ),
    uniqueIndex("clinical_session_attendance_case_id_id_key").on(table.caseId, table.id),
    index("clinical_session_attendance_supervisor_id_idx").on(table.supervisorId),
    index("clinical_session_attendance_clinical_lead_id_idx").on(table.clinicalLeadId),
    // F5 is a legacy label from 2024.
    check(
      "clinical_session_attendance_session_check",
      sql`session IN ('Pre', 'S1', 'S2', 'S3', 'S4', 'F1', 'F2', 'F3', 'F4', 'F5')`,
    ),
    foreignKey({
      columns: [table.caseId],
      foreignColumns: [clinicalScreeningInfo.id],
      name: "clinical_session_attendance_caseId_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "clinical_session_attendance_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    foreignKey({
      columns: [table.clinicalLeadId],
      foreignColumns: [clinicalLead.id],
      name: "clinical_session_attendance_clinical_lead_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const project = pgTable(
  "projects",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("proj")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    visibleId: varchar("visible_id", { length: 255 }).notNull(),
    name: varchar({ length: 100 }).notNull(),
    phase: integer(),
    actualStartDate: date("actual_start_date", { mode: "date" }),
    actualEndDate: date("actual_end_date", { mode: "date" }),
    isDefault: boolean("is_default").default(false).notNull(),
  },
  (table) => [uniqueIndex("projects_visible_id_key").using("btree", table.visibleId)],
);

export const weeklyFellowRatings = pgTable(
  "weekly_fellow_ratings",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("fellowrating")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    behaviourNotes: text("behaviour_notes").notNull(),
    programDeliveryNotes: text("program_delivery_notes").notNull(),
    dressingAndGroomingNotes: text("dressing_and_grooming_notes").notNull(),
    punctualityNotes: text("punctuality_notes").notNull(),
    fellowId: varchar("fellow_id", { length: 255 }).notNull(),
    supervisorId: text("supervisor_id").notNull(),
    week: date("week", { mode: "date" }).notNull(),
    behaviourRating: integer("behaviour_rating"),
    dressingAndGroomingRating: integer("dressing_and_grooming_rating"),
    programDeliveryRating: integer("program_delivery_rating"),
    punctualityRating: integer("punctuality_rating"),
  },
  (table) => [
    uniqueIndex("weekly_fellow_ratings_fellow_id_supervisor_id_week_key").using(
      "btree",
      table.fellowId,
      table.supervisorId,
      table.week,
    ),
    foreignKey({
      columns: [table.fellowId],
      foreignColumns: [fellow.id],
      name: "weekly_fellow_ratings_fellow_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("weekly_fellow_ratings_supervisor_id_idx").on(table.supervisorId),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "weekly_fellow_ratings_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const clinicalScreeningInfo = pgTable(
  "clinical_screening_info",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("case")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    studentId: varchar("student_id", { length: 255 }).notNull(),
    caseStatus: caseStatusOptionsEnum("case_status").notNull(),
    riskStatus: riskStatusOptionsEnum("risk_status").notNull(),
    currentSupervisorId: varchar("current_supervisor_id", { length: 255 }),
    referredToSupervisorId: varchar("referred_to_supervisor_id", { length: 255 }),
    referredToClinicalLeadId: text("referred_to_clinical_lead_id"),
    acceptCase: boolean("accept_case").default(false).notNull(),
    generalPresentingIssues: varchar("general_presenting_issues", { length: 255 }),
    generalPresentingIssuesOtherSpecified: text("general_presenting_issues_other_specified"),
    emergencyPresentingIssues: json("emergency_presenting_issues").$type<JsonValue>(),
    referredFrom: varchar("referred_from", { length: 255 }),
    referredFromSpecified: varchar("referred_from_specified", { length: 255 }),
    referredTo: varchar("referred_to", { length: 255 }),
    referredToSpecified: varchar("referred_to_specified", { length: 255 }),
    referralNotes: text("referral_notes"),
    progressNotes: varchar("progress_notes", { length: 255 }),
    treatmentPlan: varchar("treatment_plan", { length: 255 }),
    caseReport: varchar("case_report", { length: 255 }),
    flagged: boolean().default(false).notNull(),
    initialCaseHistoryId: varchar("initial_case_history_id", { length: 255 }),
    initialCaseHistoryOwnerId: varchar("initial_case_history_owner_id", { length: 255 }),
    referralStatus: referralStatusOptionsEnum("referral_status"),
    academicStruggles: boolean("academic_struggles"),
    anxiety: boolean(),
    blendedFamilyDynamics: boolean("blended_family_dynamics"),
    flaggedReason: text("flagged_reason"),
    homeEnvironment: boolean("home_environment"),
    medicalCondition: boolean("medical_condition"),
    parentChildRelationships: boolean("parent_child_relationships"),
    peerRelationships: boolean("peer_relationships"),
    selfPerception: boolean("self_perception"),
    selfRegulation: boolean("self_regulation"),
    sexuality: boolean(),
    studentTeacherRelationships: boolean("student_teacher_relationships"),
    unresolvedGriefLoss: boolean("unresolved_grief_loss"),
    initialReferredFrom: varchar("initial_referred_from", { length: 255 }),
    initialReferredFromSpecified: varchar("initial_referred_from_specified", { length: 255 }),
    nonSuicidalSelfInjury: boolean("non_suicidal_self_injury"),
    referralReason: text("referral_reason"),
    pseudonym: varchar({ length: 255 }),
    sessionWhenCaseIsFlaggedId: varchar("session_when_case_is_flagged_id", { length: 255 }),
    emergencyPresentingIssuesBaseline: json(
      "emergency_presenting_issues_baseline",
    ).$type<JsonValue>(),
    emergencyPresentingIssuesEndpoint: json(
      "emergency_presenting_issues_endpoint",
    ).$type<JsonValue>(),
    generalPresentingIssuesBaseline: json("general_presenting_issues_baseline").$type<JsonValue>(),
    generalPresentingIssuesEndpoint: json("general_presenting_issues_endpoint").$type<JsonValue>(),
    generalPresentingIssuesOtherSpecifiedBaseline: text(
      "general_presenting_issues_other_specified_baseline",
    ),
    generalPresentingIssuesOtherSpecifiedEndpoint: text(
      "general_presenting_issues_other_specified_endpoint",
    ),
    clinicalLeadId: text("clinical_lead_id"),
  },
  (table) => [
    index("clinical_screening_info_student_id_idx").on(table.studentId),
    unique("clinical_screening_info_id_student_id_key").on(table.id, table.studentId),
    foreignKey({
      columns: [table.studentId],
      foreignColumns: [student.id],
      name: "clinical_screening_info_student_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("clinical_screening_info_referredTo_supervisor_id_idx").on(table.referredToSupervisorId),
    foreignKey({
      columns: [table.referredToSupervisorId],
      foreignColumns: [supervisor.id],
      name: "clinical_screening_info_referredTo_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("clinical_screening_info_session_when_case_is_flagged_id_idx").on(
      table.sessionWhenCaseIsFlaggedId,
    ),
    foreignKey({
      columns: [table.sessionWhenCaseIsFlaggedId],
      foreignColumns: [interventionSession.id],
      name: "clinical_screening_info_session_when_case_is_flagged_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("clinical_screening_info_referred_to_clinical_lead_id_idx").on(
      table.referredToClinicalLeadId,
    ),
    foreignKey({
      columns: [table.referredToClinicalLeadId],
      foreignColumns: [clinicalLead.id],
      name: "clinical_screening_info_referred_to_clinical_lead_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("clinical_screening_info_clinicalLeadId_idx").on(table.clinicalLeadId),
    foreignKey({
      columns: [table.clinicalLeadId],
      foreignColumns: [clinicalLead.id],
      name: "clinical_screening_info_clinicalLeadId_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("clinical_screening_info_current_supervisor_id_idx").on(table.currentSupervisorId),
    foreignKey({
      columns: [table.currentSupervisorId],
      foreignColumns: [supervisor.id],
      name: "clinical_screening_info_current_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const interventionGroup = pgTable(
  "intervention_groups",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    groupName: varchar("group_name", { length: 100 }).notNull(),
    leaderId: varchar("leader_id", { length: 255 }).notNull(),
    schoolId: text("school_id").notNull(),
    projectId: varchar("project_id", { length: 100 }).notNull(),
    groupType: groupTypeEnum("group_type").default("TREATMENT").notNull(),
  },
  (table) => [
    uniqueIndex("intervention_groups_leader_id_school_id_key").using(
      "btree",
      table.leaderId,
      table.schoolId,
    ),
    index("intervention_groups_school_id_idx").on(table.schoolId),
    index("intervention_groups_project_id_idx").on(table.projectId),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [project.id],
      name: "intervention_groups_project_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.leaderId],
      foreignColumns: [fellow.id],
      name: "intervention_groups_leader_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.schoolId],
      foreignColumns: [school.id],
      name: "intervention_groups_school_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const weeklyTeamMeetingReport = pgTable(
  "weekly_team_meeting_reports",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("teammeeting")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    logisticsRelatedIssues: text("logistics_related_issues").notNull(),
    logisticsRelatedIssuesRating: integer("logistics_related_issues_rating").notNull(),
    relationshipManagement: text("relationship_management").notNull(),
    relationshipManagementRating: integer("relationship_management_rating").notNull(),
    digitalHubIssues: text("digital_hub_issues").notNull(),
    digitalHubIssuesRating: integer("digital_hub_issues_rating").notNull(),
    anyOtherChallenges: text("any_other_challenges").notNull(),
    anyOtherChallengesRating: integer("any_other_challenges_rating").notNull(),
    recommendations: text().notNull(),
    week: date("week", { mode: "date" }).notNull(),
    submittedBy: varchar("submitted_by", { length: 255 }).notNull(),
    hubId: varchar("hub_id", { length: 255 }).notNull(),
  },
  (table) => [
    index("weekly_team_meeting_reports_submitted_by_idx").on(table.submittedBy),
    foreignKey({
      columns: [table.submittedBy],
      foreignColumns: [hubCoordinator.id],
      name: "weekly_team_meeting_reports_submitted_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("weekly_team_meeting_reports_hub_id_idx").on(table.hubId),
    foreignKey({
      columns: [table.hubId],
      foreignColumns: [hub.id],
      name: "weekly_team_meeting_reports_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const interventionGroupReport = pgTable(
  "intervention_group_reports",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    groupId: varchar("group_id", { length: 255 }).notNull(),
    engagement1: integer("engagement_1"),
    engagement2: integer("engagement_2"),
    engagement3: integer("engagement_3"),
    engagementComment: text("engagement_comment"),
    cooperation1: integer("cooperation_1"),
    cooperation2: integer("cooperation_2"),
    cooperation3: integer("cooperation_3"),
    cooperationComment: text("cooperation_comment"),
    content: integer(),
    contentComment: text("content_comment"),
    sessionId: text("intervention_session_id"),
    isAllReport: boolean("is_all_report"),
  },
  (table) => [
    uniqueIndex("intervention_group_reports_intervention_session_id_group_id_key").using(
      "btree",
      table.sessionId,
      table.groupId,
    ),
    index("intervention_group_reports_group_id_idx").on(table.groupId),
    foreignKey({
      columns: [table.groupId],
      foreignColumns: [interventionGroup.id],
      name: "intervention_group_reports_group_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [interventionSession.id],
      name: "intervention_group_reports_intervention_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const studentGroupTransferTrail = pgTable(
  "student_group_transfer_trail",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("grouptransfer")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    studentId: text("student_id").notNull(),
    currentGroupId: text("current_group_id").notNull(),
    fromGroupId: text("from_group_id"),
  },
  (table) => [
    index("student_group_transfer_trail_student_id_idx").on(table.studentId),
    foreignKey({
      columns: [table.studentId],
      foreignColumns: [student.id],
      name: "student_group_transfer_trail_student_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("student_group_transfer_trail_from_group_id_idx").on(table.fromGroupId),
    foreignKey({
      columns: [table.fromGroupId],
      foreignColumns: [interventionGroup.id],
      name: "student_group_transfer_trail_from_group_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const weeklyHubReport = pgTable(
  "weekly_hub_reports",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("hubreport")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    recommendations: text().notNull(),
    week: date("week", { mode: "date" }).notNull(),
    submittedBy: varchar("submitted_by", { length: 255 }).notNull(),
    hubId: varchar("hub_id", { length: 255 }).notNull(),
    challenges: text().notNull(),
    fellowRelatedIssuesAndObservations: text("fellow_related_issues_and_observations").notNull(),
    fellowRelatedIssuesAndObservationsRating: integer(
      "fellow_related_issues_and_observations_rating",
    ).notNull(),
    hubRelatedIssuesAndObservations: text("hub_related_issues_and_observations").notNull(),
    hubRelatedIssuesAndObservationsRating: integer(
      "hub_related_issues_and_observations_rating",
    ).notNull(),
    schoolRelatedIssuesAndObservations: text("school_related_issues_and_observations").notNull(),
    schoolRelatedIssuesAndObservationRating: integer(
      "school_related_issues_and_observations_rating",
    ).notNull(),
    successes: text().notNull(),
    supervisorRelatedIssuesAndObservations: text(
      "supervisor_related_issues_and_observations",
    ).notNull(),
    supervisorRelatedIssuesAndObservationsRating: integer(
      "supervisor_related_issues_and_observations_rating",
    ).notNull(),
  },
  (table) => [
    index("weekly_hub_reports_submitted_by_idx").on(table.submittedBy),
    foreignKey({
      columns: [table.submittedBy],
      foreignColumns: [hubCoordinator.id],
      name: "weekly_hub_reports_submitted_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("weekly_hub_reports_hub_id_idx").on(table.hubId),
    foreignKey({
      columns: [table.hubId],
      foreignColumns: [hub.id],
      name: "weekly_hub_reports_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const schoolDropoutHistory = pgTable(
  "school_dropout_history",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("schooldropout")),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    droppedOut: boolean("dropped_out").notNull(),
    dropoutReason: text("dropout_reason"),
    userId: text("user_id").notNull(),
    schoolId: text("school_id").notNull(),
  },
  (table) => [
    index("school_dropout_history_user_id_idx").on(table.userId),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "school_dropout_history_user_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("school_dropout_history_school_id_idx").on(table.schoolId),
    foreignKey({
      columns: [table.schoolId],
      foreignColumns: [school.id],
      name: "school_dropout_history_school_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const supervisorAttendance = pgTable(
  "supervisor_attendances",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("supattendance")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    supervisorId: varchar("supervisor_id", { length: 255 }).notNull(),
    attended: boolean(),
    absenceReason: text("absence_reason"),
    absenceComments: text("absence_comments"),
    sessionId: text("session_id").notNull(),
    markedBy: text("marked_by").notNull(),
  },
  (table) => [
    uniqueIndex("supervisor_attendances_supervisor_id_session_id_key").on(
      table.supervisorId,
      table.sessionId,
    ),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "supervisor_attendances_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("supervisor_attendances_session_id_idx").on(table.sessionId),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [interventionSession.id],
      name: "supervisor_attendances_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("supervisor_attendances_marked_by_idx").on(table.markedBy),
    foreignKey({
      columns: [table.markedBy],
      foreignColumns: [user.id],
      name: "supervisor_attendances_marked_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const supervisorComplaints = pgTable(
  "supervisor_complaints",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("supcomplaint")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    projectId: text("project_id").notNull(),
    supervisorId: varchar("supervisor_id", { length: 255 }).notNull(),
    complaint: text("absence_reason").notNull(),
    comments: text("absence_comments"),
    hubCoordinatorId: varchar("hub_coordinator_id", { length: 255 }).notNull(),
  },
  (table) => [
    index("supervisor_complaints_project_id_idx").on(table.projectId),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [project.id],
      name: "supervisor_complaints_project_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("supervisor_complaints_supervisor_id_idx").on(table.supervisorId),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "supervisor_complaints_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("supervisor_complaints_hub_coordinator_id_idx").on(table.hubCoordinatorId),
    foreignKey({
      columns: [table.hubCoordinatorId],
      foreignColumns: [hubCoordinator.id],
      name: "supervisor_complaints_hub_coordinator_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const monthlySupervisorEvaluation = pgTable(
  "monthly_supervisor_evaluation",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("supevaluation")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    projectId: text("project_id").notNull(),
    supervisorId: varchar("supervisor_id", { length: 255 }).notNull(),
    hubCoordinatorId: varchar("hub_coordinator_id", { length: 255 }).notNull(),
    month: date("month", { mode: "date" }).notNull(),
    respectfulness: integer().notNull(),
    attitude: integer().notNull(),
    collaboration: integer().notNull(),
    reliability: integer().notNull(),
    identificationOfIssues: integer("identification_of_issues").notNull(),
    leadership: integer().notNull(),
    communicationStyle: integer("communication_style").notNull(),
    conflictResolution: integer("conflict_resolution").notNull(),
    adaptability: integer().notNull(),
    recognitionAndFeedback: integer("recognition_and_feedback").notNull(),
    decisionMaking: integer("decision_making").notNull(),
    fellowRecruitmentEffectiveness: integer("fellow_recruitment_effectiveness").notNull(),
    fellowTrainingEffectiveness: integer("fellow_training_effectiveness").notNull(),
    programLogisticsCoordination: integer("program_logistics_coordination").notNull(),
    programSessionAttendance: integer("program_session_attendance").notNull(),
    managementStyleComments: text("management_style_comments"),
    workplaceDemeanorComments: text("workplace_demeanor_comments"),
    programExecutionComments: text("program_execution_comments"),
  },
  (table) => [
    uniqueIndex("monthly_supervisor_evaluation_project_id_month_supervisor_i_key").using(
      "btree",
      table.projectId,
      table.month,
      table.supervisorId,
    ),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [project.id],
      name: "monthly_supervisor_evaluation_project_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("monthly_supervisor_evaluation_supervisor_id_idx").on(table.supervisorId),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "monthly_supervisor_evaluation_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("monthly_supervisor_evaluation_hub_coordinator_id_idx").on(table.hubCoordinatorId),
    foreignKey({
      columns: [table.hubCoordinatorId],
      foreignColumns: [hubCoordinator.id],
      name: "monthly_supervisor_evaluation_hub_coordinator_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const sessionName = pgTable(
  "session_names",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("sessionname")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    sessionType: sessionTypesEnum("session_type").notNull(),
    sessionName: varchar("session_name", { length: 255 }).notNull(),
    amount: integer().notNull(),
    currency: varchar({ length: 100 }).default("KES").notNull(),
    hubId: varchar("hub_id", { length: 255 }).notNull(),
    sessionLabel: varchar("session_label", { length: 255 }).notNull(),
  },
  (table) => [
    uniqueIndex("session_names_hub_id_session_name_key").on(table.hubId, table.sessionName),
    uniqueIndex("session_names_id_hub_id_key").on(table.id, table.hubId),
    foreignKey({
      columns: [table.hubId],
      foreignColumns: [hub.id],
      name: "session_names_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const studentAttendance = pgTable(
  "student_attendances",
  {
    id: serial().primaryKey().notNull(),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    studentId: varchar("student_id", { length: 255 }).notNull(),
    fellowId: varchar("fellow_id", { length: 255 }),
    attended: boolean(),
    absenceReason: text("absence_reason"),
    sessionId: text("session_id").notNull(),
    groupId: varchar("group_id", { length: 255 }),
    comments: text(),
    markedBy: text("marked_by"),
  },
  (table) => [
    index("student_attendances_session_id_idx").using("btree", table.sessionId),
    uniqueIndex("student_attendances_student_id_session_id_key").using(
      "btree",
      table.studentId,
      table.sessionId,
    ),
    foreignKey({
      columns: [table.studentId],
      foreignColumns: [student.id],
      name: "student_attendances_student_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [interventionSession.id],
      name: "student_attendances_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("student_attendances_group_id_idx").on(table.groupId),
    foreignKey({
      columns: [table.groupId],
      foreignColumns: [interventionGroup.id],
      name: "student_attendances_group_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("student_attendances_fellow_id_idx").on(table.fellowId),
    foreignKey({
      columns: [table.fellowId],
      foreignColumns: [fellow.id],
      name: "student_attendances_fellow_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("student_attendances_marked_by_idx").on(table.markedBy),
    foreignKey({
      columns: [table.markedBy],
      foreignColumns: [user.id],
      name: "student_attendances_marked_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const sessionComment = pgTable(
  "session_comments",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("sessioncomment")),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    content: text().notNull(),
    userId: varchar("user_id", { length: 255 }).notNull(),
    sessionId: varchar("session_id", { length: 255 }).notNull(),
  },
  (table) => [
    index("session_comments_session_id_idx").on(table.sessionId),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [interventionSession.id],
      name: "session_comments_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("session_comments_user_id_idx").on(table.userId),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "session_comments_user_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const payoutStatements = pgTable(
  "payout_statements",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("payout")),
    // When the row is written, not when its transaction began: the latest statement decides what an
    // attendance change writes, and a transaction that began first can write after another.
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`clock_timestamp()`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    fellowAttendanceId: integer("fellow_attendance_id").notNull(),
    amount: integer().notNull(),
    reason: text().notNull(),
    notes: text(),
    createdBy: text("created_by").notNull(),
    executedAt: timestamp("executed_at", { withTimezone: true, mode: "date" }),
    mpesaNumber: text("mpesa_number"),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true, mode: "date" }),
    confirmedBy: text("confirmed_by"),
  },
  (table) => [
    index("payout_statements_fellow_attendance_id_idx").on(table.fellowAttendanceId),
    foreignKey({
      columns: [table.fellowAttendanceId],
      foreignColumns: [fellowAttendance.id],
      name: "payout_statements_fellow_attendance_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("payout_statements_created_by_idx").on(table.createdBy),
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [user.id],
      name: "payout_statements_created_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("payout_statements_confirmed_by_idx").on(table.confirmedBy),
    foreignKey({
      columns: [table.confirmedBy],
      foreignColumns: [user.id],
      name: "payout_statements_confirmed_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const schoolFeedback = pgTable(
  "school_feedbacks",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("feedback")),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    studentTeacherSatisfactionRating: integer("student_teacher_satisfaction_rating"),
    factorsInfluencedStudentParticipation: text("factors_influenced_student_participation"),
    concernsRaisedByTeachers: text("concerns_raised_by_teachers"),
    programImpactOnStudents: text("program_impact_on_students"),
    schoolId: varchar("school_id", { length: 255 }),
    userId: varchar("user_id", { length: 255 }).notNull(),
  },
  (table) => [
    index("school_feedbacks_schoolId_idx").on(table.schoolId),
    foreignKey({
      columns: [table.schoolId],
      foreignColumns: [school.id],
      name: "school_feedbacks_schoolId_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("school_feedbacks_user_id_idx").on(table.userId),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "school_feedbacks_user_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const clinicalFollowUpTreatmentPlan = pgTable(
  "clinical_follow_up_treatment_plan",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("treatmentplan")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    currentORSScore: integer("current_ors_score"),
    plannedSessions: integer("planned_sessions").notNull(),
    sessionFrequency: text("session_frequency").notNull(),
    plannedTreatmentIntervention: text("planned_treatment_intervention").array(),
    otherTreatmentIntervention: text("other_treatment_intervention"),
    plannedTreatmentInterventionExplanation: text(
      "planned_treatment_intervention_explanation",
    ).notNull(),
    caseId: text("case_id").notNull(),
  },
  (table) => [
    uniqueIndex("clinical_follow_up_treatment_plan_case_id_key").using("btree", table.caseId),
    foreignKey({
      columns: [table.caseId],
      foreignColumns: [clinicalScreeningInfo.id],
      name: "clinical_follow_up_treatment_plan_case_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const clinicalFollowUpTreatmentPlanAuditTrail = pgTable(
  "clinical_follow_up_treatment_plan_audit_trail",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("treatmentaudit")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    action: text().notNull(),
    userId: text("user_id").notNull(),
    beforeData: jsonb("before_data").$type<JsonValue>(),
    afterData: jsonb("after_data").$type<JsonValue>(),
    caseId: text("case_id").notNull(),
  },
  (table) => [
    index("clinical_follow_up_treatment_plan_audit_trail_user_id_idx").on(table.userId),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "clinical_follow_up_treatment_plan_audit_trail_user_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("clinical_follow_up_treatment_plan_audit_trail_case_id_idx").on(table.caseId),
    foreignKey({
      columns: [table.caseId],
      foreignColumns: [clinicalScreeningInfo.id],
      name: "clinical_follow_up_treatment_plan_audit_trail_case_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const adminUser = pgTable(
  "admin_users",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("admin")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    email: varchar({ length: 255 }).notNull(),
    adminName: varchar("name", { length: 255 }).notNull(),
    implementerId: varchar("implementer_id", { length: 255 }).notNull(),
    isSuperAdmin: boolean("is_super_admin").default(false).notNull(),
    team: adminTeamEnum(),
  },
  (table) => [
    uniqueIndex("admin_users_implementer_id_email_key").on(table.implementerId, table.email),
    index("admin_users_email_idx").on(table.email),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.id],
      name: "admin_users_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const opsUser = pgTable(
  "ops_users",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("opsuser")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    email: varchar({ length: 255 }).notNull(),
    name: varchar({ length: 255 }).notNull(),
    gender: varchar({ length: 10 }),
    droppedOut: boolean("dropped_out"),
    implementerId: varchar("implementer_id", { length: 255 }).notNull(),
    assignedHubId: varchar("assigned_hub_id", { length: 255 }),
  },
  (table) => [
    index("ops_users_implementer_id_idx").on(table.implementerId),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.id],
      name: "ops_users_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("ops_users_assigned_hub_id_idx").on(table.assignedHubId),
    foreignKey({
      columns: [table.assignedHubId],
      foreignColumns: [hub.id],
      name: "ops_users_assigned_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const clinicalCaseNotes = pgTable(
  "clinical_case_notes",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("casenote")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    presentingIssues: text("presenting_issues").notNull(),
    orsAssessment: integer("ors_assessment").notNull(),
    riskLevel: text("risk_level").notNull(),
    necessaryConditions: text("necessary_conditions").notNull(),
    treatmentInterventions: text("treatment_interventions").array(),
    otherIntervention: text("other_intervention").notNull(),
    interventionExplanation: text("intervention_explanation").notNull(),
    studentResponseExplanations: text("student_response_explanations").notNull(),
    followUpPlan: followUpPlanOptionsEnum("follow_up_plan").notNull(),
    followUpPlanExplanation: text("follow_up_plan_explanation").notNull(),
    caseId: text("case_id").notNull(),
    sessionId: text("session_id").notNull(),
    createdBy: text("created_by").notNull(),
  },
  (table) => [
    uniqueIndex("clinical_case_notes_case_id_session_id_key").using(
      "btree",
      table.caseId,
      table.sessionId,
    ),
    foreignKey({
      columns: [table.caseId],
      foreignColumns: [clinicalScreeningInfo.id],
      name: "clinical_case_notes_case_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("clinical_case_notes_session_id_idx").on(table.sessionId),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [clinicalSessionAttendance.id],
      name: "clinical_case_notes_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("clinical_case_notes_created_by_idx").on(table.createdBy),
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [user.id],
      name: "clinical_case_notes_created_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const clinicalCaseTermination = pgTable(
  "clinical_case_termination",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("casetermination")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    terminationDate: timestamp("termination_date", { withTimezone: true, mode: "date" }).notNull(),
    terminationReason: text("termination_reason").notNull(),
    terminationReasonExplanation: text("termination_reason_explanation").notNull(),
    caseId: text("case_id").notNull(),
    sessionId: text("session_id").notNull(),
    createdBy: text("created_by").notNull(),
  },
  (table) => [
    index("clinical_case_termination_case_id_idx").on(table.caseId),
    index("clinical_case_termination_session_id_case_id_idx").on(table.sessionId, table.caseId),
    foreignKey({
      columns: [table.caseId],
      foreignColumns: [clinicalScreeningInfo.id],
      name: "clinical_case_termination_case_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    // The termination's session must be a session of the same case.
    foreignKey({
      columns: [table.sessionId, table.caseId],
      foreignColumns: [clinicalSessionAttendance.id, clinicalSessionAttendance.caseId],
      name: "clinical_case_termination_session_id_case_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("clinical_case_termination_created_by_idx").on(table.createdBy),
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [user.id],
      name: "clinical_case_termination_created_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

// Reopening a terminated case keeps its termination; the reason sits here.
export const clinicalCaseReopening = pgTable(
  "clinical_case_reopenings",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("casereopening")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    caseId: text("case_id").notNull(),
    // Null for 2024 cases that were terminated without a termination record.
    terminationId: text("termination_id"),
    reason: text().notNull(),
    createdBy: text("created_by").notNull(),
  },
  (table) => [
    index("clinical_case_reopenings_case_id_idx").on(table.caseId),
    uniqueIndex("clinical_case_reopenings_termination_id_key").on(table.terminationId),
    index("clinical_case_reopenings_created_by_idx").on(table.createdBy),
    check("clinical_case_reopenings_reason_check", sql`btrim(reason) <> ''`),
    foreignKey({
      columns: [table.caseId],
      foreignColumns: [clinicalScreeningInfo.id],
      name: "clinical_case_reopenings_case_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.terminationId],
      foreignColumns: [clinicalCaseTermination.id],
      name: "clinical_case_reopenings_termination_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [user.id],
      name: "clinical_case_reopenings_created_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

// The clinical lead reviews each termination and each reopening.
export const clinicalCaseReview = pgTable(
  "clinical_case_reviews",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("casereview")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    terminationId: text("termination_id"),
    reopeningId: text("reopening_id"),
    reviewedBy: text("reviewed_by"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [
    uniqueIndex("clinical_case_reviews_termination_id_key").on(table.terminationId),
    uniqueIndex("clinical_case_reviews_reopening_id_key").on(table.reopeningId),
    index("clinical_case_reviews_reviewed_by_idx").on(table.reviewedBy),
    check(
      "clinical_case_reviews_subject_check",
      sql`num_nonnulls(termination_id, reopening_id) = 1`,
    ),
    check(
      "clinical_case_reviews_reviewed_check",
      sql`(reviewed_by IS NULL) = (reviewed_at IS NULL)`,
    ),
    foreignKey({
      columns: [table.terminationId],
      foreignColumns: [clinicalCaseTermination.id],
      name: "clinical_case_reviews_termination_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      columns: [table.reopeningId],
      foreignColumns: [clinicalCaseReopening.id],
      name: "clinical_case_reviews_reopening_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      columns: [table.reviewedBy],
      foreignColumns: [user.id],
      name: "clinical_case_reviews_reviewed_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const clinicalLead = pgTable(
  "clinical_leads",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("clinicallead")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    clinicalLeadName: varchar("clinical_lead_name", { length: 255 }).notNull(),
    clinicalLeadEmail: varchar("clinical_lead_email", { length: 255 }).notNull(),
    county: varchar({ length: 255 }),
    subCounty: varchar("sub_county", { length: 255 }),
    dateOfBirth: date("date_of_birth", { mode: "date" }),
    gender: varchar({ length: 10 }),
    droppedOut: boolean("dropped_out"),
    assignedHubId: varchar("assigned_hub_id", { length: 255 }).notNull(),
    implementerId: varchar("implementer_id", { length: 255 }).notNull(),
    cellNumber: varchar("cell_number", { length: 255 }),
  },
  (table) => [
    index("clinical_leads_assigned_hub_id_idx").on(table.assignedHubId),
    foreignKey({
      columns: [table.assignedHubId],
      foreignColumns: [hub.id],
      name: "clinical_leads_assigned_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("clinical_leads_implementer_id_idx").on(table.implementerId),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.id],
      name: "clinical_leads_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const clinicalTeam = pgTable(
  "clinical_teams",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("clinicalteam")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    name: varchar({ length: 255 }).notNull(),
    email: varchar({ length: 255 }).notNull(),
    cellNumber: varchar("cell_number", { length: 255 }),
    assignedHubId: varchar("assigned_hub_id", { length: 255 }),
    implementerId: varchar("implementer_id", { length: 255 }).notNull(),
  },
  (table) => [
    index("clinical_teams_assigned_hub_id_idx").on(table.assignedHubId),
    foreignKey({
      columns: [table.assignedHubId],
      foreignColumns: [hub.id],
      name: "clinical_teams_assigned_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("clinical_teams_implementer_id_idx").on(table.implementerId),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.id],
      name: "clinical_teams_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const teacher = pgTable(
  "teachers",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("tch")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { withTimezone: true, mode: "date" }),
    implementerId: varchar("implementer_id", { length: 255 }).notNull(),
    schoolId: varchar("school_id", { length: 255 }).notNull(),
    teacherName: text("teacher_name").notNull(),
    teacherEmail: text("teacher_email").notNull(),
    cellNumber: text("cell_number"),
    title: text(),
    confidentialityAcceptedAt: timestamp("confidentiality_accepted_at", {
      withTimezone: true,
      mode: "date",
    }),
    addedByClinicalLeadId: text("added_by_clinical_lead_id"),
  },
  (table) => [
    uniqueIndex("teachers_school_id_active_key")
      .on(table.schoolId)
      .where(sql`${table.archivedAt} IS NULL`),
    index("teachers_implementer_id_idx").on(table.implementerId),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.id],
      name: "teachers_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("teachers_school_id_idx").on(table.schoolId),
    foreignKey({
      columns: [table.schoolId],
      foreignColumns: [school.id],
      name: "teachers_school_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("teachers_added_by_clinical_lead_id_idx").on(table.addedByClinicalLeadId),
    foreignKey({
      columns: [table.addedByClinicalLeadId],
      foreignColumns: [clinicalLead.id],
      name: "teachers_added_by_clinical_lead_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

// Where the clinical team refers students. Each facility has its own mental health contact, whom
// the clinical team phones.
export const referralFacility = pgTable(
  "referral_facilities",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("fac")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { withTimezone: true, mode: "date" }),
    hubId: varchar("hub_id", { length: 255 }).notNull(),
    name: text().notNull(),
    county: text(),
    subCounty: text("sub_county"),
    level: smallint(),
    ownership: facilityOwnershipEnum().notNull(),
    address: text(),
    hours: text(),
    services: facilityServiceEnum()
      .array()
      .default(sql`'{}'`)
      .notNull(),
    mentalHealthContactName: text("mental_health_contact_name").notNull(),
    mentalHealthContactPhone: text("mental_health_contact_phone").notNull(),
    mentalHealthContactEmail: text("mental_health_contact_email"),
    handlesEmergencies: boolean("handles_emergencies").default(false).notNull(),
    emergencyPhone: text("emergency_phone"),
  },
  (table) => [
    index("referral_facilities_hub_id_idx").on(table.hubId),
    foreignKey({
      columns: [table.hubId],
      foreignColumns: [hub.id],
      name: "referral_facilities_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    check("referral_facilities_level_check", sql`${table.level} BETWEEN 2 AND 6`),
    check(
      "referral_facilities_emergency_phone_check",
      sql`NOT ${table.handlesEmergencies} OR ${table.emergencyPhone} IS NOT NULL`,
    ),
  ],
);

const CLINICAL_TEAM_STATUSES = sql.raw(
  "'SUBMITTED', 'INFO_NEEDED', 'ACCEPTED', 'FACILITY_ASSIGNED', 'APPOINTMENT_SET', 'DID_NOT_ATTEND', 'SEEN', 'IN_CARE', 'REFERRED_ONWARD', 'CARE_COMPLETED'",
);
const FACILITY_STATUSES = sql.raw(
  "'FACILITY_ASSIGNED', 'APPOINTMENT_SET', 'DID_NOT_ATTEND', 'SEEN', 'IN_CARE', 'REFERRED_ONWARD', 'CARE_COMPLETED'",
);
const SEEN_STATUSES = sql.raw("'SEEN', 'IN_CARE', 'REFERRED_ONWARD', 'CARE_COMPLETED'");

export const teacherReferralReference = pgSequence("teacher_referral_reference_seq");

// The row holds the current state only; who did what and when is in teacher_referral_events. Hub,
// project and implementer are read through the school.
export const teacherReferral = pgTable(
  "teacher_referrals",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("tref")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    // At least five digits (SHR-00042), and more past SHR-99999. lpad would cut a longer number, so
    // the pattern keeps the last five digits or more, dropping only the padding zeros not needed.
    reference: text()
      .default(
        sql`('SHR-' || substring('0000' || nextval('teacher_referral_reference_seq') from '0*([0-9]{5,})$'))`,
      )
      .notNull(),
    origin: teacherReferralOriginEnum().notNull(),
    enteredFromPaper: boolean("entered_from_paper").default(false).notNull(),
    schoolId: varchar("school_id", { length: 255 }).notNull(),
    studentId: varchar("student_id", { length: 255 }).notNull(),
    boarding: boolean(),
    guardianContact: text("guardian_contact"),
    caseId: text("case_id"),
    clinicalLeadId: text("clinical_lead_id"),
    urgency: referralUrgencyEnum().notNull(),
    service: referralServiceEnum().notNull(),
    signs: text()
      .array()
      .default(sql`'{}'`)
      .notNull(),
    concernNote: text("concern_note"),
    askedAboutSuicide: boolean("asked_about_suicide"),
    abuseConcern: boolean("abuse_concern"),
    reportedToPrincipal: boolean("reported_to_principal"),
    parentMayHarm: boolean("parent_may_harm"),
    sexualAssault72h: boolean("sexual_assault_72h"),
    principalApproved: boolean("principal_approved"),
    studentAssent: boolean("student_assent"),
    parentConsent: parentConsentEnum("parent_consent"),
    consentWitness: text("consent_witness"),
    shaStatus: shaStatusEnum("sha_status"),
    escort: text(),
    followUpDate: date("follow_up_date", { mode: "date" }),
    status: teacherReferralStatusEnum().notNull(),
    facilityId: text("facility_id"),
    facilityHow: text("facility_how"),
    facilityContactPerson: text("facility_contact_person"),
    appointmentAt: timestamp("appointment_at", { withTimezone: true, mode: "date" }),
    appointmentWith: text("appointment_with"),
    appointmentBring: text("appointment_bring"),
    referredOnwardTo: text("referred_onward_to"),
    infoRequest: text("info_request"),
    feedbackNextStep: text("feedback_next_step"),
    feedbackSchoolSupport: text("feedback_school_support"),
    closureOutcome: referralClosureOutcomeEnum("closure_outcome"),
    selfNavReason: text("self_nav_reason"),
    submittedAt: timestamp("submitted_at", { withTimezone: true, mode: "date" }),
    // The clock stops while the referral waits on the teacher. When the teacher answers, the time
    // since info_requested_at is added to paused_for and info_requested_at is cleared. An emergency
    // the teacher reports on a referral the clinical team holds also sets it (flagAsEmergency).
    infoRequestedAt: timestamp("info_requested_at", { withTimezone: true, mode: "date" }),
    pausedFor: interval("paused_for")
      .default(sql`'0'`)
      .notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true, mode: "date" }),
    closedAt: timestamp("closed_at", { withTimezone: true, mode: "date" }),
    // Overdue is "status NOT IN ('INFO_NEEDED', 'CLOSED') AND first_seen_at IS NULL AND due_at <
    // now()", a query condition. The sum is done in UTC because Postgres refuses timestamptz +
    // interval in a generated column (it is not immutable); UTC has no daylight saving, so the
    // result is exact.
    dueAt: timestamp("due_at", { withTimezone: true, mode: "date" }).generatedAlwaysAs(
      sql`((submitted_at AT TIME ZONE 'UTC') + CASE urgency WHEN 'EMERGENCY' THEN interval '1 hour' WHEN 'URGENT' THEN interval '72 hours' WHEN 'PRIORITY' THEN interval '168 hours' ELSE interval '720 hours' END + paused_for) AT TIME ZONE 'UTC'`,
    ),
  },
  (table) => [
    uniqueIndex("teacher_referrals_reference_key").on(table.reference),
    index("teacher_referrals_school_id_status_idx").on(table.schoolId, table.status),
    index("teacher_referrals_status_due_at_idx").on(table.status, table.dueAt),
    foreignKey({
      columns: [table.schoolId],
      foreignColumns: [school.id],
      name: "teacher_referrals_school_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    // A trigger refuses a referral for a student of another school, and a move of a student with an
    // open referral to another school. A closed referral keeps the school it was made at.
    index("teacher_referrals_student_id_school_id_idx").on(table.studentId, table.schoolId),
    foreignKey({
      columns: [table.studentId],
      foreignColumns: [student.id],
      name: "teacher_referrals_student_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    // The case is the same student's. Also serves the Referral tag lookup on a case.
    index("teacher_referrals_case_id_student_id_idx").on(table.caseId, table.studentId),
    foreignKey({
      columns: [table.caseId, table.studentId],
      foreignColumns: [clinicalScreeningInfo.id, clinicalScreeningInfo.studentId],
      name: "teacher_referrals_case_id_student_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    uniqueIndex("teacher_referrals_case_id_open_key")
      .on(table.caseId)
      .where(sql`${table.status} <> 'CLOSED'`),
    index("teacher_referrals_clinical_lead_id_idx").on(table.clinicalLeadId),
    foreignKey({
      columns: [table.clinicalLeadId],
      foreignColumns: [clinicalLead.id],
      name: "teacher_referrals_clinical_lead_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("teacher_referrals_facility_id_idx").on(table.facilityId),
    foreignKey({
      columns: [table.facilityId],
      foreignColumns: [referralFacility.id],
      name: "teacher_referrals_facility_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    check(
      "teacher_referrals_brief_origin_check",
      sql`${table.origin} <> 'CLINICAL_LEAD' OR (${table.caseId} IS NOT NULL AND ${table.clinicalLeadId} IS NOT NULL)`,
    ),
    check(
      "teacher_referrals_consent_witness_check",
      sql`${table.parentConsent} <> 'PHONE_WITNESSED' OR ${table.consentWitness} IS NOT NULL`,
    ),
    check(
      "teacher_referrals_submitted_at_check",
      sql`${table.status} NOT IN (${CLINICAL_TEAM_STATUSES}) OR ${table.submittedAt} IS NOT NULL`,
    ),
    check(
      "teacher_referrals_facility_id_check",
      sql`${table.status} NOT IN (${FACILITY_STATUSES}) OR ${table.facilityId} IS NOT NULL`,
    ),
    check(
      "teacher_referrals_appointment_at_check",
      sql`${table.status} <> 'APPOINTMENT_SET' OR ${table.appointmentAt} IS NOT NULL`,
    ),
    check(
      "teacher_referrals_first_seen_at_check",
      sql`${table.status} NOT IN (${SEEN_STATUSES}) OR ${table.firstSeenAt} IS NOT NULL`,
    ),
    check(
      "teacher_referrals_info_requested_at_check",
      sql`(${table.status} = 'INFO_NEEDED') = (${table.infoRequestedAt} IS NOT NULL)`,
    ),
    check("teacher_referrals_paused_for_check", sql`${table.pausedFor} >= interval '0'`),
    check(
      "teacher_referrals_closed_at_check",
      sql`(${table.status} = 'CLOSED') = (${table.closedAt} IS NOT NULL)`,
    ),
    check(
      "teacher_referrals_closure_outcome_check",
      sql`${table.status} <> 'CLOSED' OR ${table.closureOutcome} IS NOT NULL`,
    ),
  ],
);

// Written by a clinical lead when they escalate a case, for the teacher to read. Rows are never
// updated.
export const teacherReferralBrief = pgTable(
  "teacher_referral_briefs",
  {
    referralId: text("referral_id").primaryKey().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    parentScript: text("parent_script"),
    studentScript: text("student_script"),
    warningSigns: text("warning_signs"),
    doNotDisclose: text("do_not_disclose"),
    practicalNotes: text("practical_notes"),
  },
  (table) => [
    foreignKey({
      columns: [table.referralId],
      foreignColumns: [teacherReferral.id],
      name: "teacher_referral_briefs_referral_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
);

// The clinical lead's note on an escalated case, for the clinical team only. Not on the brief, so a
// teacher's query that loads the brief cannot return it. Rows are never updated.
export const teacherReferralClinicalNote = pgTable(
  "teacher_referral_clinical_notes",
  {
    referralId: text("referral_id").primaryKey().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    note: text().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.referralId],
      foreignColumns: [teacherReferral.id],
      name: "teacher_referral_clinical_notes_referral_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
);

// The referral's timeline. Rows are never updated.
export const teacherReferralEvent = pgTable(
  "teacher_referral_events",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("trev")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    // When the step happened: backdated only for referrals entered from paper.
    occurredAt: timestamp("occurred_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    referralId: text("referral_id").notNull(),
    actorRole: implementerRoleEnum("actor_role").notNull(),
    actorId: text("actor_id").notNull(),
    type: teacherReferralEventTypeEnum().notNull(),
    audience: referralEventAudienceEnum().notNull(),
    fromStatus: teacherReferralStatusEnum("from_status"),
    toStatus: teacherReferralStatusEnum("to_status"),
    payload: jsonb().$type<JsonValue>(),
  },
  (table) => [
    index("teacher_referral_events_referral_id_occurred_at_idx").on(
      table.referralId,
      table.occurredAt,
    ),
    foreignKey({
      columns: [table.referralId],
      foreignColumns: [teacherReferral.id],
      name: "teacher_referral_events_referral_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
);

export const teacherReferralFollowUp = pgTable(
  "teacher_referral_follow_ups",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("trfu")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    referralId: text("referral_id").notNull(),
    loggedByTeacherId: text("logged_by_teacher_id").notNull(),
    type: referralFollowUpTypeEnum().notNull(),
    followUpDate: date("follow_up_date", { mode: "date" }).notNull(),
    stillInCare: boolean("still_in_care"),
    seenAtFacility: boolean("seen_at_facility"),
    schoolAttendance: schoolAttendanceEnum("school_attendance"),
    studentRating: smallint("student_rating"),
    note: text(),
    concernRaised: boolean("concern_raised").default(false).notNull(),
  },
  (table) => [
    index("teacher_referral_follow_ups_referral_id_idx").on(table.referralId),
    foreignKey({
      columns: [table.referralId],
      foreignColumns: [teacherReferral.id],
      name: "teacher_referral_follow_ups_referral_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    index("teacher_referral_follow_ups_logged_by_teacher_id_idx").on(table.loggedByTeacherId),
    foreignKey({
      columns: [table.loggedByTeacherId],
      foreignColumns: [teacher.id],
      name: "teacher_referral_follow_ups_logged_by_teacher_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    check(
      "teacher_referral_follow_ups_student_rating_check",
      sql`${table.studentRating} BETWEEN 1 AND 5`,
    ),
  ],
);

// Research surveys. A survey has versions, and each version holds its whole form as one document.
// Only a DRAFT version changes: the guard trigger in the survey migration freezes every other one.
export const survey = pgTable(
  "surveys",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("survey")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    implementerId: varchar("implementer_id", { length: 255 }).notNull(),
    projectId: text("project_id").notNull(),
    // Printed in every questionnaire serial and page code, so unique across implementers.
    code: varchar({ length: 16 }).notNull(),
    title: varchar({ length: 255 }).notNull(),
    description: text(),
    status: surveyStatusEnum().default(SurveyStatus.DRAFT).notNull(),
    createdBy: varchar("created_by", { length: 255 }).notNull(),
    // The next serial number to issue. A print run takes a block of numbers by incrementing it,
    // which locks the row, so concurrent runs get disjoint serials.
    nextSerial: integer("next_serial").default(1).notNull(),
  },
  (table) => [
    uniqueIndex("surveys_code_key").on(table.code),
    check("surveys_next_serial_check", sql`${table.nextSerial} >= 1`),
    index("surveys_implementer_id_project_id_idx").on(table.implementerId, table.projectId),
    index("surveys_project_id_idx").on(table.projectId),
    index("surveys_created_by_idx").on(table.createdBy),
    foreignKey({
      columns: [table.implementerId],
      foreignColumns: [implementer.id],
      name: "surveys_implementer_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [project.id],
      name: "surveys_project_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [user.id],
      name: "surveys_created_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const surveyVersion = pgTable(
  "survey_versions",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("surveyversion")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    surveyId: text("survey_id").notNull(),
    versionNumber: integer("version_number").notNull(),
    status: surveyVersionStatusEnum().default(SurveyVersionStatus.DRAFT).notNull(),
    // The version this one was copied from, if any.
    basedOnVersionId: text("based_on_version_id"),
    createdBy: varchar("created_by", { length: 255 }).notNull(),
    // The whole form, in print order. No default, so every insert says where its form came from.
    form: jsonb().$type<SurveyForm>().notNull(),
    // Bumped by every save of a draft's form, so a save from a stale copy is refused.
    revision: integer().default(0).notNull(),
    // Set together by publishing, never before: the per-copy header fields chosen, the print layout
    // laid out from the form with them, the engine version that laid it out, and who published.
    // Versions published before layouts existed have none.
    prefill: surveyVersionPrefillEnum(),
    layout: jsonb().$type<Layout>(),
    layoutEngineVersion: integer("layout_engine_version"),
    publishedAt: timestamp("published_at", { withTimezone: true, mode: "date" }),
    publishedBy: varchar("published_by", { length: 255 }),
  },
  (table) => [
    uniqueIndex("survey_versions_survey_id_version_number_key").on(
      table.surveyId,
      table.versionNumber,
    ),
    // A survey has at most one draft at a time.
    uniqueIndex("survey_versions_one_draft_per_survey_key")
      .on(table.surveyId)
      .where(sql`${table.status} = 'DRAFT'`),
    // The target of the questionnaires' (version_id, survey_id) key.
    uniqueIndex("survey_versions_id_survey_id_key").on(table.id, table.surveyId),
    index("survey_versions_based_on_version_id_idx").on(table.basedOnVersionId),
    index("survey_versions_created_by_idx").on(table.createdBy),
    index("survey_versions_published_by_idx").on(table.publishedBy),
    check("survey_versions_version_number_check", sql`${table.versionNumber} >= 1`),
    // A backstop against a writer storing something that is not a form; the builder validates the rest.
    check(
      "survey_versions_form_check",
      sql`${table.form}->>'format' = '1' and jsonb_typeof(${table.form}->'pages') = 'array'`,
    ),
    // Publishing sets all of these at once, on a version leaving DRAFT, with the layout laid out
    // for the stored prefill.
    check(
      "survey_versions_publish_check",
      sql`(${table.layout} IS NULL) = (${table.prefill} IS NULL) AND (${table.layout} IS NULL) = (${table.layoutEngineVersion} IS NULL) AND (${table.layout} IS NULL) = (${table.publishedAt} IS NULL) AND (${table.layout} IS NULL) = (${table.publishedBy} IS NULL) AND (${table.layout} IS NULL OR (${table.status} <> 'DRAFT' AND ${table.layout}->>'prefill' = ${table.prefill}::text))`,
    ),
    foreignKey({
      columns: [table.surveyId],
      foreignColumns: [survey.id],
      name: "survey_versions_survey_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      columns: [table.basedOnVersionId],
      foreignColumns: [table.id],
      name: "survey_versions_based_on_version_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("no action"),
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [user.id],
      name: "survey_versions_created_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.publishedBy],
      foreignColumns: [user.id],
      name: "survey_versions_published_by_fkey",
    })
      // Restrict, not cascade: the guard trigger freezes a published row, so a cascaded update
      // could never apply.
      .onUpdate("restrict")
      .onDelete("restrict"),
  ],
);

// A request to print copies of a published version for one hub. It reserves its serials and plans
// its files when it is made, and never changes afterwards (guard trigger); its files issue the
// copies and render them.
export const surveyPrintRun = pgTable(
  "survey_print_runs",
  {
    // Made by the client, one per request it confirms and kept while the page is open, so a request
    // resent after a lost reply finds its run.
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("surveyprintrun")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    versionId: text("version_id").notNull(),
    hubId: varchar("hub_id", { length: 255 }).notNull(),
    requestedBy: varchar("requested_by", { length: 255 }).notNull(),
    copyCount: integer("copy_count").notNull(),
    // Its copies are numbered firstSerialNumber to firstSerialNumber + copyCount - 1.
    firstSerialNumber: integer("first_serial_number").notNull(),
    // What the form asked for, from printRunRequestDigest, so a resubmitted id that asks for
    // something else is refused instead of answered with this run.
    requestDigest: text("request_digest").notNull(),
  },
  (table) => [
    // The target of the questionnaires' (print_run_id, version_id, hub_id) key.
    uniqueIndex("survey_print_runs_id_version_id_hub_id_key").on(
      table.id,
      table.versionId,
      table.hubId,
    ),
    index("survey_print_runs_version_id_idx").on(table.versionId),
    index("survey_print_runs_hub_id_created_at_idx").on(table.hubId, table.createdAt),
    index("survey_print_runs_requested_by_idx").on(table.requestedBy),
    check("survey_print_runs_copy_count_check", sql`${table.copyCount} >= 1`),
    check("survey_print_runs_first_serial_number_check", sql`${table.firstSerialNumber} >= 1`),
    // Restrict on update, here and below: the guard triggers freeze these columns, so a cascaded
    // update could never apply.
    foreignKey({
      columns: [table.versionId],
      foreignColumns: [surveyVersion.id],
      name: "survey_print_runs_version_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("cascade"),
    foreignKey({
      columns: [table.hubId],
      foreignColumns: [hub.id],
      name: "survey_print_runs_hub_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.requestedBy],
      foreignColumns: [user.id],
      name: "survey_print_runs_requested_by_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
  ],
);

// One PDF of a run: a school's copies, or a part of them, at most MAX_COPIES_PER_FILE. Its plan
// (school, serials, students) is fixed when the run is made and checked against the run then
// (plan trigger); the job that issues its copies and renders it moves the rest (lib/survey/print-files.ts).
export const surveyPrintFile = pgTable(
  "survey_print_files",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("surveyprintfile")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    printRunId: text("print_run_id").notNull(),
    schoolId: varchar("school_id", { length: 255 }).notNull(),
    // 1, 2, ... among the run's files for the school.
    partNumber: integer("part_number").notNull(),
    // Its copies are numbered firstSerialNumber to firstSerialNumber + copyCount - 1.
    firstSerialNumber: integer("first_serial_number").notNull(),
    copyCount: integer("copy_count").notNull(),
    // Set exactly when the version prints student details: copy i is for studentIds[i], kept from
    // when the run was made, so a student who moves school afterwards still gets their copy.
    studentIds: varchar("student_ids", { length: 255 }).array(),
    status: surveyPrintStatusEnum().default(SurveyPrintStatus.QUEUED).notNull(),
    attempts: integer().default(0).notNull(),
    // Held by the worker rendering the file, until leasedUntil; a later worker may take it over.
    leaseToken: text("lease_token"),
    leasedUntil: timestamp("leased_until", { withTimezone: true, mode: "date" }),
    // A file queued again after a failed attempt is not claimed before this.
    retryAfter: timestamp("retry_after", { withTimezone: true, mode: "date" }),
    // When its copies and pages were inserted; they are inserted once.
    issuedAt: timestamp("issued_at", { withTimezone: true, mode: "date" }),
    byteSize: integer("byte_size"),
    renderedAt: timestamp("rendered_at", { withTimezone: true, mode: "date" }),
    // Why the last attempt failed, for operators; the run page shows only that it failed.
    error: text(),
  },
  (table) => [
    uniqueIndex("survey_print_files_print_run_id_first_serial_number_key").on(
      table.printRunId,
      table.firstSerialNumber,
    ),
    uniqueIndex("survey_print_files_print_run_id_school_id_part_number_key").on(
      table.printRunId,
      table.schoolId,
      table.partNumber,
    ),
    index("survey_print_files_school_id_idx").on(table.schoolId),
    // What a worker claims from: unfinished files, in the order they are claimed.
    index("survey_print_files_unfinished_idx")
      .on(table.attempts, table.createdAt, table.firstSerialNumber)
      .where(sql`${table.status} in ('QUEUED', 'RENDERING')`),
    check(
      "survey_print_files_copy_count_check",
      sql`${table.copyCount} between 1 and ${sql.raw(String(MAX_COPIES_PER_FILE))}`,
    ),
    check("survey_print_files_part_number_check", sql`${table.partNumber} >= 1`),
    check("survey_print_files_first_serial_number_check", sql`${table.firstSerialNumber} >= 1`),
    check(
      "survey_print_files_student_ids_check",
      sql`${table.studentIds} is null or cardinality(${table.studentIds}) = ${table.copyCount}`,
    ),
    check("survey_print_files_attempts_check", sql`${table.attempts} >= 0`),
    check(
      "survey_print_files_lease_check",
      sql`(${table.status} = 'RENDERING') = (${table.leaseToken} is not null and ${table.leasedUntil} is not null)`,
    ),
    check(
      "survey_print_files_ready_check",
      sql`(${table.status} = 'READY') = (${table.byteSize} is not null and ${table.renderedAt} is not null)`,
    ),
    check(
      "survey_print_files_issued_check",
      sql`${table.status} <> 'READY' or ${table.issuedAt} is not null`,
    ),
    foreignKey({
      columns: [table.printRunId],
      foreignColumns: [surveyPrintRun.id],
      name: "survey_print_files_print_run_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("cascade"),
    foreignKey({
      columns: [table.schoolId],
      foreignColumns: [school.id],
      name: "survey_print_files_school_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
  ],
);
// A scanned file a hub sent in, stored in the survey-scans bucket. Its hash is unique, so the same
// scan is never processed twice; the row is made before the upload, to hold the hash
// (lib/survey/scan-uploads.ts). Its hub gives its implementer and project.
export const surveyUpload = pgTable(
  "survey_uploads",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("surveyupload")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    hubId: varchar("hub_id", { length: 255 }).notNull(),
    uploadedBy: varchar("uploaded_by", { length: 255 }).notNull(),
    s3Key: text("s3_key").notNull(),
    fileName: text("file_name").notNull(),
    // Lowercase hex.
    sha256: text().notNull(),
    contentType: text("content_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    // Null until the pipeline counts the scan's pages.
    pageCount: integer("page_count"),
    status: surveyUploadStatusEnum().default(SurveyUploadStatus.PENDING).notNull(),
    error: text(),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true, mode: "date" }),
    attempt: integer().default(1).notNull(),
    lastHeartbeatAt: timestamp("last_heartbeat_at", { withTimezone: true, mode: "date" }),
    // The rest track telling the pipeline about the current attempt (lib/survey/pipeline-notify.ts).
    notifyTries: integer("notify_tries").default(0).notNull(),
    // When the next try is due. Null once the pipeline has the job, or once the tries ran out.
    notifyNextAt: timestamp("notify_next_at", { withTimezone: true, mode: "date" }),
    notifiedAt: timestamp("notified_at", { withTimezone: true, mode: "date" }),
    notifyError: text("notify_error"),
    // Past this, the unfinished job counts as stuck (lib/survey/pipeline-deadlines.ts).
    stuckAfter: timestamp("stuck_after", { withTimezone: true, mode: "date" }),
    // SDH started the current attempt itself, after the pipeline stopped the one before. Another
    // stop then waits for a person, so a pipeline that keeps stopping can't loop.
    rerunAutomatically: boolean("rerun_automatically").default(false).notNull(),
  },
  (table) => [
    uniqueIndex("survey_uploads_sha256_key").on(table.sha256),
    uniqueIndex("survey_uploads_s3_key_key").on(table.s3Key),
    index("survey_uploads_hub_id_uploaded_at_idx").on(table.hubId, table.uploadedAt),
    index("survey_uploads_uploaded_by_idx").on(table.uploadedBy),
    index("survey_uploads_status_notify_next_at_idx").on(table.status, table.notifyNextAt),
    check("survey_uploads_sha256_check", sql`${table.sha256} ~ '^[0-9a-f]{64}$'`),
    check("survey_uploads_byte_size_check", sql`${table.byteSize} > 0`),
    check("survey_uploads_attempt_check", sql`${table.attempt} >= 1`),
    check("survey_uploads_notify_tries_check", sql`${table.notifyTries} >= 0`),
    check(
      "survey_uploads_uploaded_check",
      sql`${table.status} = 'PENDING' or ${table.uploadedAt} is not null`,
    ),
    check(
      "survey_uploads_error_check",
      sql`(${table.status} = 'FAILED') = (${table.error} is not null)`,
    ),
    foreignKey({
      columns: [table.hubId],
      foreignColumns: [hub.id],
      name: "survey_uploads_hub_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.uploadedBy],
      foreignColumns: [user.id],
      name: "survey_uploads_uploaded_by_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
  ],
);

// One printed copy. Everything but its status is fixed when it is issued (guard trigger), and the
// issue trigger checks that its school was in its hub, and its student at its school, at that time.
export const surveyQuestionnaire = pgTable(
  "survey_questionnaires",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("surveyquestionnaire")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    surveyId: text("survey_id").notNull(),
    versionId: text("version_id").notNull(),
    printRunId: text("print_run_id").notNull(),
    // Printed on every page, as `BASE26-000017`.
    serial: varchar({ length: 32 }).notNull(),
    // The number in `serial`, which copies sort by: as text, `BASE26-1000000` sorts before
    // `BASE26-999999`.
    serialNumber: integer("serial_number").notNull(),
    hubId: varchar("hub_id", { length: 255 }).notNull(),
    schoolId: varchar("school_id", { length: 255 }).notNull(),
    // Set exactly when the version prints student details (issue trigger).
    studentId: varchar("student_id", { length: 255 }),
    status: surveyQuestionnaireStatusEnum().default(SurveyQuestionnaireStatus.ISSUED).notNull(),
  },
  (table) => [
    uniqueIndex("survey_questionnaires_survey_id_serial_key").on(table.surveyId, table.serial),
    uniqueIndex("survey_questionnaires_survey_id_serial_number_key").on(
      table.surveyId,
      table.serialNumber,
    ),
    index("survey_questionnaires_print_run_id_serial_number_idx").on(
      table.printRunId,
      table.serialNumber,
    ),
    uniqueIndex("survey_questionnaires_id_version_id_key").on(table.id, table.versionId),
    uniqueIndex("survey_questionnaires_print_run_id_student_id_key")
      .on(table.printRunId, table.studentId)
      .where(sql`${table.studentId} IS NOT NULL`),
    index("survey_questionnaires_print_run_id_version_id_hub_id_idx").on(
      table.printRunId,
      table.versionId,
      table.hubId,
    ),
    index("survey_questionnaires_version_id_survey_id_idx").on(table.versionId, table.surveyId),
    index("survey_questionnaires_school_id_idx").on(table.schoolId),
    index("survey_questionnaires_student_id_idx").on(table.studentId),
    check(
      "survey_questionnaires_serial_check",
      sql`${table.serial} ~ '^[A-Z][A-Z0-9]{1,9}-[0-9]{6,}$'`,
    ),
    check("survey_questionnaires_serial_number_check", sql`${table.serialNumber} >= 1`),
    check(
      "survey_questionnaires_serial_matches_number_check",
      sql`${table.serial} ~ ('-0*' || ${table.serialNumber} || '$')`,
    ),
    foreignKey({
      columns: [table.printRunId, table.versionId, table.hubId],
      foreignColumns: [surveyPrintRun.id, surveyPrintRun.versionId, surveyPrintRun.hubId],
      name: "survey_questionnaires_print_run_id_version_id_hub_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("cascade"),
    foreignKey({
      columns: [table.versionId, table.surveyId],
      foreignColumns: [surveyVersion.id, surveyVersion.surveyId],
      name: "survey_questionnaires_version_id_survey_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("cascade"),
    // Restrict both ways: a printed copy is history, so its school and student can be neither
    // renamed under it nor deleted.
    foreignKey({
      columns: [table.schoolId],
      foreignColumns: [school.id],
      name: "survey_questionnaires_school_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.studentId],
      foreignColumns: [student.id],
      name: "survey_questionnaires_student_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
  ],
);

// One printed page of a copy: only a page its version's layout prints (insert trigger). Pages
// never change.
export const surveyQuestionnairePage = pgTable(
  "survey_questionnaire_pages",
  {
    // Printed in the page's QR code.
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("surveyquestionnairepage")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    questionnaireId: text("questionnaire_id").notNull(),
    pageNumber: integer("page_number").notNull(),
    // `BASE26-000017-P3`: typed in when a QR code cannot be read.
    code: varchar({ length: 40 }).notNull(),
  },
  (table) => [
    uniqueIndex("survey_questionnaire_pages_questionnaire_id_page_number_key").on(
      table.questionnaireId,
      table.pageNumber,
    ),
    uniqueIndex("survey_questionnaire_pages_code_key").on(table.code),
    check("survey_questionnaire_pages_page_number_check", sql`${table.pageNumber} >= 1`),
    check(
      "survey_questionnaire_pages_code_check",
      sql`${table.code} ~ ('-P' || ${table.pageNumber} || '$')`,
    ),
    foreignKey({
      columns: [table.questionnaireId],
      foreignColumns: [surveyQuestionnaire.id],
      name: "survey_questionnaire_pages_questionnaire_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("cascade"),
  ],
);

// One answer field a published version prints: a question's key, or `key.row` for a grid row. The
// database writes them from the stored layout when the version is published (0055).
export const surveyVersionField = pgTable(
  "survey_version_fields",
  {
    versionId: text("version_id").notNull(),
    field: text().notNull(),
    pageNumber: integer("page_number").notNull(),
    kind: surveyFieldKindEnum().notNull(),
  },
  (table) => [
    primaryKey({ name: "survey_version_fields_pkey", columns: [table.versionId, table.field] }),
    check("survey_version_fields_page_number_check", sql`${table.pageNumber} >= 1`),
    foreignKey({
      columns: [table.versionId],
      foreignColumns: [surveyVersion.id],
      name: "survey_version_fields_version_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("cascade"),
  ],
);

// Each page image the pipeline was given an upload link for, as it described it. A page post names
// one by its checksum; the SDH checks the stored object against it, and an aligned page's aspect
// ratio against A4, since the post itself carries neither.
export const surveyScanPageImage = pgTable(
  "survey_scan_page_images",
  {
    uploadId: text("upload_id").notNull(),
    attempt: integer().notNull(),
    pageIndex: integer("page_index").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    byteSize: integer("byte_size").notNull(),
    // Lowercase hex.
    sha256: text().notNull(),
    width: integer().notNull(),
    height: integer().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.uploadId, table.attempt, table.pageIndex, table.sha256] }),
    check("survey_scan_page_images_attempt_check", sql`${table.attempt} >= 1`),
    check("survey_scan_page_images_page_index_check", sql`${table.pageIndex} >= 0`),
    check("survey_scan_page_images_byte_size_check", sql`${table.byteSize} > 0`),
    check("survey_scan_page_images_sha256_check", sql`${table.sha256} ~ '^[0-9a-f]{64}$'`),
    check("survey_scan_page_images_size_check", sql`${table.width} > 0 AND ${table.height} > 0`),
    foreignKey({
      columns: [table.uploadId],
      foreignColumns: [surveyUpload.id],
      name: "survey_scan_page_images_upload_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("cascade"),
  ],
);
// One page of an upload. A REJECTED scan may have no printed page: a cover sheet, a blank, another
// form.
export const surveyScanPage = pgTable(
  "survey_scan_pages",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("surveyscanpage")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    uploadId: text("upload_id").notNull(),
    pageIndex: integer("page_index").notNull(),
    attempt: integer().default(1).notNull(),
    imageS3Key: text("image_s3_key"),
    aligned: boolean(),
    questionnairePageId: text("questionnaire_page_id"),
    status: surveyScanPageStatusEnum().notNull(),
    rejectedReason: surveyScanRejectionEnum("rejected_reason"),
    duplicateOfId: text("duplicate_of_id"),
    postedResult: jsonb("posted_result").$type<ReadPage | FailedPage>().notNull(),
    postedSha256: text("posted_sha256").notNull(),
  },
  (table) => [
    uniqueIndex("survey_scan_pages_upload_id_page_index_key").on(table.uploadId, table.pageIndex),
    uniqueIndex("survey_scan_pages_one_match_per_page_key")
      .on(table.questionnairePageId)
      .where(sql`${table.status} = 'MATCHED'`),
    // For the foreign key: a partial index doesn't serve it.
    index("survey_scan_pages_questionnaire_page_id_idx").on(table.questionnairePageId),
    // What a duplicate points at, so it can only be a scan of its own page.
    unique("survey_scan_pages_id_questionnaire_page_id_key").on(
      table.id,
      table.questionnairePageId,
    ),
    index("survey_scan_pages_duplicate_of_id_questionnaire_page_id_idx").on(
      table.duplicateOfId,
      table.questionnairePageId,
    ),
    check("survey_scan_pages_page_index_check", sql`${table.pageIndex} >= 0`),
    check("survey_scan_pages_attempt_check", sql`${table.attempt} >= 1`),
    check("survey_scan_pages_posted_sha256_check", sql`${table.postedSha256} ~ '^[0-9a-f]{64}$'`),
    check(
      "survey_scan_pages_posted_result_check",
      sql`jsonb_typeof(${table.postedResult}) = 'object'`,
    ),
    check(
      "survey_scan_pages_rejected_check",
      sql`(${table.status} = 'REJECTED') = (${table.rejectedReason} IS NOT NULL)
        AND (${table.rejectedReason} IS NOT DISTINCT FROM 'UNREADABLE') = (${table.imageS3Key} IS NULL)
        AND (${table.imageS3Key} IS NULL) = (${table.aligned} IS NULL)`,
    ),
    check(
      "survey_scan_pages_duplicate_check",
      sql`(${table.status} = 'DUPLICATE') = (${table.duplicateOfId} IS NOT NULL)`,
    ),
    check("survey_scan_pages_not_own_duplicate_check", sql`${table.duplicateOfId} <> ${table.id}`),
    check(
      "survey_scan_pages_identified_check",
      sql`CASE ${table.status}
        WHEN 'UNIDENTIFIED' THEN ${table.questionnairePageId} IS NULL
        WHEN 'REJECTED' THEN (${table.rejectedReason} IN (${sql.raw(SCAN_REJECTIONS_NAMING_A_PAGE.map((reason) => `'${reason}'`).join(", "))})) = (${table.questionnairePageId} IS NOT NULL)
        ELSE ${table.questionnairePageId} IS NOT NULL
      END`,
    ),
    foreignKey({
      columns: [table.uploadId],
      foreignColumns: [surveyUpload.id],
      name: "survey_scan_pages_upload_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("cascade"),
    foreignKey({
      columns: [table.questionnairePageId],
      foreignColumns: [surveyQuestionnairePage.id],
      name: "survey_scan_pages_questionnaire_page_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
    // An upload whose scan another upload's scan duplicates can't be deleted until that duplicate
    // is resolved.
    foreignKey({
      columns: [table.duplicateOfId, table.questionnairePageId],
      foreignColumns: [table.id, table.questionnairePageId],
      name: "survey_scan_pages_duplicate_of_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
  ],
);

// The answer to one field of one copy. Restrict throughout: an answer is collected data, so what it
// belongs to can't be deleted from under it.
export const surveyAnswer = pgTable(
  "survey_answers",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("surveyanswer")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    questionnaireId: text("questionnaire_id").notNull(),
    versionId: text("version_id").notNull(),
    field: text().notNull(),
    scanPageId: text("scan_page_id"),
    // What the pipeline read, kept beside `value` so a reviewer sees both.
    recognizedValue: jsonb("recognized_value").$type<JsonValue>(),
    confidence: doublePrecision(),
    readStatus: surveyAnswerReadStatusEnum("read_status"),
    readDetail: jsonb("read_detail").$type<FieldReadDetail>(),
    value: jsonb().$type<JsonValue>(),
    source: surveyAnswerSourceEnum().notNull(),
    reviewStatus: surveyAnswerReviewStatusEnum("review_status").notNull(),
    flags: text()
      .array()
      .default(sql`'{}'::text[]`)
      .notNull(),
    reviewedBy: text("reviewed_by"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [
    // A copy has one version, so this is one answer per copy and field. Leading with
    // (questionnaire_id, version_id), it is also the foreign key's index.
    uniqueIndex("survey_answers_questionnaire_id_version_id_field_key").on(
      table.questionnaireId,
      table.versionId,
      table.field,
    ),
    index("survey_answers_version_id_field_idx").on(table.versionId, table.field),
    index("survey_answers_scan_page_id_idx").on(table.scanPageId),
    index("survey_answers_reviewed_by_idx").on(table.reviewedBy),
    // The review queue reads only answers waiting for a person, a small share of all answers.
    index("survey_answers_needs_review_idx")
      .on(table.questionnaireId)
      .where(sql`${table.reviewStatus} = 'NEEDS_REVIEW'`),
    // A blank answer is SQL null, never JSON null.
    check(
      "survey_answers_no_json_null_check",
      sql`jsonb_typeof(${table.value}) IS DISTINCT FROM 'null' AND jsonb_typeof(${table.recognizedValue}) IS DISTINCT FROM 'null'`,
    ),
    check(
      "survey_answers_confidence_check",
      sql`${table.confidence} IS NULL OR ${table.confidence} BETWEEN 0 AND 1`,
    ),
    check(
      "survey_answers_pipeline_check",
      sql`${table.source} <> 'PIPELINE' OR (${table.scanPageId} IS NOT NULL AND ${table.readStatus} IS NOT NULL)`,
    ),
    check(
      "survey_answers_read_status_check",
      sql`${table.readStatus} IS NULL OR (${table.readStatus} = 'OK') = (${table.recognizedValue} IS NOT NULL)`,
    ),
    check(
      "survey_answers_read_detail_check",
      sql`${table.readDetail} IS NULL OR jsonb_typeof(${table.readDetail}) = 'object'`,
    ),
    // A typed-in answer is a reviewer's, so it is reviewed by them.
    check(
      "survey_answers_manual_check",
      sql`${table.source} <> 'MANUAL' OR (${table.recognizedValue} IS NULL AND ${table.confidence} IS NULL AND ${table.readStatus} IS NULL AND ${table.readDetail} IS NULL AND ${table.reviewStatus} IN ('VERIFIED', 'CORRECTED'))`,
    ),
    check(
      "survey_answers_reviewed_check",
      sql`(${table.reviewStatus} IN ('VERIFIED', 'CORRECTED')) = (${table.reviewedBy} IS NOT NULL) AND (${table.reviewedBy} IS NULL) = (${table.reviewedAt} IS NULL)`,
    ),
    foreignKey({
      columns: [table.questionnaireId, table.versionId],
      foreignColumns: [surveyQuestionnaire.id, surveyQuestionnaire.versionId],
      name: "survey_answers_questionnaire_id_version_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.versionId, table.field],
      foreignColumns: [surveyVersionField.versionId, surveyVersionField.field],
      name: "survey_answers_version_id_field_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.scanPageId],
      foreignColumns: [surveyScanPage.id],
      name: "survey_answers_scan_page_id_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.reviewedBy],
      foreignColumns: [user.id],
      name: "survey_answers_reviewed_by_fkey",
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
  ],
);

export const surveyFieldKindReview = pgTable("survey_field_kind_reviews", {
  kind: surveyFieldKindEnum().primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .default(sql`CURRENT_TIMESTAMP`)
    .notNull(),
});

// Append-only history of every change to survey data; a trigger rejects UPDATE and DELETE. No
// foreign keys to the surveys tables, so the history outlives what it records.
export const surveyAuditEvent = pgTable(
  "survey_audit_events",
  {
    id: bigserial({ mode: "number" }).primaryKey(),
    occurredAt: timestamp("occurred_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    actorKind: surveyAuditActorEnum("actor_kind").notNull(),
    actorUserId: varchar("actor_user_id", { length: 255 }),
    surveyId: text("survey_id"),
    entityType: varchar("entity_type", { length: 64 }).notNull(),
    entityId: text("entity_id").notNull(),
    action: varchar({ length: 64 }).notNull(),
    before: jsonb().$type<JsonValue>(),
    after: jsonb().$type<JsonValue>(),
    reason: text(),
  },
  (table) => [
    index("survey_audit_events_entity_type_entity_id_idx").on(table.entityType, table.entityId),
    index("survey_audit_events_survey_id_occurred_at_idx").on(table.surveyId, table.occurredAt),
    index("survey_audit_events_actor_user_id_idx").on(table.actorUserId),
    check(
      "survey_audit_events_actor_check",
      sql`(${table.actorKind} = 'USER') = (${table.actorUserId} is not null)`,
    ),
    foreignKey({
      columns: [table.actorUserId],
      foreignColumns: [user.id],
      name: "survey_audit_events_actor_user_id_fkey",
    })
      // Restrict, not cascade: the events are append-only, so a cascaded update could never apply.
      .onUpdate("restrict")
      .onDelete("restrict"),
  ],
);

export const tickets = pgTable(
  "tickets",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("ticket")),
    visibleId: serial("visible_id").notNull(),
    createdById: varchar("created_by", { length: 255 }).notNull(),
    holderId: varchar("holder_id", { length: 255 }).notNull(),
    // The roles the ticket was raised in and is held in, so a notification to either opens in it.
    // Null on tickets from before they were recorded.
    createdByMembershipId: integer("created_by_membership_id"),
    holderMembershipId: integer("holder_membership_id"),
    subject: varchar({ length: 100 }).notNull(),
    description: text().notNull(),
    priority: ticketPriorityLevelEnum().default("MEDIUM").notNull(),
    category: ticketCategoryEnum().notNull(),
    status: ticketStatusEnum().default("OPEN").notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true, mode: "date" }),
    closedAt: timestamp("closed_at", { withTimezone: true, mode: "date" }),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("tickets_visible_id_key").using("btree", table.visibleId),
    index("tickets_created_by_idx").on(table.createdById),
    foreignKey({
      columns: [table.createdById],
      foreignColumns: [user.id],
      name: "tickets_created_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("tickets_holder_id_idx").on(table.holderId),
    index("tickets_resolved_at_idx")
      .on(table.resolvedAt)
      .where(sql`${table.status} = 'RESOLVED'`),
    foreignKey({
      columns: [table.holderId],
      foreignColumns: [user.id],
      name: "tickets_holder_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("tickets_created_by_membership_id_idx").on(table.createdByMembershipId),
    foreignKey({
      columns: [table.createdByMembershipId],
      foreignColumns: [implementerMember.id],
      name: "tickets_created_by_membership_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("tickets_holder_membership_id_idx").on(table.holderMembershipId),
    foreignKey({
      columns: [table.holderMembershipId],
      foreignColumns: [implementerMember.id],
      name: "tickets_holder_membership_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

// Append-only history of a ticket. Each change is one row, so a reassign keeps the earlier holder.
export const ticketEvents = pgTable(
  "ticket_events",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("ticketevent")),
    ticketId: varchar("ticket_id", { length: 255 }).notNull(),
    kind: ticketEventKindEnum().notNull(),
    // Null only when the system acted, as when a resolved ticket closes after its reopen window.
    actorId: varchar("actor_id", { length: 255 }),
    assigneeId: varchar("assignee_id", { length: 255 }),
    fromValue: text("from_value"),
    toValue: text("to_value"),
    // Why the change was made, or a comment's text (null for a comment that is only files).
    reason: text(),
    // Set when a comment's author hides it; the row stays so the timeline shows that it was hidden.
    archivedAt: timestamp("archived_at", { withTimezone: true, mode: "date" }),
    archivedById: varchar("archived_by", { length: 255 }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    index("ticket_events_ticket_id_created_at_idx").on(table.ticketId, table.createdAt),
    index("ticket_events_actor_id_idx").on(table.actorId),
    index("ticket_events_assignee_id_idx").on(table.assigneeId),
    index("ticket_events_archived_by_idx").on(table.archivedById),
    check(
      "ticket_events_archived_check",
      sql`(${table.archivedAt} is null) = (${table.archivedById} is null) and (${table.archivedAt} is null or ${table.kind}::text = 'COMMENTED')`,
    ),
    check(
      "ticket_events_assignee_check",
      sql`${table.kind}::text = 'REOPENED' or (${table.kind}::text in ('CREATED', 'ESCALATED', 'REASSIGNED')) = (${table.assigneeId} is not null)`,
    ),
    check(
      "ticket_events_reason_check",
      sql`${table.kind}::text in ('CREATED', 'STARTED', 'CLOSED', 'COMMENTED') or ${table.reason} is not null`,
    ),
    check(
      "ticket_events_actor_check",
      sql`${table.kind}::text = 'CLOSED' or ${table.actorId} is not null`,
    ),
    foreignKey({
      columns: [table.ticketId],
      foreignColumns: [tickets.id],
      name: "ticket_events_ticket_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.actorId],
      foreignColumns: [user.id],
      name: "ticket_events_actor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.assigneeId],
      foreignColumns: [user.id],
      name: "ticket_events_assignee_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.archivedById],
      foreignColumns: [user.id],
      name: "ticket_events_archived_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const ticketAttachments = pgTable(
  "ticket_attachments",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("ticketattachment")),
    ticketId: varchar("ticket_id", { length: 255 }).notNull(),
    eventId: varchar("event_id", { length: 255 }).notNull(),
    uploadedById: varchar("uploaded_by", { length: 255 }).notNull(),
    s3Key: text("s3_key").notNull(),
    fileName: text("file_name").notNull(),
    contentType: text("content_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    uniqueIndex("ticket_attachments_s3_key_key").on(table.s3Key),
    index("ticket_attachments_ticket_id_idx").on(table.ticketId),
    index("ticket_attachments_event_id_idx").on(table.eventId),
    index("ticket_attachments_uploaded_by_idx").on(table.uploadedById),
    foreignKey({
      columns: [table.ticketId],
      foreignColumns: [tickets.id],
      name: "ticket_attachments_ticket_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.eventId],
      foreignColumns: [ticketEvents.id],
      name: "ticket_attachments_event_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.uploadedById],
      foreignColumns: [user.id],
      name: "ticket_attachments_uploaded_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const triageEventAudit = pgTable(
  "triage_event_audits",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("triageaudit")),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    triageEventId: varchar("triage_event_id", { length: 255 }).notNull(),
    editedById: varchar("edited_by_id", { length: 255 }).notNull(),
    beforeData: jsonb("before_data").$type<JsonValue>(),
    afterData: jsonb("after_data").$type<JsonValue>(),
  },
  (table) => [
    index("triage_event_audits_triage_event_id_idx").on(table.triageEventId),
    foreignKey({
      columns: [table.triageEventId],
      foreignColumns: [triageEvent.id],
      name: "triage_event_audits_triage_event_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    index("triage_event_audits_edited_by_id_idx").on(table.editedById),
    foreignKey({
      columns: [table.editedById],
      foreignColumns: [user.id],
      name: "triage_event_audits_edited_by_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
);

export const triageEvent = pgTable(
  "triage_events",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("triage")),
    createdAt: timestamp("created_at", { precision: 3, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    studentAttendanceId: integer("student_attendance_id"),
    sessionId: varchar("session_id", { length: 255 }).notNull(),
    studentId: varchar("student_id", { length: 255 }).notNull(),
    fellowId: varchar("fellow_id", { length: 255 }).notNull(),
    hubId: varchar("hub_id", { length: 255 }),
    triageOccurred: boolean("triage_occurred").notNull(),
    riskScreenOutcome: riskScreenOutcomeEnum("risk_screen_outcome"),
    riskNotCompletedReason: riskNotCompletedReasonEnum("risk_not_completed_reason"),
    actionTaken: triageActionTakenEnum("action_taken"),
    referredSupervisorId: varchar("referred_supervisor_id", { length: 255 }),
    supervisorHandoffStatus: supervisorHandoffStatusEnum("supervisor_handoff_status"),
    note: varchar({ length: 500 }),
    metadata: jsonb().$type<JsonValue>(),
    reviewNote: varchar("review_note", { length: 300 }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: "date" }),
    reviewedById: varchar("reviewed_by_id", { length: 255 }),
  },
  (table) => [
    uniqueIndex("triage_events_student_attendance_id_key").using(
      "btree",
      table.studentAttendanceId,
    ),
    uniqueIndex("triage_events_student_id_session_id_key").using(
      "btree",
      table.studentId,
      table.sessionId,
    ),
    foreignKey({
      columns: [table.studentAttendanceId],
      foreignColumns: [studentAttendance.id],
      name: "triage_events_student_attendance_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("triage_events_session_id_idx").on(table.sessionId),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [interventionSession.id],
      name: "triage_events_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      columns: [table.studentId],
      foreignColumns: [student.id],
      name: "triage_events_student_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    index("triage_events_fellow_id_idx").on(table.fellowId),
    foreignKey({
      columns: [table.fellowId],
      foreignColumns: [fellow.id],
      name: "triage_events_fellow_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    index("triage_events_hub_id_idx").on(table.hubId),
    foreignKey({
      columns: [table.hubId],
      foreignColumns: [hub.id],
      name: "triage_events_hub_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("triage_events_referred_supervisor_id_idx").on(table.referredSupervisorId),
    foreignKey({
      columns: [table.referredSupervisorId],
      foreignColumns: [supervisor.id],
      name: "triage_events_referred_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("triage_events_reviewed_by_id_idx").on(table.reviewedById),
    foreignKey({
      columns: [table.reviewedById],
      foreignColumns: [user.id],
      name: "triage_events_reviewed_by_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);

export const sessionRecording = pgTable(
  "session_recordings",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    archivedAt: timestamp("archived_at", { withTimezone: true, mode: "date" }),
    fileName: varchar("file_name", { length: 255 }).notNull(),
    originalFileName: varchar("original_file_name", { length: 255 }).notNull(),
    s3Key: varchar("s3_key", { length: 500 }).notNull(),
    contentType: varchar("content_type", { length: 100 }).notNull(),
    fileSize: integer("file_size").notNull(),
    fellowId: varchar("fellow_id", { length: 255 }).notNull(),
    schoolId: varchar("school_id", { length: 255 }).notNull(),
    groupId: varchar("group_id", { length: 255 }).notNull(),
    sessionId: varchar("intervention_session_id", { length: 255 }).notNull(),
    uploadedBy: text("uploaded_by").notNull(),
    supervisorId: varchar("supervisor_id", { length: 255 }).notNull(),
    status: recordingProcessingStatusEnum().default("PENDING").notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true, mode: "date" }),
    errorMessage: text("error_message"),
    retryCount: integer("retry_count").default(0).notNull(),
    fidelityFeedback: jsonb("fidelity_feedback").$type<JsonValue>(),
    overallScore: varchar("overall_score", { length: 50 }),
    fidelityJobId: varchar("fidelity_job_id", { length: 255 }),
    fidelityJobSubmittedAt: timestamp("fidelity_job_submitted_at", {
      withTimezone: true,
      mode: "date",
    }),
    // Written by the retired Python pipeline (Feb-Jul 2026), in its own shape. New transcripts live
    // in the transcription table.
    legacyTranscript: jsonb("transcript").$type<JsonValue>(),
    promptVersion: integer("prompt_version"),
  },
  (table) => [
    uniqueIndex("session_recordings_fellow_id_school_id_group_id_interventio_key").using(
      "btree",
      table.fellowId,
      table.schoolId,
      table.groupId,
      table.sessionId,
    ),
    index("session_recordings_status_idx").using("btree", table.status),
    index("session_recordings_supervisor_id_idx").using("btree", table.supervisorId),
    foreignKey({
      columns: [table.fellowId],
      foreignColumns: [fellow.id],
      name: "session_recordings_fellow_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("session_recordings_school_id_idx").on(table.schoolId),
    foreignKey({
      columns: [table.schoolId],
      foreignColumns: [school.id],
      name: "session_recordings_school_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("session_recordings_group_id_idx").on(table.groupId),
    foreignKey({
      columns: [table.groupId],
      foreignColumns: [interventionGroup.id],
      name: "session_recordings_group_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("session_recordings_intervention_session_id_idx").on(table.sessionId),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [interventionSession.id],
      name: "session_recordings_intervention_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("session_recordings_uploaded_by_idx").on(table.uploadedBy),
    foreignKey({
      columns: [table.uploadedBy],
      foreignColumns: [user.id],
      name: "session_recordings_uploaded_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.supervisorId],
      foreignColumns: [supervisor.id],
      name: "session_recordings_supervisor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

// One row per transcription run. A COMPLETED row never changes, so whatever scored it can point at it.
export const transcription = pgTable(
  "transcriptions",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("trn")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    recordingId: varchar("recording_id", { length: 255 }).notNull(),
    status: transcriptionStatusEnum().default(TranscriptionStatus.QUEUED).notNull(),
    // Counts claims, and fences each write to the claim that made it.
    attempts: integer().default(0).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "date" }),
    completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }),
    errorMessage: text("error_message"),
    model: text(),
    promptVersion: text("prompt_version"),
    promptSha256: text("prompt_sha256"),
    audioSeconds: real("audio_seconds"),
    chunkCount: integer("chunk_count"),
    segments: jsonb().$type<TranscriptSegment[]>(),
    gaps: jsonb().$type<TranscriptGap[]>(),
  },
  (table) => [
    index("transcriptions_recording_id_created_at_idx").on(
      table.recordingId,
      table.createdAt.desc(),
    ),
    uniqueIndex("transcriptions_one_active_per_recording_key")
      .on(table.recordingId)
      .where(sql`${table.status} IN ('QUEUED', 'PROCESSING')`),
    foreignKey({
      columns: [table.recordingId],
      foreignColumns: [sessionRecording.id],
      name: "transcriptions_recording_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    check("transcriptions_attempts_check", sql`${table.attempts} >= 0`),
    check(
      "transcriptions_processing_check",
      sql`${table.status} <> 'PROCESSING' OR ${table.startedAt} IS NOT NULL`,
    ),
    check(
      "transcriptions_completed_check",
      sql`${table.status} <> 'COMPLETED' OR (${table.segments} IS NOT NULL AND ${table.gaps} IS NOT NULL AND ${table.completedAt} IS NOT NULL AND ${table.model} IS NOT NULL AND ${table.promptVersion} IS NOT NULL AND ${table.promptSha256} IS NOT NULL AND ${table.audioSeconds} > 0)`,
    ),
    check(
      "transcriptions_failed_check",
      sql`${table.status} <> 'FAILED' OR ${table.errorMessage} IS NOT NULL`,
    ),
  ],
);

// One judge run over one completed transcription. The feedback itself is written onto the recording,
// where the supervisor's dialog and Metabase read it; this row keeps the run's state and provenance.
export const fidelityRating = pgTable(
  "fidelity_ratings",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("frt")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
    recordingId: varchar("recording_id", { length: 255 }).notNull(),
    transcriptionId: text("transcription_id").notNull(),
    status: fidelityRatingStatusEnum().default(FidelityRatingStatus.QUEUED).notNull(),
    attempts: integer().default(0).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "date" }),
    completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }),
    errorMessage: text("error_message"),
    model: text(),
    promptVersion: text("prompt_version"),
    promptSha256: text("prompt_sha256"),
  },
  (table) => [
    index("fidelity_ratings_recording_id_created_at_idx").on(
      table.recordingId,
      table.createdAt.desc(),
    ),
    index("fidelity_ratings_transcription_id_idx").on(table.transcriptionId),
    uniqueIndex("fidelity_ratings_one_active_per_recording_key")
      .on(table.recordingId)
      .where(sql`${table.status} IN ('QUEUED', 'PROCESSING')`),
    foreignKey({
      columns: [table.recordingId],
      foreignColumns: [sessionRecording.id],
      name: "fidelity_ratings_recording_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      columns: [table.transcriptionId],
      foreignColumns: [transcription.id],
      name: "fidelity_ratings_transcription_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    check("fidelity_ratings_attempts_check", sql`${table.attempts} >= 0`),
    check(
      "fidelity_ratings_processing_check",
      sql`${table.status} <> 'PROCESSING' OR ${table.startedAt} IS NOT NULL`,
    ),
    check(
      "fidelity_ratings_completed_check",
      sql`${table.status} <> 'COMPLETED' OR (${table.completedAt} IS NOT NULL AND ${table.model} IS NOT NULL AND ${table.promptVersion} IS NOT NULL AND ${table.promptSha256} IS NOT NULL)`,
    ),
    check(
      "fidelity_ratings_failed_check",
      sql`${table.status} <> 'FAILED' OR ${table.errorMessage} IS NOT NULL`,
    ),
  ],
);

export const attendanceDocuments = pgTable(
  "attendance_documents",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("attendancedoc")),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    fileName: varchar("file_name", { length: 255 }).notNull(),
    groupId: varchar("group_id", { length: 255 }).notNull(),
    sessionId: varchar("session_id", { length: 255 }).notNull(),
    uploadedBy: varchar("uploaded_by", { length: 255 }).notNull(),
    link: varchar({ length: 255 }).notNull(),
    archivedAt: timestamp("archived_at", { precision: 3, mode: "date" }),
  },
  (table) => [
    index("attendance_documents_group_id_idx").on(table.groupId),
    foreignKey({
      columns: [table.groupId],
      foreignColumns: [interventionGroup.id],
      name: "attendance_documents_group_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("attendance_documents_session_id_idx").on(table.sessionId),
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [interventionSession.id],
      name: "attendance_documents_session_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("attendance_documents_uploaded_by_idx").on(table.uploadedBy),
    foreignKey({
      columns: [table.uploadedBy],
      foreignColumns: [user.id],
      name: "attendance_documents_uploaded_by_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const fellowGroupReport = pgTable(
  "fellow_group_reports",
  {
    id: varchar({ length: 255 }).primaryKey().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true, mode: "date" }).notNull(),
    fellowId: varchar("fellow_id", { length: 255 }).notNull(),
    groupId: varchar("group_id", { length: 255 }).notNull(),
    structuralFidelity: integer("structural_fidelity").notNull(),
    processFidelity: integer("process_fidelity").notNull(),
    adaptationsMade: boolean("adaptations_made").notNull(),
    adaptationType: adaptationTypeEnum("adaptation_type"),
    adaptationReason: varchar("adaptation_reason", { length: 500 }),
    behavioralEngagement: integer("behavioral_engagement").notNull(),
    reflectiveEngagement: integer("reflective_engagement").notNull(),
    psychologicalSafety: integer("psychological_safety").notNull(),
    groupCohesion: integer("group_cohesion").notNull(),
    climateConcerns: boolean("climate_concerns").notNull(),
    climateConcernsDetail: varchar("climate_concerns_detail", { length: 500 }),
    skillComprehension: integer("skill_comprehension").notNull(),
    inSessionTransfer: integer("in_session_transfer").notNull(),
    homePracticeApplicable: boolean("home_practice_applicable").notNull(),
    homePracticeEngagement: integer("home_practice_engagement"),
    fellowGroupRelationship: integer("fellow_group_relationship").notNull(),
    externalDisruptions: boolean("external_disruptions").notNull(),
    externalDisruptionsDetail: varchar("external_disruptions_detail", { length: 500 }),
    facilitatorConfidence: integer("facilitator_confidence").notNull(),
    hardestAspect: varchar("hardest_aspect", { length: 500 }).notNull(),
    challengeImpact: integer("challenge_impact").notNull(),
    whatWentWell: varchar("what_went_well", { length: 500 }).notNull(),
    supportType: supportTypeEnum("support_type").notNull(),
    supportDetail: varchar("support_detail", { length: 500 }),
  },
  (table) => [
    uniqueIndex("fellow_group_reports_fellow_id_group_id_key").using(
      "btree",
      table.fellowId,
      table.groupId,
    ),
    index("fellow_group_reports_group_id_idx").using("btree", table.groupId),
    foreignKey({
      columns: [table.fellowId],
      foreignColumns: [fellow.id],
      name: "fellow_group_reports_fellow_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      columns: [table.groupId],
      foreignColumns: [interventionGroup.id],
      name: "fellow_group_reports_group_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

// What a user is told about. A row points at its subject by type and id, not by a foreign key,
// so any record can be a subject; lib/notifications/registry.ts lists the types and their events.
export const notifications = pgTable(
  "notifications",
  {
    id: text()
      .primaryKey()
      .notNull()
      .$defaultFn(() => objectId("notification")),
    recipientId: varchar("recipient_id", { length: 255 }).notNull(),
    // The role the notification was for, so its link opens the subject in that role.
    recipientMembershipId: integer("recipient_membership_id"),
    // Null when the system acted.
    actorId: varchar("actor_id", { length: 255 }),
    subjectType: varchar("subject_type", { length: 64 }).notNull(),
    // Null for a notification about no one record, such as a digest.
    subjectId: text("subject_id"),
    event: varchar({ length: 64 }).notNull(),
    // Facts about the event that never change. Never text a user typed, which they may later hide.
    data: jsonb().$type<JsonValue>(),
    readAt: timestamp("read_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    index("notifications_recipient_id_created_at_idx").on(table.recipientId, table.createdAt),
    index("notifications_recipient_id_created_at_unread_idx")
      .on(table.recipientId, table.createdAt)
      .where(sql`${table.readAt} is null`),
    index("notifications_recipient_id_subject_type_subject_id_idx").on(
      table.recipientId,
      table.subjectType,
      table.subjectId,
    ),
    index("notifications_recipient_membership_id_recipient_id_idx").on(
      table.recipientMembershipId,
      table.recipientId,
    ),
    index("notifications_actor_id_idx").on(table.actorId),
    foreignKey({
      columns: [table.recipientId],
      foreignColumns: [user.id],
      name: "notifications_recipient_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      columns: [table.recipientMembershipId],
      foreignColumns: [implementerMember.id],
      name: "notifications_recipient_membership_id_fkey",
    })
      // Removing a hub manager deletes their membership; the notification stays, without a role.
      .onUpdate("cascade")
      .onDelete("set null"),
    // Ties the role to the recipient. Deferred in 0082's SQL, which drizzle can't express, so it is
    // checked after the key above nulls a deleted membership's role, whatever order the keys fire in.
    foreignKey({
      columns: [table.recipientMembershipId, table.recipientId],
      foreignColumns: [implementerMember.id, implementerMember.userId],
      name: "notifications_recipient_membership_id_recipient_id_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.actorId],
      foreignColumns: [user.id],
      name: "notifications_actor_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("set null"),
  ],
);
