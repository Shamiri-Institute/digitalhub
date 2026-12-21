// Plain objects so client components can import them; db/schema.ts builds the pgEnums from these.

export function enumValues<T extends Record<string, string>>(e: T) {
  return Object.values(e) as [T[keyof T], ...T[keyof T][]];
}

export const ImplementerRole = {
  ADMIN: "ADMIN",
  HUB_COORDINATOR: "HUB_COORDINATOR",
  SUPERVISOR: "SUPERVISOR",
  OPERATIONS: "OPERATIONS",
  FELLOW: "FELLOW",
  CLINICAL_LEAD: "CLINICAL_LEAD",
  CLINICAL_TEAM: "CLINICAL_TEAM",
  TEACHER: "TEACHER",
} as const;
export type ImplementerRole = (typeof ImplementerRole)[keyof typeof ImplementerRole];

export const AdminTeam = {
  CARE: "CARE",
  RESEARCH: "RESEARCH",
  OPERATIONS: "OPERATIONS",
  TECH: "TECH",
} as const;
export type AdminTeam = (typeof AdminTeam)[keyof typeof AdminTeam];

export const TEAM_LABELS: Record<AdminTeam, string> = {
  CARE: "Care",
  RESEARCH: "Research",
  OPERATIONS: "Operations",
  TECH: "Tech",
};

export const ApprovalStatus = {
  PENDING: "PENDING",
  REJECTED: "REJECTED",
  APPROVED: "APPROVED",
} as const;
export type ApprovalStatus = (typeof ApprovalStatus)[keyof typeof ApprovalStatus];

export const QuestionnaireType = {
  QA: "QA",
  JSS: "JSS",
} as const;
export type QuestionnaireType = (typeof QuestionnaireType)[keyof typeof QuestionnaireType];

export const RiskScreenOutcome = {
  ALL_NO: "ALL_NO",
  ANY_YES: "ANY_YES",
  NOT_COMPLETED: "NOT_COMPLETED",
} as const;
export type RiskScreenOutcome = (typeof RiskScreenOutcome)[keyof typeof RiskScreenOutcome];

export const RiskNotCompletedReason = {
  STUDENT_LEFT: "STUDENT_LEFT",
  NO_PRIVACY: "NO_PRIVACY",
  TIME_CONSTRAINTS: "TIME_CONSTRAINTS",
  OTHER: "OTHER",
} as const;
export type RiskNotCompletedReason =
  (typeof RiskNotCompletedReason)[keyof typeof RiskNotCompletedReason];

export const TriageActionTaken = {
  SUPPORTED: "SUPPORTED",
  REFERRED: "REFERRED",
  ESCALATED: "ESCALATED",
  REFUSED: "REFUSED",
  INTERRUPTED: "INTERRUPTED",
} as const;
export type TriageActionTaken = (typeof TriageActionTaken)[keyof typeof TriageActionTaken];

export const SupervisorHandoffStatus = {
  WARM_HANDOFF: "WARM_HANDOFF",
  SUPERVISOR_NOTIFIED: "SUPERVISOR_NOTIFIED",
  COULD_NOT_REACH: "COULD_NOT_REACH",
  STUDENT_REFUSED_NOTIFIED: "STUDENT_REFUSED_NOTIFIED",
} as const;
export type SupervisorHandoffStatus =
  (typeof SupervisorHandoffStatus)[keyof typeof SupervisorHandoffStatus];

export const SessionStatus = {
  Scheduled: "Scheduled",
  Rescheduled: "Rescheduled",
  Cancelled: "Cancelled",
} as const;
export type SessionStatus = (typeof SessionStatus)[keyof typeof SessionStatus];

export const GroupType = {
  TREATMENT: "TREATMENT",
  CONTROL: "CONTROL",
} as const;
export type GroupType = (typeof GroupType)[keyof typeof GroupType];

export const AdaptationType = {
  CONTENT: "CONTENT",
  PACING: "PACING",
  LANGUAGE: "LANGUAGE",
  FORMAT: "FORMAT",
  OTHER: "OTHER",
} as const;
export type AdaptationType = (typeof AdaptationType)[keyof typeof AdaptationType];

