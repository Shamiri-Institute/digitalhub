import { relations } from "drizzle-orm";

import {
  account,
  adminUser,
  attendanceDocuments,
  clinicalCaseNotes,
  clinicalCaseReopening,
  clinicalCaseReview,
  clinicalCaseTermination,
  clinicalCaseTransferTrail,
  clinicalFollowUpTreatmentPlan,
  clinicalFollowUpTreatmentPlanAuditTrail,
  clinicalLead,
  clinicalScreeningInfo,
  clinicalSessionAttendance,
  clinicalTeam,
  survey,
  surveyPrintFile,
  surveyPrintRun,
  surveyAnswer,
  surveyAuditEvent,
  surveyQuestionnaire,
  surveyQuestionnairePage,
  surveyScanPage,
  surveyUpload,
  surveyVersion,
  surveyVersionField,
  fellow,
  fellowAttendance,
  fellowComplaints,
  fellowGroupReport,
  fellowReportingNotes,
  hub,
  hubCoordinator,
  implementer,
  implementerMember,
  interventionGroup,
  interventionGroupReport,
  interventionSession,
  interventionSessionNote,
  interventionSessionRating,
  monthlySupervisorEvaluation,
  overallFellowEvaluation,
  payoutStatements,
  project,
  referralFacility,
  school,
  schoolDropoutHistory,
  schoolFeedback,
  session,
  sessionComment,
  sessionName,
  sessionRecording,
  transcription,
  fidelityRating,
  student,
  studentAttendance,
  studentGroupTransferTrail,
  studentOutcome,
  studentReportingNotes,
  supervisor,
  supervisorAttendance,
  supervisorComplaints,
  teacher,
  teacherReferral,
  teacherReferralBrief,
  teacherReferralClinicalNote,
  teacherReferralEvent,
  teacherReferralFollowUp,
  ticketAttachments,
  ticketEvents,
  tickets,
  triageEvent,
  triageEventAudit,
  user,
  weeklyFellowRatings,
  weeklyHubReport,
  weeklyTeamMeetingReport,
} from "./schema";

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
    relationName: "Account_user",
  }),
}));

export const attendanceDocumentsRelations = relations(attendanceDocuments, ({ one }) => ({
  group: one(interventionGroup, {
    fields: [attendanceDocuments.groupId],
    references: [interventionGroup.id],
    relationName: "AttendanceDocuments_group",
  }),
  session: one(interventionSession, {
    fields: [attendanceDocuments.sessionId],
    references: [interventionSession.id],
    relationName: "AttendanceDocuments_session",
  }),
  user: one(user, {
    fields: [attendanceDocuments.uploadedBy],
    references: [user.id],
    relationName: "AttendanceDocuments_user",
  }),
}));

export const clinicalCaseNotesRelations = relations(clinicalCaseNotes, ({ one }) => ({
  case: one(clinicalScreeningInfo, {
    fields: [clinicalCaseNotes.caseId],
    references: [clinicalScreeningInfo.id],
    relationName: "ClinicalCaseNotes_case",
  }),
  session: one(clinicalSessionAttendance, {
    fields: [clinicalCaseNotes.sessionId],
    references: [clinicalSessionAttendance.id],
    relationName: "ClinicalCaseNotes_session",
  }),
  user: one(user, {
    fields: [clinicalCaseNotes.createdBy],
    references: [user.id],
    relationName: "ClinicalCaseNotes_user",
  }),
}));

export const clinicalCaseReopeningRelations = relations(clinicalCaseReopening, ({ one }) => ({
  case: one(clinicalScreeningInfo, {
    fields: [clinicalCaseReopening.caseId],
    references: [clinicalScreeningInfo.id],
  }),
  user: one(user, {
    fields: [clinicalCaseReopening.createdBy],
    references: [user.id],
  }),
}));

export const clinicalCaseReviewRelations = relations(clinicalCaseReview, ({ one }) => ({
  termination: one(clinicalCaseTermination, {
    fields: [clinicalCaseReview.terminationId],
    references: [clinicalCaseTermination.id],
  }),
  reopening: one(clinicalCaseReopening, {
    fields: [clinicalCaseReview.reopeningId],
    references: [clinicalCaseReopening.id],
  }),
}));

export const clinicalCaseTerminationRelations = relations(clinicalCaseTermination, ({ one }) => ({
  case: one(clinicalScreeningInfo, {
    fields: [clinicalCaseTermination.caseId],
    references: [clinicalScreeningInfo.id],
    relationName: "ClinicalCaseTermination_case",
  }),
  session: one(clinicalSessionAttendance, {
    fields: [clinicalCaseTermination.sessionId],
    references: [clinicalSessionAttendance.id],
    relationName: "ClinicalCaseTermination_session",
  }),
  user: one(user, {
    fields: [clinicalCaseTermination.createdBy],
    references: [user.id],
    relationName: "ClinicalCaseTermination_user",
  }),
}));

export const clinicalCaseTransferTrailRelations = relations(
  clinicalCaseTransferTrail,
  ({ one }) => ({
    case: one(clinicalScreeningInfo, {
      fields: [clinicalCaseTransferTrail.caseId],
      references: [clinicalScreeningInfo.id],
      relationName: "ClinicalCaseTransferTrail_case",
    }),
  }),
);

export const clinicalFollowUpTreatmentPlanRelations = relations(
  clinicalFollowUpTreatmentPlan,
  ({ one }) => ({
    case: one(clinicalScreeningInfo, {
      fields: [clinicalFollowUpTreatmentPlan.caseId],
      references: [clinicalScreeningInfo.id],
    }),
  }),
);

export const clinicalFollowUpTreatmentPlanAuditTrailRelations = relations(
  clinicalFollowUpTreatmentPlanAuditTrail,
  ({ one }) => ({
    user: one(user, {
      fields: [clinicalFollowUpTreatmentPlanAuditTrail.userId],
      references: [user.id],
      relationName: "ClinicalFollowUpTreatmentPlanAuditTrail_user",
    }),
    case: one(clinicalScreeningInfo, {
      fields: [clinicalFollowUpTreatmentPlanAuditTrail.caseId],
      references: [clinicalScreeningInfo.id],
      relationName: "ClinicalFollowUpTreatmentPlanAuditTrail_case",
    }),
  }),
);

export const clinicalLeadRelations = relations(clinicalLead, ({ one, many }) => ({
  clinicalScreeningCases: many(clinicalScreeningInfo, {
    relationName: "ClinicalScreeningInfo_clinicalLead",
  }),
  teachersAdded: many(teacher, { relationName: "Teacher_addedByClinicalLead" }),
  assignedHub: one(hub, {
    fields: [clinicalLead.assignedHubId],
    references: [hub.id],
    relationName: "ClinicalLead_assignedHub",
  }),
  implementer: one(implementer, {
    fields: [clinicalLead.implementerId],
    references: [implementer.id],
    relationName: "ClinicalLead_implementer",
  }),
}));

