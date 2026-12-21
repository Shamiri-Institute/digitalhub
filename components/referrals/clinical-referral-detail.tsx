import Link from "next/link";
import type React from "react";

import RenderParsedPhoneNumber from "#/components/common/render-parsed-phone-number";
import { ViewerTimeZoneCookie } from "#/components/common/viewer-time-zone";
import { StatusBadge, UrgencyBadge } from "#/components/referrals/badges";
import { FollowUpList } from "#/components/referrals/follow-up-list";
import {
  type Detail,
  Details,
  Section,
  SignList,
  Timeline,
} from "#/components/referrals/detail-parts";
import { Alert } from "#/components/ui/alert";
import {
  FACILITY_SERVICE_LABELS,
  PARENT_CONSENT_LABELS,
  REFERRAL_CLOSURE_OUTCOME_LABELS,
  REFERRAL_SERVICE_LABELS,
  REFERRAL_URGENCY_LABELS,
  SHA_STATUS_LABELS,
} from "#/db/enums";
import { formatCalendarDate, formatDateIn, formatDateTimeIn } from "#/lib/date-utils";
import { URGENCY_GUIDE } from "#/lib/teacher-referrals/form";
import { emergencyUnanswered, isOverdue } from "#/lib/teacher-referrals/queue";
import { describeEvent, payloadText } from "#/lib/teacher-referrals/timeline";
import type { ReferralDetail } from "#/lib/teacher-referrals/clinical-queries";

/**
 * A referral as the clinical team works it. A clinical lead sees the same page without `actions`
 * or `noteForm`.
 */