export const SupportType = {
  TRAINING: "TRAINING",
  CHECK_INS: "CHECK_INS",
  MATERIALS: "MATERIALS",
  PEER_SUPPORT: "PEER_SUPPORT",
  SUFFICIENT: "SUFFICIENT",
  OTHER: "OTHER",
} as const;
export type SupportType = (typeof SupportType)[keyof typeof SupportType];

export const caseStatusOptions = {
  Active: "Active",
  Terminated: "Terminated",
  FollowUp: "FollowUp",
  Referred: "Referred",
} as const;
export type caseStatusOptions = (typeof caseStatusOptions)[keyof typeof caseStatusOptions];

export const riskStatusOptions = {
  No: "No",
  Low: "Low",
  Medium: "Medium",
  High: "High",
} as const;
export type riskStatusOptions = (typeof riskStatusOptions)[keyof typeof riskStatusOptions];

/** Clinical session labels in order: a pre-session, four sessions, then follow-ups. */
export const clinicalSessionLabels = [
  "Pre",
  "S1",
  "S2",
  "S3",
  "S4",
  "F1",
  "F2",
  "F3",
  "F4",
] as const;
export type ClinicalSessionLabel = (typeof clinicalSessionLabels)[number];

export const referralStatusOptions = {
  Approved: "Approved",
  Declined: "Declined",
  Pending: "Pending",
} as const;
export type referralStatusOptions =
  (typeof referralStatusOptions)[keyof typeof referralStatusOptions];

export const sessionTypes = {
  INTERVENTION: "INTERVENTION",
  SUPERVISION: "SUPERVISION",
  TRAINING: "TRAINING",
  SPECIAL: "SPECIAL",
  CLINICAL: "CLINICAL",
  DATA_COLLECTION: "DATA_COLLECTION",
} as const;
export type sessionTypes = (typeof sessionTypes)[keyof typeof sessionTypes];

export const FollowUpPlanOptions = {
  GROUP: "GROUP",
  INDIVIDUAL: "INDIVIDUAL",
} as const;
export type FollowUpPlanOptions = (typeof FollowUpPlanOptions)[keyof typeof FollowUpPlanOptions];

export const RecordingProcessingStatus = {
  PENDING: "PENDING",
  PROCESSING: "PROCESSING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
} as const;
export type RecordingProcessingStatus =
  (typeof RecordingProcessingStatus)[keyof typeof RecordingProcessingStatus];

export const TranscriptionStatus = {
  QUEUED: "QUEUED",
  PROCESSING: "PROCESSING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
} as const;
export type TranscriptionStatus = (typeof TranscriptionStatus)[keyof typeof TranscriptionStatus];

export const FidelityRatingStatus = {
  QUEUED: "QUEUED",
  PROCESSING: "PROCESSING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
} as const;
export type FidelityRatingStatus = (typeof FidelityRatingStatus)[keyof typeof FidelityRatingStatus];

export const TicketPriorityLevel = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
  URGENT: "URGENT",
} as const;
export type TicketPriorityLevel = (typeof TicketPriorityLevel)[keyof typeof TicketPriorityLevel];

export const TicketCategory = {
  TECH: "TECH",
  RESEARCH: "RESEARCH",
  OPERATIONS: "OPERATIONS",
  CARE: "CARE",
  CLINICAL: "CLINICAL",
} as const;
export type TicketCategory = (typeof TicketCategory)[keyof typeof TicketCategory];

export const TicketStatus = {
  OPEN: "OPEN",
  IN_PROGRESS: "IN_PROGRESS",
  ESCALATED: "ESCALATED",
  RESOLVED: "RESOLVED",
  CLOSED: "CLOSED",
  CANCELLED: "CANCELLED",
} as const;
export type TicketStatus = (typeof TicketStatus)[keyof typeof TicketStatus];