export const clinicalScreeningInfoRelations = relations(clinicalScreeningInfo, ({ one, many }) => ({
  student: one(student, {
    fields: [clinicalScreeningInfo.studentId],
    references: [student.id],
    relationName: "ClinicalScreeningInfo_student",
  }),
  currentSupervisor: one(supervisor, {
    fields: [clinicalScreeningInfo.currentSupervisorId],
    references: [supervisor.id],
    relationName: "ClinicalScreeningInfo_currentSupervisor",
  }),
  referredToSupervisor: one(supervisor, {
    fields: [clinicalScreeningInfo.referredToSupervisorId],
    references: [supervisor.id],
    relationName: "referredtocases",
  }),
  referredFromSupervisor: one(supervisor, {
    fields: [clinicalScreeningInfo.referredFrom],
    references: [supervisor.id],
    relationName: "ClinicalScreeningInfo_referredFromSupervisor",
  }),
  sessionWhenCaseIsFlagged: one(interventionSession, {
    fields: [clinicalScreeningInfo.sessionWhenCaseIsFlaggedId],
    references: [interventionSession.id],
    relationName: "ClinicalScreeningInfo_sessionWhenCaseIsFlagged",
  }),
  clinicalLead: one(clinicalLead, {
    fields: [clinicalScreeningInfo.clinicalLeadId],
    references: [clinicalLead.id],
    relationName: "ClinicalScreeningInfo_clinicalLead",
  }),
  caseTransferTrail: many(clinicalCaseTransferTrail, {
    relationName: "ClinicalCaseTransferTrail_case",
  }),
  sessions: many(clinicalSessionAttendance, { relationName: "ClinicalSessionAttendance_case" }),
  followUptreatmentPlan: one(clinicalFollowUpTreatmentPlan),
  clinicalFollowUpTreatmentPlanAuditTrail: many(clinicalFollowUpTreatmentPlanAuditTrail, {
    relationName: "ClinicalFollowUpTreatmentPlanAuditTrail_case",
  }),
  clinicalCaseNotes: many(clinicalCaseNotes, { relationName: "ClinicalCaseNotes_case" }),
  clinicalCaseTermination: many(clinicalCaseTermination, {
    relationName: "ClinicalCaseTermination_case",
  }),
}));

export const clinicalSessionAttendanceRelations = relations(
  clinicalSessionAttendance,
  ({ one, many }) => ({
    case: one(clinicalScreeningInfo, {
      fields: [clinicalSessionAttendance.caseId],
      references: [clinicalScreeningInfo.id],
      relationName: "ClinicalSessionAttendance_case",
    }),
    clinicalCaseNotes: many(clinicalCaseNotes, { relationName: "ClinicalCaseNotes_session" }),
    clinicalCaseTermination: many(clinicalCaseTermination, {
      relationName: "ClinicalCaseTermination_session",
    }),
  }),
);

export const clinicalTeamRelations = relations(clinicalTeam, ({ one }) => ({
  assignedHub: one(hub, {
    fields: [clinicalTeam.assignedHubId],
    references: [hub.id],
    relationName: "ClinicalTeam_assignedHub",
  }),
  implementer: one(implementer, {
    fields: [clinicalTeam.implementerId],
    references: [implementer.id],
    relationName: "ClinicalTeam_implementer",
  }),
}));

export const teacherRelations = relations(teacher, ({ one }) => ({
  implementer: one(implementer, {
    fields: [teacher.implementerId],
    references: [implementer.id],
    relationName: "Teacher_implementer",
  }),
  school: one(school, {
    fields: [teacher.schoolId],
    references: [school.id],
    relationName: "Teacher_school",
  }),
  addedByClinicalLead: one(clinicalLead, {
    fields: [teacher.addedByClinicalLeadId],
    references: [clinicalLead.id],
    relationName: "Teacher_addedByClinicalLead",
  }),
}));

export const surveyRelations = relations(survey, ({ one, many }) => ({
  implementer: one(implementer, {
    fields: [survey.implementerId],
    references: [implementer.id],
    relationName: "Survey_implementer",
  }),
  project: one(project, {
    fields: [survey.projectId],
    references: [project.id],
    relationName: "Survey_project",
  }),
  versions: many(surveyVersion, { relationName: "SurveyVersion_survey" }),
}));

export const surveyVersionRelations = relations(surveyVersion, ({ one, many }) => ({
  survey: one(survey, {
    fields: [surveyVersion.surveyId],
    references: [survey.id],
    relationName: "SurveyVersion_survey",
  }),
  basedOnVersion: one(surveyVersion, {
    fields: [surveyVersion.basedOnVersionId],
    references: [surveyVersion.id],
    relationName: "SurveyVersion_basedOnVersion",
  }),
  printRuns: many(surveyPrintRun, { relationName: "SurveyPrintRun_version" }),
  fields: many(surveyVersionField, { relationName: "SurveyVersionField_version" }),
}));

export const surveyVersionFieldRelations = relations(surveyVersionField, ({ one, many }) => ({
  version: one(surveyVersion, {
    fields: [surveyVersionField.versionId],
    references: [surveyVersion.id],
    relationName: "SurveyVersionField_version",
  }),
  answers: many(surveyAnswer, { relationName: "SurveyAnswer_versionField" }),
}));

export const surveyPrintRunRelations = relations(surveyPrintRun, ({ one, many }) => ({
  version: one(surveyVersion, {
    fields: [surveyPrintRun.versionId],
    references: [surveyVersion.id],
    relationName: "SurveyPrintRun_version",
  }),
  hub: one(hub, {
    fields: [surveyPrintRun.hubId],
    references: [hub.id],
    relationName: "SurveyPrintRun_hub",
  }),
  requestedByUser: one(user, {
    fields: [surveyPrintRun.requestedBy],
    references: [user.id],
    relationName: "SurveyPrintRun_requestedByUser",
  }),
  questionnaires: many(surveyQuestionnaire, { relationName: "SurveyQuestionnaire_printRun" }),
  files: many(surveyPrintFile, { relationName: "SurveyPrintFile_printRun" }),
}));

export const surveyPrintFileRelations = relations(surveyPrintFile, ({ one }) => ({
  printRun: one(surveyPrintRun, {
    fields: [surveyPrintFile.printRunId],
    references: [surveyPrintRun.id],
    relationName: "SurveyPrintFile_printRun",
  }),
  school: one(school, {
    fields: [surveyPrintFile.schoolId],
    references: [school.id],
    relationName: "SurveyPrintFile_school",
  }),
}));