export function ClinicalReferralDetail({
  detail,
  timeZone,
  basePath,
  actions,
  noteForm,
}: {
  detail: ReferralDetail;
  timeZone: string | null;
  basePath: string;
  actions?: React.ReactNode;
  noteForm?: React.ReactNode;
}) {
  const { referral: r, student, facilities } = detail;
  const at = (date: Date | null) => (date && timeZone ? formatDateTimeIn(date, timeZone) : null);
  const day = (date: Date | null) => (date && timeZone ? formatDateIn(date, timeZone) : null);
  const overdue = isOverdue(r, new Date());
  const notes = detail.timeline.filter((e) => e.type === "NOTE_ADDED");
  const timeline = detail.timeline.filter((e) => e.type !== "NOTE_ADDED");
  // The teacher's latest emergency report, open until the team acts after it.
  const report = detail.timeline.find((e) => payloadText(e.payload, "escalatedFrom") !== null);
  const openReport =
    report &&
    r.status !== "CLOSED" &&
    emergencyUnanswered({
      lastEmergencyReportAt: report.occurredAt,
      lastClinicalTeamStepAt:
        detail.timeline.find((e) => e.actorRole === "CLINICAL_TEAM" && e.audience === "ALL")
          ?.occurredAt ?? null,
    })
      ? report
      : null;
  const hubFacilities = facilities.filter((f) => f.hubId === detail.hub.id);
  const formatIso = (iso: string) => at(new Date(iso)) ?? "";
  const coordination: Detail[] = [
    {
      term: "Facility",
      value: detail.facility && (
        <>
          <span className="font-semibold">{detail.facility.name}</span>
          {r.facilityHow && (
            <span className="block text-shamiri-text-dark-grey">
              {r.facilityHow}
              {r.facilityContactPerson && `, spoke to ${r.facilityContactPerson}`}
            </span>
          )}
        </>
      ),
    },
    {
      term: "Appointment",
      value: r.appointmentAt && (
        <>
          {at(r.appointmentAt)}
          {r.appointmentWith && ` with ${r.appointmentWith}`}
          {r.appointmentBring && (
            <span className="block text-shamiri-text-dark-grey">Bring: {r.appointmentBring}</span>
          )}
        </>
      ),
    },
  ];
  if (r.referredOnwardTo) {
    coordination.push({ term: "Referred onward to", value: r.referredOnwardTo });
  }
  if (r.feedbackNextStep) {
    coordination.push({
      term: "Feedback to the school",
      value: (
        <>
          {r.feedbackNextStep}
          {r.feedbackSchoolSupport && (
            <span className="block text-shamiri-text-dark-grey">
              School support: {r.feedbackSchoolSupport}
            </span>
          )}
        </>
      ),
    });
  }
  if (r.closureOutcome) {
    coordination.push({
      term: "Closed",
      value: [REFERRAL_CLOSURE_OUTCOME_LABELS[r.closureOutcome], day(r.closedAt)]
        .filter(Boolean)
        .join(", "),
    });
  }

  return (
    <div className="container flex w-full flex-col gap-6 pb-10">
      <Link href={basePath} className="text-sm text-shamiri-new-blue hover:underline">
        Referrals
      </Link>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-4xl font-semibold tabular-nums text-shamiri-black">{r.reference}</h1>
          <UrgencyBadge urgency={r.urgency} />
          <StatusBadge status={r.status} />
        </div>
        <p className="text-shamiri-text-dark-grey">
          {REFERRAL_SERVICE_LABELS[r.service]} · {detail.school.name} · {detail.hub.name}
          {r.submittedAt && timeZone && ` · sent ${at(r.submittedAt)}`}
        </p>
      </header>

      <div className="flex flex-col gap-3">
        {openReport && (
          <Alert variant="destructive" className="font-normal">
            <span className="font-semibold">The school reported an emergency</span>
            {timeZone && ` on ${at(openReport.occurredAt)}`}
            {payloadText(openReport.payload, "concern")
              ? `: ${payloadText(openReport.payload, "concern")}`
              : "."}{" "}
            Phone the school now.
          </Alert>
        )}
        {r.dueAt && !r.firstSeenAt && r.status !== "CLOSED" && (
          <Alert variant={overdue ? "destructive" : "primary"} className="font-normal">
            <span className="font-semibold">{REFERRAL_URGENCY_LABELS[r.urgency]}:</span>{" "}
            {URGENCY_GUIDE[r.urgency].due.toLowerCase()}.
            {timeZone && ` First visit due ${at(r.dueAt)}.`}
            {overdue && " Past the deadline."}
            {r.status === "INFO_NEEDED" && " The clock is paused while the school replies."}
          </Alert>
        )}
        {r.parentMayHarm ? (
          <Alert variant="destructive" className="font-normal">
            <span className="font-semibold">Child protection:</span> the parent or guardian may be
            the cause of harm. Do not contact them. Work with the principal and the Sub-County
            Children&apos;s Officer.
          </Alert>
        ) : (
          r.abuseConcern && (
            <Alert variant="destructive" className="font-normal">
              <span className="font-semibold">Child protection concern</span>
              {r.reportedToPrincipal ? ", reported to the principal by the school." : "."}
              {r.sexualAssault72h &&
                " Sexual assault in the last 72 hours: same-day facility visit for PEP."}
            </Alert>
          )
        )}
        {r.status === "INFO_NEEDED" && r.infoRequest && (
          <Alert variant="default" className="font-normal">
            <span className="font-semibold">Waiting for the school:</span> {r.infoRequest}
          </Alert>
        )}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <Section title="Referral">
            <Details
              items={[
                {
                  term: "Student",
                  value: (
                    <>
                      <span className="font-semibold">{student.name ?? "Unnamed student"}</span>
                      {[
                        student.admissionNumber && `Adm ${student.admissionNumber}`,
                        student.form &&
                          `Form ${student.form}${student.stream ? ` ${student.stream}` : ""}`,
                        student.gender,
                        r.boarding === null ? null : r.boarding ? "Boarder" : "Day scholar",
                      ]
                        .filter(Boolean)
                        .map((part) => ` · ${part}`)
                        .join("")}
                    </>
                  ),
                },
                {
                  term: "School contact",
                  value: detail.teacher && (
                    <>
                      {detail.teacher.name}
                      {detail.teacher.title && `, ${detail.teacher.title}`}
                      {detail.teacher.phone && (
                        <> · {RenderParsedPhoneNumber(detail.teacher.phone)}</>
                      )}
                      <span className="block text-shamiri-text-dark-grey">
                        {detail.teacher.email}
                      </span>
                    </>
                  ),
                },
                {
                  term: "Parent or guardian",
                  value: r.parentMayHarm ? (
                    <span className="text-shamiri-text-dark-grey">Withheld: do not contact</span>
                  ) : (
                    r.guardianContact
                  ),
                },
                {
                  term: "Consent",
                  value: r.parentConsent && (
                    <>
                      {PARENT_CONSENT_LABELS[r.parentConsent]}
                      {r.consentWitness && ` (witness: ${r.consentWitness})`}
                      {r.studentAssent && "; the student agrees"}
                    </>
                  ),
                },
                { term: "SHA", value: r.shaStatus && SHA_STATUS_LABELS[r.shaStatus] },
                { term: "Escort", value: r.escort },
                {
                  term: "School follow-up",
                  value: r.followUpDate && formatCalendarDate(r.followUpDate),
                },
              ]}
            />
          </Section>

          {detail.brief && (
            <Section title="Handoff brief">
              <Details
                items={[
                  { term: "What to tell the parent", value: detail.brief.parentScript },
                  { term: "What to tell the student", value: detail.brief.studentScript },
                  { term: "Warning signs", value: detail.brief.warningSigns },
                  { term: "Do not disclose", value: detail.brief.doNotDisclose },
                  { term: "Practical notes", value: detail.brief.practicalNotes },
                ]}
              />
            </Section>
          )}
          {(r.origin === "TEACHER" || r.signs.length > 0 || r.concernNote) && (
            <Section title="What the teacher noticed">
              <SignList signs={r.signs} />
              {r.concernNote && (
                <p className="rounded-lg bg-grey-bg p-3 text-sm whitespace-pre-line">
                  {r.concernNote}
                </p>
              )}
              {r.askedAboutSuicide && (
                <p className="text-sm">The teacher asked the student directly about suicide.</p>
              )}
            </Section>
          )}

          {detail.clinicalNote && (
            <Section title="Clinical note from the clinical lead">
              <p className="rounded-lg bg-grey-bg p-3 text-sm whitespace-pre-line">
                {detail.clinicalNote}
              </p>
            </Section>
          )}

          {(detail.facility || r.closureOutcome) && (
            <Section title="Coordination">
              <Details items={coordination} />
            </Section>
          )}

          {detail.followUps.length > 0 && (
            <Section title="Follow-ups from the school">
              <FollowUpList followUps={detail.followUps} />
            </Section>
          )}

          <Section title="Timeline">
            <Timeline events={timeline} formatDateTime={at} />
          </Section>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-6">
          {actions}

          {(noteForm || notes.length > 0) && (
            <section className="flex flex-col gap-3 rounded-xl border border-grey-border bg-white p-4">
              <h2 className="text-base font-semibold text-shamiri-black">Coordination notes</h2>
              {noteForm}
              {notes.length > 0 && (
                <ol className="flex flex-col divide-y divide-grey-border">
                  {notes.map((note) => (
                    <li key={note.id} className="flex flex-col gap-0.5 py-2 text-sm">
                      <span className="whitespace-pre-line">{describeEvent(note, formatIso)}</span>
                      <span className="text-xs text-shamiri-text-grey">
                        {note.actorName ?? "Unknown"}
                        {timeZone && ` · ${at(note.occurredAt)}`}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}

          <section className="flex flex-col gap-3 rounded-xl border border-grey-border bg-white p-4">
            <h2 className="text-base font-semibold text-shamiri-black">
              Facilities in {detail.hub.name}
            </h2>
            {hubFacilities.length > 0 ? (
              <ul className="flex flex-col divide-y divide-grey-border">
                {hubFacilities.map((f) => (
                  <li key={f.id} className="flex flex-col gap-0.5 py-2 text-sm">
                    <span className="font-semibold text-shamiri-black">{f.name}</span>
                    {f.services.length > 0 && (
                      <span className="text-shamiri-text-dark-grey">
                        {f.services.map((s) => FACILITY_SERVICE_LABELS[s]).join(", ")}
                      </span>
                    )}
                    <span>
                      {f.contactName}:{" "}
                      <a
                        href={`tel:${f.contactPhone.replace(/\s/g, "")}`}
                        className="tabular-nums underline underline-offset-2"
                      >
                        {RenderParsedPhoneNumber(f.contactPhone)}
                      </a>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-shamiri-text-dark-grey">
                None on file.
                {actions && (
                  <>
                    {" "}
                    <Link href="/ct/facilities" className="text-shamiri-new-blue underline">
                      Add one in Facilities
                    </Link>
                  </>
                )}
              </p>
            )}
          </section>
        </aside>
      </div>
      <ViewerTimeZoneCookie serverTimeZone={timeZone} />
    </div>
  );
}