export const TicketEventKind = {
  CREATED: "CREATED",
  ESCALATED: "ESCALATED",
  REASSIGNED: "REASSIGNED",
  RESOLVED: "RESOLVED",
  STARTED: "STARTED",
  PRIORITY_CHANGED: "PRIORITY_CHANGED",
  REOPENED: "REOPENED",
  CANCELLED: "CANCELLED",
  CLOSED: "CLOSED",
  COMMENTED: "COMMENTED",
} as const;
export type TicketEventKind = (typeof TicketEventKind)[keyof typeof TicketEventKind];

export const SurveyStatus = {
  DRAFT: "DRAFT",
  ACTIVE: "ACTIVE",
  CLOSED: "CLOSED",
} as const;
export type SurveyStatus = (typeof SurveyStatus)[keyof typeof SurveyStatus];

export const SURVEY_STATUS_LABELS: Record<SurveyStatus, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  CLOSED: "Closed",
};

/** Only a DRAFT version can be edited; publishing freezes it. */
export const SurveyVersionStatus = {
  DRAFT: "DRAFT",
  PUBLISHED: "PUBLISHED",
  RETIRED: "RETIRED",
} as const;
export type SurveyVersionStatus = (typeof SurveyVersionStatus)[keyof typeof SurveyVersionStatus];

export const SURVEY_VERSION_STATUS_LABELS: Record<SurveyVersionStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  RETIRED: "Retired",
};

/**
 * Which per-copy details a published version prints in its header, chosen at publish: every copy
 * carries its serial, and a version can also print the school, or the student's name and ID.
 */
export const SurveyVersionPrefill = {
  NONE: "NONE",
  SCHOOL: "SCHOOL",
  STUDENT: "STUDENT",
} as const;
export type SurveyVersionPrefill = (typeof SurveyVersionPrefill)[keyof typeof SurveyVersionPrefill];

export const SURVEY_VERSION_PREFILL_LABELS: Record<SurveyVersionPrefill, string> = {
  NONE: "Blank copies",
  SCHOOL: "School name",
  STUDENT: "Student name and ID",
};

/**
 * A print file's progress from its plan to a PDF in S3. A run has no status of its own: it is
 * read from its files (`printRunStatusOf`).
 */
export const SurveyPrintStatus = {
  QUEUED: "QUEUED",
  RENDERING: "RENDERING",
  READY: "READY",
  FAILED: "FAILED",
} as const;
export type SurveyPrintStatus = (typeof SurveyPrintStatus)[keyof typeof SurveyPrintStatus];

/** A run or file the job has yet to finish, whose page keeps refreshing until it is. */
export function isPrintUnfinished(status: SurveyPrintStatus) {
  return status === SurveyPrintStatus.QUEUED || status === SurveyPrintStatus.RENDERING;
}

export const SURVEY_PRINT_STATUS_LABELS: Record<SurveyPrintStatus, string> = {
  QUEUED: "Queued",
  RENDERING: "Rendering",
  READY: "Ready",
  FAILED: "Failed",
};

/**
 * A scanned file's progress. PENDING holds the file's hash while the browser uploads it, so a second
 * copy is refused; UPLOADED once its bytes are in S3 and checked. The pipeline (ENG-2391) moves it on.
 */
export const SurveyUploadStatus = {
  PENDING: "PENDING",
  UPLOADED: "UPLOADED",
  QUEUED: "QUEUED",
  PROCESSING: "PROCESSING",
  PROCESSED: "PROCESSED",
  FAILED: "FAILED",
} as const;
export type SurveyUploadStatus = (typeof SurveyUploadStatus)[keyof typeof SurveyUploadStatus];

export const SURVEY_UPLOAD_STATUS_LABELS: Record<SurveyUploadStatus, string> = {
  PENDING: "Uploading",
  UPLOADED: "Uploaded",
  QUEUED: "Queued",
  PROCESSING: "Processing",
  PROCESSED: "Processed",
  FAILED: "Failed",
};

/**
 * A printed copy's whole lifecycle, so later phases add no enum values: ISSUED, then PARTIAL,
 * NEEDS_REVIEW or READY as its pages come back, then VERIFIED; VOID from any state, and final.
 */