export const surveyUploadRelations = relations(surveyUpload, ({ one, many }) => ({
  hub: one(hub, {
    fields: [surveyUpload.hubId],
    references: [hub.id],
    relationName: "SurveyUpload_hub",
  }),
  uploadedByUser: one(user, {
    fields: [surveyUpload.uploadedBy],
    references: [user.id],
    relationName: "SurveyUpload_uploadedByUser",
  }),
  scanPages: many(surveyScanPage, { relationName: "SurveyScanPage_upload" }),
}));

export const surveyScanPageRelations = relations(surveyScanPage, ({ one, many }) => ({
  upload: one(surveyUpload, {
    fields: [surveyScanPage.uploadId],
    references: [surveyUpload.id],
    relationName: "SurveyScanPage_upload",
  }),
  questionnairePage: one(surveyQuestionnairePage, {
    fields: [surveyScanPage.questionnairePageId],
    references: [surveyQuestionnairePage.id],
    relationName: "SurveyScanPage_questionnairePage",
  }),
  duplicateOf: one(surveyScanPage, {
    fields: [surveyScanPage.duplicateOfId],
    references: [surveyScanPage.id],
    relationName: "SurveyScanPage_duplicateOf",
  }),
  duplicates: many(surveyScanPage, { relationName: "SurveyScanPage_duplicateOf" }),
  answers: many(surveyAnswer, { relationName: "SurveyAnswer_scanPage" }),
}));

export const surveyAnswerRelations = relations(surveyAnswer, ({ one }) => ({
  questionnaire: one(surveyQuestionnaire, {
    fields: [surveyAnswer.questionnaireId],
    references: [surveyQuestionnaire.id],
    relationName: "SurveyAnswer_questionnaire",
  }),
  versionField: one(surveyVersionField, {
    fields: [surveyAnswer.versionId, surveyAnswer.field],
    references: [surveyVersionField.versionId, surveyVersionField.field],
    relationName: "SurveyAnswer_versionField",
  }),
  scanPage: one(surveyScanPage, {
    fields: [surveyAnswer.scanPageId],
    references: [surveyScanPage.id],
    relationName: "SurveyAnswer_scanPage",
  }),
  reviewedByUser: one(user, {
    fields: [surveyAnswer.reviewedBy],
    references: [user.id],
    relationName: "SurveyAnswer_reviewedByUser",
  }),
}));

export const surveyQuestionnaireRelations = relations(surveyQuestionnaire, ({ one, many }) => ({
  printRun: one(surveyPrintRun, {
    fields: [surveyQuestionnaire.printRunId],
    references: [surveyPrintRun.id],
    relationName: "SurveyQuestionnaire_printRun",
  }),
  version: one(surveyVersion, {
    fields: [surveyQuestionnaire.versionId],
    references: [surveyVersion.id],
    relationName: "SurveyQuestionnaire_version",
  }),
  school: one(school, {
    fields: [surveyQuestionnaire.schoolId],
    references: [school.id],
    relationName: "SurveyQuestionnaire_school",
  }),
  student: one(student, {
    fields: [surveyQuestionnaire.studentId],
    references: [student.id],
    relationName: "SurveyQuestionnaire_student",
  }),
  pages: many(surveyQuestionnairePage, { relationName: "SurveyQuestionnairePage_questionnaire" }),
  answers: many(surveyAnswer, { relationName: "SurveyAnswer_questionnaire" }),
}));

export const surveyAuditEventRelations = relations(surveyAuditEvent, ({ one }) => ({
  actorUser: one(user, {
    fields: [surveyAuditEvent.actorUserId],
    references: [user.id],
    relationName: "SurveyAuditEvent_actorUser",
  }),
}));

export const surveyQuestionnairePageRelations = relations(
  surveyQuestionnairePage,
  ({ one, many }) => ({
    questionnaire: one(surveyQuestionnaire, {
      fields: [surveyQuestionnairePage.questionnaireId],
      references: [surveyQuestionnaire.id],
      relationName: "SurveyQuestionnairePage_questionnaire",
    }),
    scans: many(surveyScanPage, { relationName: "SurveyScanPage_questionnairePage" }),
  }),
);

export const fellowRelations = relations(fellow, ({ one, many }) => ({
  studentAttendances: many(studentAttendance, { relationName: "StudentAttendance_fellow" }),
  triageEvents: many(triageEvent, { relationName: "TriageEvent_fellow" }),
  hub: one(hub, { fields: [fellow.hubId], references: [hub.id], relationName: "Fellow_hub" }),
  implementer: one(implementer, {
    fields: [fellow.implementerId],
    references: [implementer.id],
    relationName: "Fellow_implementer",
  }),
  supervisor: one(supervisor, {
    fields: [fellow.supervisorId],
    references: [supervisor.id],
    relationName: "Fellow_supervisor",
  }),
  fellowAttendances: many(fellowAttendance, { relationName: "FellowAttendance_fellow" }),
  groups: many(interventionGroup, { relationName: "InterventionGroup_leader" }),
  fellowGroupReports: many(fellowGroupReport, { relationName: "FellowGroupReport_fellow" }),
  fellowReportingNotes: many(fellowReportingNotes, { relationName: "FellowReportingNotes_fellow" }),
  overallFellowEvaluation: many(overallFellowEvaluation, {
    relationName: "OverallFellowEvaluation_fellow",
  }),
  fellowComplaints: many(fellowComplaints, { relationName: "FellowComplaints_fellow" }),
  weeklyFellowRatings: many(weeklyFellowRatings, { relationName: "WeeklyFellowRatings_fellow" }),
  sessionRecordings: many(sessionRecording, { relationName: "SessionRecording_fellow" }),
}));

export const fellowAttendanceRelations = relations(fellowAttendance, ({ one, many }) => ({
  fellow: one(fellow, {
    fields: [fellowAttendance.fellowId],
    references: [fellow.id],
    relationName: "FellowAttendance_fellow",
  }),
  supervisor: one(supervisor, {
    fields: [fellowAttendance.supervisorId],
    references: [supervisor.id],
    relationName: "FellowAttendance_supervisor",
  }),
  session: one(interventionSession, {
    fields: [fellowAttendance.sessionId],
    references: [interventionSession.id],
    relationName: "FellowAttendance_session",
  }),
  group: one(interventionGroup, {
    fields: [fellowAttendance.groupId],
    references: [interventionGroup.id],
    relationName: "FellowAttendance_group",
  }),
  user: one(user, {
    fields: [fellowAttendance.markedBy],
    references: [user.id],
    relationName: "FellowAttendance_user",
  }),
  PayoutStatements: many(payoutStatements, { relationName: "PayoutStatements_fellowAttendance" }),
}));