export const SurveyQuestionnaireStatus = {
  ISSUED: "ISSUED",
  PARTIAL: "PARTIAL",
  NEEDS_REVIEW: "NEEDS_REVIEW",
  READY: "READY",
  VERIFIED: "VERIFIED",
  VOID: "VOID",
} as const;
export type SurveyQuestionnaireStatus =
  (typeof SurveyQuestionnaireStatus)[keyof typeof SurveyQuestionnaireStatus];

/** How a printed answer field is read off the page. Each grid row is a SINGLE_CHOICE. */
export const SurveyFieldKind = {
  SINGLE_CHOICE: "SINGLE_CHOICE",
  MULTIPLE_CHOICE: "MULTIPLE_CHOICE",
  DIGITS: "DIGITS",
  DATE: "DATE",
  TEXT: "TEXT",
  SIGNATURE: "SIGNATURE",
} as const;
export type SurveyFieldKind = (typeof SurveyFieldKind)[keyof typeof SurveyFieldKind];

export const SurveyScanPageStatus = {
  MATCHED: "MATCHED",
  UNIDENTIFIED: "UNIDENTIFIED",
  DUPLICATE: "DUPLICATE",
  REJECTED: "REJECTED",
} as const;
export type SurveyScanPageStatus = (typeof SurveyScanPageStatus)[keyof typeof SurveyScanPageStatus];

export const SurveyScanRejection = {
  UNREADABLE: "UNREADABLE",
  UNKNOWN_CODE: "UNKNOWN_CODE",
  CODES_DISAGREE: "CODES_DISAGREE",
  VOID_COPY: "VOID_COPY",
  OTHER_HUB: "OTHER_HUB",
  VERIFIED_COPY: "VERIFIED_COPY",
  // Set aside by a person: a blank back of a duplex scan, a cover sheet.
  NOT_A_SURVEY_PAGE: "NOT_A_SURVEY_PAGE",
} as const;
export type SurveyScanRejection = (typeof SurveyScanRejection)[keyof typeof SurveyScanRejection];

export const SCAN_REJECTIONS_NAMING_A_PAGE = [
  SurveyScanRejection.VOID_COPY,
  SurveyScanRejection.OTHER_HUB,
  SurveyScanRejection.VERIFIED_COPY,
] as const satisfies readonly SurveyScanRejection[];
export type ScanRejectionNamingAPage = (typeof SCAN_REJECTIONS_NAMING_A_PAGE)[number];

export const SURVEY_SCAN_REJECTION_LABELS: Record<SurveyScanRejection, string> = {
  UNREADABLE: "unreadable",
  UNKNOWN_CODE: "unknown code",
  CODES_DISAGREE: "codes disagree",
  VOID_COPY: "void copy",
  OTHER_HUB: "another hub's copy",
  VERIFIED_COPY: "verified copy",
  NOT_A_SURVEY_PAGE: "not a survey page",
};

export const SurveyAnswerReadStatus = {
  OK: "OK",
  UNCERTAIN: "UNCERTAIN",
  BLANK: "BLANK",
  NO_PREDICTION: "NO_PREDICTION",
} as const;
export type SurveyAnswerReadStatus =
  (typeof SurveyAnswerReadStatus)[keyof typeof SurveyAnswerReadStatus];

/** What the pipeline made of a field, in the words a reviewer reads. */
export const SURVEY_ANSWER_READ_STATUS_LABELS: Record<SurveyAnswerReadStatus, string> = {
  OK: "Read",
  UNCERTAIN: "Unsure",
  BLANK: "Blank",
  NO_PREDICTION: "Not read",
};

export const SurveyAnswerFlag = {
  UNCERTAIN: "UNCERTAIN",
  NO_PREDICTION: "NO_PREDICTION",
  BLANK_REQUIRED: "BLANK_REQUIRED",
  BREAKS_FORM_RULE: "BREAKS_FORM_RULE",
  NOT_ALIGNED: "NOT_ALIGNED",
  VERIFY_ALWAYS: "VERIFY_ALWAYS",
  LOW_CONFIDENCE: "LOW_CONFIDENCE",
  KIND_UNDER_REVIEW: "KIND_UNDER_REVIEW",
} as const;
export type SurveyAnswerFlag = (typeof SurveyAnswerFlag)[keyof typeof SurveyAnswerFlag];

/** Why an answer is waiting for a person. */
export const SURVEY_ANSWER_FLAG_LABELS: Record<SurveyAnswerFlag, string> = {
  UNCERTAIN: "Unclear marking",
  NO_PREDICTION: "Not read",
  BLANK_REQUIRED: "Required, left blank",
  BREAKS_FORM_RULE: "Breaks the form's rules",
  NOT_ALIGNED: "Page not straightened",
  VERIFY_ALWAYS: "Always checked",
  LOW_CONFIDENCE: "Low confidence",
  KIND_UNDER_REVIEW: "Kind under review",
};

export const SurveyAnswerSource = { PIPELINE: "PIPELINE", MANUAL: "MANUAL" } as const;
export type SurveyAnswerSource = (typeof SurveyAnswerSource)[keyof typeof SurveyAnswerSource];

export const SurveyAnswerReviewStatus = {
  AUTO_ACCEPTED: "AUTO_ACCEPTED",
  NEEDS_REVIEW: "NEEDS_REVIEW",
  VERIFIED: "VERIFIED",
  CORRECTED: "CORRECTED",
} as const;
export type SurveyAnswerReviewStatus =
  (typeof SurveyAnswerReviewStatus)[keyof typeof SurveyAnswerReviewStatus];

export const SURVEY_ANSWER_REVIEW_STATUS_LABELS: Record<SurveyAnswerReviewStatus, string> = {
  AUTO_ACCEPTED: "Accepted automatically",
  NEEDS_REVIEW: "Needs review",
  VERIFIED: "Verified",
  CORRECTED: "Corrected",
};

export const SURVEY_QUESTIONNAIRE_STATUS_LABELS: Record<SurveyQuestionnaireStatus, string> = {
  ISSUED: "Issued",
  PARTIAL: "Partial",
  NEEDS_REVIEW: "Needs review",
  READY: "Ready",
  VERIFIED: "Verified",
  VOID: "Void",
};

export const SurveyAuditActor = {
  USER: "USER",
  PIPELINE: "PIPELINE",
  SYSTEM: "SYSTEM",
} as const;
export type SurveyAuditActor = (typeof SurveyAuditActor)[keyof typeof SurveyAuditActor];

export const FacilityOwnership = {
  PUBLIC: "PUBLIC",
  FAITH_BASED: "FAITH_BASED",
  PRIVATE: "PRIVATE",
} as const;
export type FacilityOwnership = (typeof FacilityOwnership)[keyof typeof FacilityOwnership];

export const FACILITY_OWNERSHIP_LABELS: Record<FacilityOwnership, string> = {
  PUBLIC: "Public",
  FAITH_BASED: "Faith-based",
  PRIVATE: "Private",
};

export const FacilityService = {
  COUNSELLING: "COUNSELLING",
  PSYCHIATRY: "PSYCHIATRY",
  ADOLESCENT_CLINIC: "ADOLESCENT_CLINIC",
  GBV_POST_RAPE_CARE: "GBV_POST_RAPE_CARE",
  SUBSTANCE_USE: "SUBSTANCE_USE",
} as const;
export type FacilityService = (typeof FacilityService)[keyof typeof FacilityService];

export const FACILITY_SERVICE_LABELS: Record<FacilityService, string> = {
  COUNSELLING: "Counselling",
  PSYCHIATRY: "Psychiatry",
  ADOLESCENT_CLINIC: "Adolescent clinic",
  GBV_POST_RAPE_CARE: "GBV and post-rape care",
  SUBSTANCE_USE: "Substance use",
};

export const TeacherReferralStatus = {
  BRIEF_SENT: "BRIEF_SENT",
  CONSENT_PENDING: "CONSENT_PENDING",
  SELF_NAVIGATING: "SELF_NAVIGATING",
  SUBMITTED: "SUBMITTED",
  INFO_NEEDED: "INFO_NEEDED",
  ACCEPTED: "ACCEPTED",
  FACILITY_ASSIGNED: "FACILITY_ASSIGNED",
  APPOINTMENT_SET: "APPOINTMENT_SET",
  DID_NOT_ATTEND: "DID_NOT_ATTEND",
  SEEN: "SEEN",
  IN_CARE: "IN_CARE",
  REFERRED_ONWARD: "REFERRED_ONWARD",
  CARE_COMPLETED: "CARE_COMPLETED",
  CLOSED: "CLOSED",
} as const;
export type TeacherReferralStatus =
  (typeof TeacherReferralStatus)[keyof typeof TeacherReferralStatus];