export const fellowComplaintsRelations = relations(fellowComplaints, ({ one }) => ({
  supervisor: one(supervisor, {
    fields: [fellowComplaints.supervisorId],
    references: [supervisor.id],
    relationName: "FellowComplaints_supervisor",
  }),
  fellow: one(fellow, {
    fields: [fellowComplaints.fellowId],
    references: [fellow.id],
    relationName: "FellowComplaints_fellow",
  }),
  user: one(user, {
    fields: [fellowComplaints.createdBy],
    references: [user.id],
    relationName: "FellowComplaints_user",
  }),
}));

export const fellowGroupReportRelations = relations(fellowGroupReport, ({ one }) => ({
  fellow: one(fellow, {
    fields: [fellowGroupReport.fellowId],
    references: [fellow.id],
    relationName: "FellowGroupReport_fellow",
  }),
  group: one(interventionGroup, {
    fields: [fellowGroupReport.groupId],
    references: [interventionGroup.id],
    relationName: "FellowGroupReport_group",
  }),
}));

export const fellowReportingNotesRelations = relations(fellowReportingNotes, ({ one }) => ({
  supervisor: one(supervisor, {
    fields: [fellowReportingNotes.supervisorId],
    references: [supervisor.id],
    relationName: "FellowReportingNotes_supervisor",
  }),
  fellow: one(fellow, {
    fields: [fellowReportingNotes.fellowId],
    references: [fellow.id],
    relationName: "FellowReportingNotes_fellow",
  }),
}));

export const hubRelations = relations(hub, ({ one, many }) => ({
  triageEvents: many(triageEvent, { relationName: "TriageEvent_hub" }),
  fellows: many(fellow, { relationName: "Fellow_hub" }),
  supervisors: many(supervisor, { relationName: "Supervisor_hub" }),
  schools: many(school, { relationName: "School_hub" }),
  implementer: one(implementer, {
    fields: [hub.implementerId],
    references: [implementer.id],
    relationName: "Hub_implementer",
  }),
  project: one(project, {
    fields: [hub.projectId],
    references: [project.id],
    relationName: "Hub_project",
  }),
  coordinators: many(hubCoordinator, { relationName: "HubCoordinator_assignedHub" }),
  hubSessions: many(interventionSession, { relationName: "InterventionSession_hub" }),
  weeklyHubReports: many(weeklyHubReport, { relationName: "WeeklyHubReport_hub" }),
  WeeklyTeamMeetingReport: many(weeklyTeamMeetingReport, {
    relationName: "WeeklyTeamMeetingReport_hub",
  }),
  sessions: many(sessionName, { relationName: "SessionName_hub" }),
  clinicalLeads: many(clinicalLead, { relationName: "ClinicalLead_assignedHub" }),
  clinicalTeam: many(clinicalTeam, { relationName: "ClinicalTeam_assignedHub" }),
  referralFacilities: many(referralFacility, { relationName: "ReferralFacility_hub" }),
}));

export const referralFacilityRelations = relations(referralFacility, ({ one }) => ({
  hub: one(hub, {
    fields: [referralFacility.hubId],
    references: [hub.id],
    relationName: "ReferralFacility_hub",
  }),
}));

export const hubCoordinatorRelations = relations(hubCoordinator, ({ one, many }) => ({
  supervisorComplaints: many(supervisorComplaints, {
    relationName: "SupervisorComplaints_hubCoordinator",
  }),
  MonthlySupervisorEvaluation: many(monthlySupervisorEvaluation, {
    relationName: "MonthlySupervisorEvaluation_hubCoordinator",
  }),
  implementer: one(implementer, {
    fields: [hubCoordinator.implementerId],
    references: [implementer.id],
    relationName: "HubCoordinator_implementer",
  }),
  assignedHub: one(hub, {
    fields: [hubCoordinator.assignedHubId],
    references: [hub.id],
    relationName: "HubCoordinator_assignedHub",
  }),
  weeklyHubReports: many(weeklyHubReport, { relationName: "WeeklyHubReport_hubCoordinator" }),
  WeeklyTeamMeetingReport: many(weeklyTeamMeetingReport, {
    relationName: "WeeklyTeamMeetingReport_hubCoordinator",
  }),
}));

export const implementerRelations = relations(implementer, ({ many }) => ({
  memberships: many(implementerMember, { relationName: "ImplementerMember_implementer" }),
  studentOutcomes: many(studentOutcome, { relationName: "StudentOutcome_implementer" }),
  fellows: many(fellow, { relationName: "Fellow_implementer" }),
  supervisors: many(supervisor, { relationName: "Supervisor_implementer" }),
  hubs: many(hub, { relationName: "Hub_implementer" }),
  hubCoordinators: many(hubCoordinator, { relationName: "HubCoordinator_implementer" }),
  clinicalLeads: many(clinicalLead, { relationName: "ClinicalLead_implementer" }),
  clinicalTeam: many(clinicalTeam, { relationName: "ClinicalTeam_implementer" }),
  teachers: many(teacher, { relationName: "Teacher_implementer" }),
  admins: many(adminUser, { relationName: "AdminUser_implementer" }),
}));

export const adminUserRelations = relations(adminUser, ({ one }) => ({
  implementer: one(implementer, {
    fields: [adminUser.implementerId],
    references: [implementer.id],
    relationName: "AdminUser_implementer",
  }),
}));

export const implementerMemberRelations = relations(implementerMember, ({ one }) => ({
  implementer: one(implementer, {
    fields: [implementerMember.implementerId],
    references: [implementer.id],
    relationName: "ImplementerMember_implementer",
  }),
  user: one(user, {
    fields: [implementerMember.userId],
    references: [user.id],
    relationName: "ImplementerMember_user",
  }),
}));

export const interventionGroupRelations = relations(interventionGroup, ({ one, many }) => ({
  students: many(student, { relationName: "Student_assignedGroup" }),
  studentAttendances: many(studentAttendance, { relationName: "StudentAttendance_group" }),
  fellowAttendances: many(fellowAttendance, { relationName: "FellowAttendance_group" }),
  leader: one(fellow, {
    fields: [interventionGroup.leaderId],
    references: [fellow.id],
    relationName: "InterventionGroup_leader",
  }),
  school: one(school, {
    fields: [interventionGroup.schoolId],
    references: [school.id],
    relationName: "InterventionGroup_school",
  }),
  project: one(project, {
    fields: [interventionGroup.projectId],
    references: [project.id],
    relationName: "InterventionGroup_project",
  }),
  fellowGroupReports: many(fellowGroupReport, { relationName: "FellowGroupReport_group" }),
  interventionGroupReports: many(interventionGroupReport, {
    relationName: "InterventionGroupReport_group",
  }),
  studentGroupTransferTrail: many(studentGroupTransferTrail, {
    relationName: "StudentGroupTransferTrail_fromGroup",
  }),
  sessionRecordings: many(sessionRecording, { relationName: "SessionRecording_group" }),
  attendanceDocuments: many(attendanceDocuments, { relationName: "AttendanceDocuments_group" }),
}));

export const interventionGroupReportRelations = relations(interventionGroupReport, ({ one }) => ({
  group: one(interventionGroup, {
    fields: [interventionGroupReport.groupId],
    references: [interventionGroup.id],
    relationName: "InterventionGroupReport_group",
  }),
  session: one(interventionSession, {
    fields: [interventionGroupReport.sessionId],
    references: [interventionSession.id],
    relationName: "InterventionGroupReport_session",
  }),
}));

export const interventionSessionRelations = relations(interventionSession, ({ one, many }) => ({
  studentAttendances: many(studentAttendance, { relationName: "StudentAttendance_session" }),
  triageEvents: many(triageEvent, { relationName: "TriageEvent_session" }),
  fellowAttendances: many(fellowAttendance, { relationName: "FellowAttendance_session" }),
  supervisorAttendances: many(supervisorAttendance, {
    relationName: "SupervisorAttendance_session",
  }),
  session: one(sessionName, {
    fields: [interventionSession.sessionId],
    references: [sessionName.id],
    relationName: "InterventionSession_session",
  }),
  school: one(school, {
    fields: [interventionSession.schoolId],
    references: [school.id],
    relationName: "InterventionSession_school",
  }),
  project: one(project, {
    fields: [interventionSession.projectId],
    references: [project.id],
    relationName: "InterventionSession_project",
  }),
  hub: one(hub, {
    fields: [interventionSession.hubId],
    references: [hub.id],
    relationName: "InterventionSession_hub",
  }),
  sessionRatings: many(interventionSessionRating, {
    relationName: "InterventionSessionRating_session",
  }),
  sessionNotes: many(interventionSessionNote, { relationName: "InterventionSessionNote_session" }),
  InterventionGroupReport: many(interventionGroupReport, {
    relationName: "InterventionGroupReport_session",
  }),
  sessionComments: many(sessionComment, { relationName: "SessionComment_session" }),
  clinicalCases: many(clinicalScreeningInfo, {
    relationName: "ClinicalScreeningInfo_sessionWhenCaseIsFlagged",
  }),
  sessionRecordings: many(sessionRecording, { relationName: "SessionRecording_session" }),
  attendanceDocuments: many(attendanceDocuments, { relationName: "AttendanceDocuments_session" }),
}));

export const interventionSessionNoteRelations = relations(interventionSessionNote, ({ one }) => ({
  session: one(interventionSession, {
    fields: [interventionSessionNote.sessionId],
    references: [interventionSession.id],
    relationName: "InterventionSessionNote_session",
  }),
  supervisor: one(supervisor, {
    fields: [interventionSessionNote.supervisorId],
    references: [supervisor.id],
    relationName: "InterventionSessionNote_supervisor",
  }),
}));

export const interventionSessionRatingRelations = relations(
  interventionSessionRating,
  ({ one }) => ({
    session: one(interventionSession, {
      fields: [interventionSessionRating.sessionId],
      references: [interventionSession.id],
      relationName: "InterventionSessionRating_session",
    }),
    supervisor: one(supervisor, {
      fields: [interventionSessionRating.supervisorId],
      references: [supervisor.id],
      relationName: "InterventionSessionRating_supervisor",
    }),
  }),
);

export const monthlySupervisorEvaluationRelations = relations(
  monthlySupervisorEvaluation,
  ({ one }) => ({
    project: one(project, {
      fields: [monthlySupervisorEvaluation.projectId],
      references: [project.id],
      relationName: "MonthlySupervisorEvaluation_project",
    }),
    supervisor: one(supervisor, {
      fields: [monthlySupervisorEvaluation.supervisorId],
      references: [supervisor.id],
      relationName: "MonthlySupervisorEvaluation_supervisor",
    }),
    hubCoordinator: one(hubCoordinator, {
      fields: [monthlySupervisorEvaluation.hubCoordinatorId],
      references: [hubCoordinator.id],
      relationName: "MonthlySupervisorEvaluation_hubCoordinator",
    }),
  }),
);

export const overallFellowEvaluationRelations = relations(overallFellowEvaluation, ({ one }) => ({
  supervisor: one(supervisor, {
    fields: [overallFellowEvaluation.supervisorId],
    references: [supervisor.id],
    relationName: "OverallFellowEvaluation_supervisor",
  }),
  fellow: one(fellow, {
    fields: [overallFellowEvaluation.fellowId],
    references: [fellow.id],
    relationName: "OverallFellowEvaluation_fellow",
  }),
}));

export const payoutStatementsRelations = relations(payoutStatements, ({ one }) => ({
  fellowAttendance: one(fellowAttendance, {
    fields: [payoutStatements.fellowAttendanceId],
    references: [fellowAttendance.id],
    relationName: "PayoutStatements_fellowAttendance",
  }),
  user: one(user, {
    fields: [payoutStatements.createdBy],
    references: [user.id],
    relationName: "PayoutStatements_user",
  }),
  confirmedByUser: one(user, {
    fields: [payoutStatements.confirmedBy],
    references: [user.id],
    relationName: "payout_statements_confirmed_by",
  }),
}));

export const projectRelations = relations(project, ({ many }) => ({
  usersWithActiveProject: many(user, { relationName: "UserActiveProject" }),
  supervisorComplaints: many(supervisorComplaints, {
    relationName: "SupervisorComplaints_project",
  }),
  MonthlySupervisorEvaluation: many(monthlySupervisorEvaluation, {
    relationName: "MonthlySupervisorEvaluation_project",
  }),
  hubs: many(hub, { relationName: "Hub_project" }),
  interventionSessions: many(interventionSession, { relationName: "InterventionSession_project" }),
  interventionGroups: many(interventionGroup, { relationName: "InterventionGroup_project" }),
}));