export const TEACHER_REFERRAL_STATUS_LABELS: Record<TeacherReferralStatus, string> = {
  BRIEF_SENT: "Brief sent",
  CONSENT_PENDING: "Consent pending",
  SELF_NAVIGATING: "Going on their own",
  SUBMITTED: "New",
  INFO_NEEDED: "Waiting on the school",
  ACCEPTED: "Accepted",
  FACILITY_ASSIGNED: "Facility assigned",
  APPOINTMENT_SET: "Appointment set",
  DID_NOT_ATTEND: "Did not attend",
  SEEN: "Seen",
  IN_CARE: "In care",
  REFERRED_ONWARD: "Referred onward",
  CARE_COMPLETED: "Care completed",
  CLOSED: "Closed",
};

export const TeacherReferralOrigin = {
  TEACHER: "TEACHER",
  CLINICAL_LEAD: "CLINICAL_LEAD",
} as const;
export type TeacherReferralOrigin =
  (typeof TeacherReferralOrigin)[keyof typeof TeacherReferralOrigin];

export const ReferralUrgency = {
  EMERGENCY: "EMERGENCY",
  URGENT: "URGENT",
  PRIORITY: "PRIORITY",
  ROUTINE: "ROUTINE",
} as const;
export type ReferralUrgency = (typeof ReferralUrgency)[keyof typeof ReferralUrgency];

export const REFERRAL_URGENCY_LABELS: Record<ReferralUrgency, string> = {
  EMERGENCY: "Emergency",
  URGENT: "Urgent",
  PRIORITY: "Priority",
  ROUTINE: "Routine",
};

export const ReferralService = {
  COUNSELLING: "COUNSELLING",
  PSYCHIATRY_REVIEW: "PSYCHIATRY_REVIEW",
  ADOLESCENT_CLINIC: "ADOLESCENT_CLINIC",
  GBV_POST_RAPE_CARE: "GBV_POST_RAPE_CARE",
  SUBSTANCE_USE: "SUBSTANCE_USE",
  NOT_SURE: "NOT_SURE",
} as const;
export type ReferralService = (typeof ReferralService)[keyof typeof ReferralService];

export const REFERRAL_SERVICE_LABELS: Record<ReferralService, string> = {
  COUNSELLING: "Counselling",
  PSYCHIATRY_REVIEW: "Psychiatry review",
  ADOLESCENT_CLINIC: "Adolescent clinic",
  GBV_POST_RAPE_CARE: "GBV and post-rape care",
  SUBSTANCE_USE: "Substance use",
  NOT_SURE: "Not sure: the clinical team will advise",
};

export const ParentConsent = {
  WRITTEN: "WRITTEN",
  PHONE_WITNESSED: "PHONE_WITNESSED",
  NOT_YET: "NOT_YET",
  PARENT_MAY_HARM: "PARENT_MAY_HARM",
} as const;
export type ParentConsent = (typeof ParentConsent)[keyof typeof ParentConsent];

export const PARENT_CONSENT_LABELS: Record<ParentConsent, string> = {
  WRITTEN: "Written (consent form)",
  PHONE_WITNESSED: "By phone, with a witness",
  NOT_YET: "Not yet, refused or unreachable",
  PARENT_MAY_HARM: "Parent may be the cause of harm",
};

export const ShaStatus = {
  REGISTERED: "REGISTERED",
  NOT_REGISTERED: "NOT_REGISTERED",
  UNKNOWN: "UNKNOWN",
} as const;
export type ShaStatus = (typeof ShaStatus)[keyof typeof ShaStatus];

export const SHA_STATUS_LABELS: Record<ShaStatus, string> = {
  REGISTERED: "Registered",
  NOT_REGISTERED: "Not registered: steps given to the family",
  UNKNOWN: "Unknown",
};