export const schoolRelations = relations(school, ({ one, many }) => ({
  students: many(student, { relationName: "Student_school" }),
  teachers: many(teacher, { relationName: "Teacher_school" }),
  hub: one(hub, { fields: [school.hubId], references: [hub.id], relationName: "School_hub" }),
  assignedSupervisor: one(supervisor, {
    fields: [school.assignedSupervisorId],
    references: [supervisor.id],
    relationName: "School_assignedSupervisor",
  }),
  schoolFeedbacks: many(schoolFeedback, { relationName: "SchoolFeedback_School" }),
  schoolDropoutHistory: many(schoolDropoutHistory, { relationName: "SchoolDropoutHistory_school" }),
  interventionSessions: many(interventionSession, { relationName: "InterventionSession_school" }),
  interventionGroups: many(interventionGroup, { relationName: "InterventionGroup_school" }),
  sessionRecordings: many(sessionRecording, { relationName: "SessionRecording_school" }),
}));

export const schoolDropoutHistoryRelations = relations(schoolDropoutHistory, ({ one }) => ({
  user: one(user, {
    fields: [schoolDropoutHistory.userId],
    references: [user.id],
    relationName: "SchoolDropoutHistory_user",
  }),
  school: one(school, {
    fields: [schoolDropoutHistory.schoolId],
    references: [school.id],
    relationName: "SchoolDropoutHistory_school",
  }),
}));

export const schoolFeedbackRelations = relations(schoolFeedback, ({ one }) => ({
  School: one(school, {
    fields: [schoolFeedback.schoolId],
    references: [school.id],
    relationName: "SchoolFeedback_School",
  }),
  user: one(user, {
    fields: [schoolFeedback.userId],
    references: [user.id],
    relationName: "SchoolFeedback_user",
  }),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
    relationName: "Session_user",
  }),
}));

export const sessionCommentRelations = relations(sessionComment, ({ one }) => ({
  session: one(interventionSession, {
    fields: [sessionComment.sessionId],
    references: [interventionSession.id],
    relationName: "SessionComment_session",
  }),
  user: one(user, {
    fields: [sessionComment.userId],
    references: [user.id],
    relationName: "SessionComment_user",
  }),
}));

export const sessionNameRelations = relations(sessionName, ({ one, many }) => ({
  InterventionSession: many(interventionSession, { relationName: "InterventionSession_session" }),
  hub: one(hub, {
    fields: [sessionName.hubId],
    references: [hub.id],
    relationName: "SessionName_hub",
  }),
}));

export const sessionRecordingRelations = relations(sessionRecording, ({ one, many }) => ({
  transcriptions: many(transcription),
  fidelityRatings: many(fidelityRating),
  fellow: one(fellow, {
    fields: [sessionRecording.fellowId],
    references: [fellow.id],
    relationName: "SessionRecording_fellow",
  }),
  school: one(school, {
    fields: [sessionRecording.schoolId],
    references: [school.id],
    relationName: "SessionRecording_school",
  }),
  group: one(interventionGroup, {
    fields: [sessionRecording.groupId],
    references: [interventionGroup.id],
    relationName: "SessionRecording_group",
  }),
  session: one(interventionSession, {
    fields: [sessionRecording.sessionId],
    references: [interventionSession.id],
    relationName: "SessionRecording_session",
  }),
  uploader: one(user, {
    fields: [sessionRecording.uploadedBy],
    references: [user.id],
    relationName: "SessionRecording_uploader",
  }),
  supervisor: one(supervisor, {
    fields: [sessionRecording.supervisorId],
    references: [supervisor.id],
    relationName: "SessionRecording_supervisor",
  }),
}));

export const studentRelations = relations(student, ({ one, many }) => ({
  school: one(school, {
    fields: [student.schoolId],
    references: [school.id],
    relationName: "Student_school",
  }),
  assignedGroup: one(interventionGroup, {
    fields: [student.assignedGroupId],
    references: [interventionGroup.id],
    relationName: "Student_assignedGroup",
  }),
  studentAttendances: many(studentAttendance, { relationName: "StudentAttendance_student" }),
  triageEvents: many(triageEvent, { relationName: "TriageEvent_student" }),
  studentOutcome: many(studentOutcome, { relationName: "StudentOutcome_student" }),
  studentReportingNotes: many(studentReportingNotes, {
    relationName: "StudentReportingNotes_student",
  }),
  clinicalCases: many(clinicalScreeningInfo, { relationName: "ClinicalScreeningInfo_student" }),
  studentGroupTransferTrail: many(studentGroupTransferTrail, {
    relationName: "StudentGroupTransferTrail_student",
  }),
}));

export const studentAttendanceRelations = relations(studentAttendance, ({ one, many }) => ({
  student: one(student, {
    fields: [studentAttendance.studentId],
    references: [student.id],
    relationName: "StudentAttendance_student",
  }),
  session: one(interventionSession, {
    fields: [studentAttendance.sessionId],
    references: [interventionSession.id],
    relationName: "StudentAttendance_session",
  }),
  group: one(interventionGroup, {
    fields: [studentAttendance.groupId],
    references: [interventionGroup.id],
    relationName: "StudentAttendance_group",
  }),
  fellow: one(fellow, {
    fields: [studentAttendance.fellowId],
    references: [fellow.id],
    relationName: "StudentAttendance_fellow",
  }),
  user: one(user, {
    fields: [studentAttendance.markedBy],
    references: [user.id],
    relationName: "StudentAttendance_user",
  }),
  triageEvents: many(triageEvent, { relationName: "TriageEvent_studentAttendance" }),
}));

export const studentGroupTransferTrailRelations = relations(
  studentGroupTransferTrail,
  ({ one }) => ({
    student: one(student, {
      fields: [studentGroupTransferTrail.studentId],
      references: [student.id],
      relationName: "StudentGroupTransferTrail_student",
    }),
    fromGroup: one(interventionGroup, {
      fields: [studentGroupTransferTrail.fromGroupId],
      references: [interventionGroup.id],
      relationName: "StudentGroupTransferTrail_fromGroup",
    }),
  }),
);

export const studentOutcomeRelations = relations(studentOutcome, ({ one }) => ({
  student: one(student, {
    fields: [studentOutcome.shamiriId],
    references: [student.visibleId],
    relationName: "StudentOutcome_student",
  }),
  implementer: one(implementer, {
    fields: [studentOutcome.implementerId],
    references: [implementer.visibleId],
    relationName: "StudentOutcome_implementer",
  }),
}));

export const studentReportingNotesRelations = relations(studentReportingNotes, ({ one }) => ({
  supervisor: one(supervisor, {
    fields: [studentReportingNotes.supervisorId],
    references: [supervisor.id],
    relationName: "StudentReportingNotes_supervisor",
  }),
  student: one(student, {
    fields: [studentReportingNotes.studentId],
    references: [student.id],
    relationName: "StudentReportingNotes_student",
  }),
  user: one(user, {
    fields: [studentReportingNotes.addedBy],
    references: [user.id],
    relationName: "StudentReportingNotes_user",
  }),
}));

export const supervisorRelations = relations(supervisor, ({ one, many }) => ({
  triageEventsReferred: many(triageEvent, { relationName: "TriageEvent_referredSupervisor" }),
  fellows: many(fellow, { relationName: "Fellow_supervisor" }),
  fellowAttendances: many(fellowAttendance, { relationName: "FellowAttendance_supervisor" }),
  hub: one(hub, {
    fields: [supervisor.hubId],
    references: [hub.id],
    relationName: "Supervisor_hub",
  }),
  implementer: one(implementer, {
    fields: [supervisor.implementerId],
    references: [implementer.id],
    relationName: "Supervisor_implementer",
  }),
  supervisorAttendances: many(supervisorAttendance, {
    relationName: "SupervisorAttendance_supervisor",
  }),
  supervisorComplaints: many(supervisorComplaints, {
    relationName: "SupervisorComplaints_supervisor",
  }),
  monthlySupervisorEvaluation: many(monthlySupervisorEvaluation, {
    relationName: "MonthlySupervisorEvaluation_supervisor",
  }),
  assignedSchools: many(school, { relationName: "School_assignedSupervisor" }),
  sessionRatings: many(interventionSessionRating, {
    relationName: "InterventionSessionRating_supervisor",
  }),
  sessionNotes: many(interventionSessionNote, {
    relationName: "InterventionSessionNote_supervisor",
  }),
  studentReportingNotes: many(studentReportingNotes, {
    relationName: "StudentReportingNotes_supervisor",
  }),
  fellowReportingNotes: many(fellowReportingNotes, {
    relationName: "FellowReportingNotes_supervisor",
  }),
  overallFellowEvaluation: many(overallFellowEvaluation, {
    relationName: "OverallFellowEvaluation_supervisor",
  }),
  clinicalScreeningCases: many(clinicalScreeningInfo, {
    relationName: "ClinicalScreeningInfo_currentSupervisor",
  }),
  referredToMeClinicalCases: many(clinicalScreeningInfo, { relationName: "referredtocases" }),
  referredByMeClinicalCases: many(clinicalScreeningInfo, {
    relationName: "ClinicalScreeningInfo_referredFromSupervisor",
  }),
  fellowComplaints: many(fellowComplaints, { relationName: "FellowComplaints_supervisor" }),
  weeklyFellowRatings: many(weeklyFellowRatings, {
    relationName: "WeeklyFellowRatings_supervisor",
  }),
  sessionRecordings: many(sessionRecording, { relationName: "SessionRecording_supervisor" }),
}));

export const supervisorAttendanceRelations = relations(supervisorAttendance, ({ one }) => ({
  supervisor: one(supervisor, {
    fields: [supervisorAttendance.supervisorId],
    references: [supervisor.id],
    relationName: "SupervisorAttendance_supervisor",
  }),
  session: one(interventionSession, {
    fields: [supervisorAttendance.sessionId],
    references: [interventionSession.id],
    relationName: "SupervisorAttendance_session",
  }),
  user: one(user, {
    fields: [supervisorAttendance.markedBy],
    references: [user.id],
    relationName: "SupervisorAttendance_user",
  }),
}));

export const supervisorComplaintsRelations = relations(supervisorComplaints, ({ one }) => ({
  project: one(project, {
    fields: [supervisorComplaints.projectId],
    references: [project.id],
    relationName: "SupervisorComplaints_project",
  }),
  supervisor: one(supervisor, {
    fields: [supervisorComplaints.supervisorId],
    references: [supervisor.id],
    relationName: "SupervisorComplaints_supervisor",
  }),
  hubCoordinator: one(hubCoordinator, {
    fields: [supervisorComplaints.hubCoordinatorId],
    references: [hubCoordinator.id],
    relationName: "SupervisorComplaints_hubCoordinator",
  }),
}));

export const ticketEventsRelations = relations(ticketEvents, ({ one, many }) => ({
  ticket: one(tickets, {
    fields: [ticketEvents.ticketId],
    references: [tickets.id],
    relationName: "TicketEvents_ticket",
  }),
  actor: one(user, {
    fields: [ticketEvents.actorId],
    references: [user.id],
  }),
  attachments: many(ticketAttachments, { relationName: "TicketAttachments_event" }),
}));

export const ticketAttachmentsRelations = relations(ticketAttachments, ({ one }) => ({
  event: one(ticketEvents, {
    fields: [ticketAttachments.eventId],
    references: [ticketEvents.id],
    relationName: "TicketAttachments_event",
  }),
}));

export const ticketsRelations = relations(tickets, ({ one, many }) => ({
  creator: one(user, {
    fields: [tickets.createdById],
    references: [user.id],
    relationName: "Tickets_creator",
  }),
  events: many(ticketEvents, { relationName: "TicketEvents_ticket" }),
}));

export const triageEventRelations = relations(triageEvent, ({ one, many }) => ({
  studentAttendance: one(studentAttendance, {
    fields: [triageEvent.studentAttendanceId],
    references: [studentAttendance.id],
    relationName: "TriageEvent_studentAttendance",
  }),
  session: one(interventionSession, {
    fields: [triageEvent.sessionId],
    references: [interventionSession.id],
    relationName: "TriageEvent_session",
  }),
  student: one(student, {
    fields: [triageEvent.studentId],
    references: [student.id],
    relationName: "TriageEvent_student",
  }),
  fellow: one(fellow, {
    fields: [triageEvent.fellowId],
    references: [fellow.id],
    relationName: "TriageEvent_fellow",
  }),
  hub: one(hub, {
    fields: [triageEvent.hubId],
    references: [hub.id],
    relationName: "TriageEvent_hub",
  }),
  referredSupervisor: one(supervisor, {
    fields: [triageEvent.referredSupervisorId],
    references: [supervisor.id],
    relationName: "TriageEvent_referredSupervisor",
  }),
  reviewedBy: one(user, {
    fields: [triageEvent.reviewedById],
    references: [user.id],
    relationName: "TriageEventReviewer",
  }),
  auditTrail: many(triageEventAudit, { relationName: "TriageEventAudit_triageEvent" }),
}));

export const triageEventAuditRelations = relations(triageEventAudit, ({ one }) => ({
  triageEvent: one(triageEvent, {
    fields: [triageEventAudit.triageEventId],
    references: [triageEvent.id],
    relationName: "TriageEventAudit_triageEvent",
  }),
  editedBy: one(user, {
    fields: [triageEventAudit.editedById],
    references: [user.id],
    relationName: "TriageEventAudit_editedBy",
  }),
}));