export const ReferralClosureOutcome = {
  CARE_COMPLETED: "CARE_COMPLETED",
  CONTINUING_CARE_PRIVATELY: "CONTINUING_CARE_PRIVATELY",
  REFERRED_ONWARD_ATTENDING: "REFERRED_ONWARD_ATTENDING",
  SEEN_SELF_NAVIGATING: "SEEN_SELF_NAVIGATING",
  FAMILY_DECLINED: "FAMILY_DECLINED",
  STUDENT_LEFT_SCHOOL: "STUDENT_LEFT_SCHOOL",
  BRIEF_WITHDRAWN: "BRIEF_WITHDRAWN",
} as const;
export type ReferralClosureOutcome =
  (typeof ReferralClosureOutcome)[keyof typeof ReferralClosureOutcome];

export const REFERRAL_CLOSURE_OUTCOME_LABELS: Record<ReferralClosureOutcome, string> = {
  CARE_COMPLETED: "Care completed",
  CONTINUING_CARE_PRIVATELY: "Continuing care privately",
  REFERRED_ONWARD_ATTENDING: "Referred onward and attending",
  SEEN_SELF_NAVIGATING: "Seen, went on their own",
  FAMILY_DECLINED: "Family declined",
  STUDENT_LEFT_SCHOOL: "Student left the school",
  BRIEF_WITHDRAWN: "Withdrawn by Shamiri",
};

export const TeacherReferralEventType = {
  CREATED: "CREATED",
  BRIEF_SENT: "BRIEF_SENT",
  BRIEF_OPENED: "BRIEF_OPENED",
  CONFIRMED: "CONFIRMED",
  CONSENT_RECORDED: "CONSENT_RECORDED",
  SUBMITTED: "SUBMITTED",
  INFO_REQUESTED: "INFO_REQUESTED",
  TEACHER_REPLIED: "TEACHER_REPLIED",
  ACCEPTED: "ACCEPTED",
  FACILITY_ASSIGNED: "FACILITY_ASSIGNED",
  FACILITY_CHANGED: "FACILITY_CHANGED",
  APPOINTMENT_SET: "APPOINTMENT_SET",
  REBOOK_REQUESTED: "REBOOK_REQUESTED",
  STAGE_UPDATED: "STAGE_UPDATED",
  NOTE_ADDED: "NOTE_ADDED",
  CONCERN_RAISED: "CONCERN_RAISED",
  SUPPORT_REQUESTED: "SUPPORT_REQUESTED",
  SELF_NAVIGATION: "SELF_NAVIGATION",
  CLOSED: "CLOSED",
} as const;
export type TeacherReferralEventType =
  (typeof TeacherReferralEventType)[keyof typeof TeacherReferralEventType];

export const ReferralEventAudience = {
  ALL: "ALL",
  CLINICAL: "CLINICAL",
} as const;
export type ReferralEventAudience =
  (typeof ReferralEventAudience)[keyof typeof ReferralEventAudience];

export const ReferralFollowUpType = {
  CHECK_IN: "CHECK_IN",
  VISIT_DAY: "VISIT_DAY",
  DAY_30: "DAY_30",
  DAY_90: "DAY_90",
  CLOSING: "CLOSING",
} as const;
export type ReferralFollowUpType = (typeof ReferralFollowUpType)[keyof typeof ReferralFollowUpType];

export const REFERRAL_FOLLOW_UP_TYPE_LABELS: Record<ReferralFollowUpType, string> = {
  CHECK_IN: "Check-in",
  VISIT_DAY: "Visit day check",
  DAY_30: "30-day review",
  DAY_90: "90-day review",
  CLOSING: "Closing check",
};

export const SchoolAttendance = {
  YES: "YES",
  PARTLY: "PARTLY",
  NO: "NO",
} as const;
export type SchoolAttendance = (typeof SchoolAttendance)[keyof typeof SchoolAttendance];

export const SCHOOL_ATTENDANCE_LABELS: Record<SchoolAttendance, string> = {
  YES: "Yes",
  PARTLY: "Partly",
  NO: "No",
};