export const userRelations = relations(user, ({ one, many }) => ({
  activeProject: one(project, {
    fields: [user.activeProjectId],
    references: [project.id],
    relationName: "UserActiveProject",
  }),
  accounts: many(account, { relationName: "Account_user" }),
  sessions: many(session, { relationName: "Session_user" }),
  memberships: many(implementerMember, { relationName: "ImplementerMember_user" }),
  studentAttendance: many(studentAttendance, { relationName: "StudentAttendance_user" }),
  reviewedTriageEvents: many(triageEvent, { relationName: "TriageEventReviewer" }),
  triageEventAudits: many(triageEventAudit, { relationName: "TriageEventAudit_editedBy" }),
  fellowAttendance: many(fellowAttendance, { relationName: "FellowAttendance_user" }),
  supervisorAttendance: many(supervisorAttendance, { relationName: "SupervisorAttendance_user" }),
  schoolFeedbacks: many(schoolFeedback, { relationName: "SchoolFeedback_user" }),
  schoolDropoutHistory: many(schoolDropoutHistory, { relationName: "SchoolDropoutHistory_user" }),
  sessionComment: many(sessionComment, { relationName: "SessionComment_user" }),
  studentReportingNotes: many(studentReportingNotes, {
    relationName: "StudentReportingNotes_user",
  }),
  FellowComplaints: many(fellowComplaints, { relationName: "FellowComplaints_user" }),
  payoutStatements: many(payoutStatements, { relationName: "PayoutStatements_user" }),
  confirmedPayouts: many(payoutStatements, { relationName: "payout_statements_confirmed_by" }),
  clinicalFollowUpTreatmentPlanAuditTrail: many(clinicalFollowUpTreatmentPlanAuditTrail, {
    relationName: "ClinicalFollowUpTreatmentPlanAuditTrail_user",
  }),
  clinicalCaseNotes: many(clinicalCaseNotes, { relationName: "ClinicalCaseNotes_user" }),
  clinicalCaseTermination: many(clinicalCaseTermination, {
    relationName: "ClinicalCaseTermination_user",
  }),
  sessionRecordings: many(sessionRecording, { relationName: "SessionRecording_uploader" }),
  attendanceDocuments: many(attendanceDocuments, { relationName: "AttendanceDocuments_user" }),
  tickets: many(tickets, { relationName: "Tickets_creator" }),
}));

export const weeklyFellowRatingsRelations = relations(weeklyFellowRatings, ({ one }) => ({
  fellow: one(fellow, {
    fields: [weeklyFellowRatings.fellowId],
    references: [fellow.id],
    relationName: "WeeklyFellowRatings_fellow",
  }),
  supervisor: one(supervisor, {
    fields: [weeklyFellowRatings.supervisorId],
    references: [supervisor.id],
    relationName: "WeeklyFellowRatings_supervisor",
  }),
}));

export const weeklyHubReportRelations = relations(weeklyHubReport, ({ one }) => ({
  hubCoordinator: one(hubCoordinator, {
    fields: [weeklyHubReport.submittedBy],
    references: [hubCoordinator.id],
    relationName: "WeeklyHubReport_hubCoordinator",
  }),
  hub: one(hub, {
    fields: [weeklyHubReport.hubId],
    references: [hub.id],
    relationName: "WeeklyHubReport_hub",
  }),
}));

export const weeklyTeamMeetingReportRelations = relations(weeklyTeamMeetingReport, ({ one }) => ({
  hubCoordinator: one(hubCoordinator, {
    fields: [weeklyTeamMeetingReport.submittedBy],
    references: [hubCoordinator.id],
    relationName: "WeeklyTeamMeetingReport_hubCoordinator",
  }),
  hub: one(hub, {
    fields: [weeklyTeamMeetingReport.hubId],
    references: [hub.id],
    relationName: "WeeklyTeamMeetingReport_hub",
  }),
}));

export const transcriptionRelations = relations(transcription, ({ one, many }) => ({
  recording: one(sessionRecording, {
    fields: [transcription.recordingId],
    references: [sessionRecording.id],
  }),
  fidelityRatings: many(fidelityRating),
}));

export const fidelityRatingRelations = relations(fidelityRating, ({ one }) => ({
  recording: one(sessionRecording, {
    fields: [fidelityRating.recordingId],
    references: [sessionRecording.id],
  }),
  transcription: one(transcription, {
    fields: [fidelityRating.transcriptionId],
    references: [transcription.id],
  }),
}));

export const teacherReferralRelations = relations(teacherReferral, ({ one, many }) => ({
  school: one(school, {
    fields: [teacherReferral.schoolId],
    references: [school.id],
  }),
  student: one(student, {
    fields: [teacherReferral.studentId],
    references: [student.id],
  }),
  case: one(clinicalScreeningInfo, {
    fields: [teacherReferral.caseId],
    references: [clinicalScreeningInfo.id],
  }),
  clinicalLead: one(clinicalLead, {
    fields: [teacherReferral.clinicalLeadId],
    references: [clinicalLead.id],
  }),
  facility: one(referralFacility, {
    fields: [teacherReferral.facilityId],
    references: [referralFacility.id],
  }),
  brief: one(teacherReferralBrief),
  clinicalNote: one(teacherReferralClinicalNote),
  events: many(teacherReferralEvent, { relationName: "TeacherReferralEvent_referral" }),
  followUps: many(teacherReferralFollowUp, { relationName: "TeacherReferralFollowUp_referral" }),
}));

export const teacherReferralBriefRelations = relations(teacherReferralBrief, ({ one }) => ({
  referral: one(teacherReferral, {
    fields: [teacherReferralBrief.referralId],
    references: [teacherReferral.id],
  }),
}));

export const teacherReferralClinicalNoteRelations = relations(
  teacherReferralClinicalNote,
  ({ one }) => ({
    referral: one(teacherReferral, {
      fields: [teacherReferralClinicalNote.referralId],
      references: [teacherReferral.id],
    }),
  }),
);

export const teacherReferralEventRelations = relations(teacherReferralEvent, ({ one }) => ({
  referral: one(teacherReferral, {
    fields: [teacherReferralEvent.referralId],
    references: [teacherReferral.id],
    relationName: "TeacherReferralEvent_referral",
  }),
}));

export const teacherReferralFollowUpRelations = relations(teacherReferralFollowUp, ({ one }) => ({
  referral: one(teacherReferral, {
    fields: [teacherReferralFollowUp.referralId],
    references: [teacherReferral.id],
    relationName: "TeacherReferralFollowUp_referral",
  }),
  loggedByTeacher: one(teacher, {
    fields: [teacherReferralFollowUp.loggedByTeacherId],
    references: [teacher.id],
  }),
}));
