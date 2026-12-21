import Link from "next/link";
import { notFound } from "next/navigation";

import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import { ViewerTimeZoneCookie } from "#/components/common/viewer-time-zone";
import { StatusBadge, UrgencyBadge } from "#/components/referrals/badges";
import {
  type Detail,
  Details,
  Section,
  SignList,
  Timeline,
} from "#/components/referrals/detail-parts";
import { FollowUpList } from "#/components/referrals/follow-up-list";
import { PhoneLink } from "#/components/referrals/phone-link";
import { Alert } from "#/components/ui/alert";
import {
  PARENT_CONSENT_LABELS,
  REFERRAL_CLOSURE_OUTCOME_LABELS,
  REFERRAL_SERVICE_LABELS,
  REFERRAL_URGENCY_LABELS,
  SHA_STATUS_LABELS,
  type TeacherReferralStatus,
} from "#/db/enums";
import { formatCalendarDate, formatDateTimeIn } from "#/lib/date-utils";
import { closedInCare, escalation } from "#/lib/teacher-referrals/follow-through";
import { URGENCY_GUIDE } from "#/lib/teacher-referrals/form";
import { hubFacilities } from "#/lib/teacher-referrals/hub-facilities";
import { emergencyUnanswered, isOverdue, notYetSeen } from "#/lib/teacher-referrals/queue";
import {
  followUpDue,
  progressStep,
  TEACHER_STATUS_LABELS,
} from "#/lib/teacher-referrals/teacher-view";
import { viewerTimeZone } from "#/lib/viewer-time-zone";
import { EmergencyNumbersCard } from "../../components/hub-facilities-card";
import { fetchTeacherReferral, type TeacherReferral } from "../queries";
import { RecordBriefOpened } from "./components/record-brief-opened";
import { TeacherReferralActions } from "./components/referral-actions";
import { ProgressStepper } from "./progress-stepper";

// What the teacher should know or do now.
const STATUS_NOTE: Partial<Record<TeacherReferralStatus, string>> = {
  BRIEF_SENT:
    "Shamiri's clinical lead sent this brief. Read it, then confirm it with the principal's approval and the parent's consent.",
  CONSENT_PENDING:
    "Waiting for the parent or guardian's consent. The clinical team can see the referral, and starts work once consent is in. Explain again and invite the parent to school. If the student is at risk of harm, report it through the child protection steps.",
  SELF_NAVIGATING:
    "The student is going to a facility on their own. Keep following up, and close the referral once you know they were seen.",
  SUBMITTED: "With the clinical team, waiting to be picked up.",
  ACCEPTED: "The clinical team is arranging a facility.",
  FACILITY_ASSIGNED: "The clinical team is booking the appointment.",
  APPOINTMENT_SET: "Make sure the student gets to the appointment, with what to bring.",
  DID_NOT_ATTEND:
    "The student did not attend. Talk to the student and family today and solve what got in the way (fare, an escort, exams), then ask the clinical team to rebook.",
  SEEN: "The student has been seen. Check in with them on the follow-up date.",
  IN_CARE: "The student is in care. Check in with them on the follow-up date.",
  REFERRED_ONWARD: "The student was referred onward. Check in with them on the follow-up date.",
  CARE_COMPLETED:
    "Care is complete. Follow up with the student at school, then close the referral.",
};

function Deadline({
  r,
  formatAt,
}: {
  r: TeacherReferral["referral"];
  formatAt: (d: Date) => string | null;
}) {
  if (r.status === "SELF_NAVIGATING") return <>No deadline: the student is going on their own</>;
  if (!r.submittedAt || !r.dueAt) {
    return r.status === "CLOSED" ? (
      <>No deadline: it was not sent to the clinical team</>
    ) : (
      <>Starts when the referral is sent</>
    );
  }
  const due = formatAt(r.dueAt);
  if (!notYetSeen(r)) {
    if (!r.firstSeenAt) {
      // A referral reopened after care, then closed without a new visit, still ended in care.
      return closedInCare(r) ? (
        <>Closed: {REFERRAL_CLOSURE_OUTCOME_LABELS[r.closureOutcome]}</>
      ) : (
        <>Closed before a visit</>
      );
    }
    return <>{r.firstSeenAt <= r.dueAt ? "Seen on time" : "Seen after the deadline"}</>;
  }
  if (r.status === "INFO_NEEDED") return <>Paused while the clinical team waits for your reply</>;
  if (isOverdue(r, new Date())) {
    return (
      <span className="font-medium text-shamiri-light-red">
        Past the deadline{due && ` (due ${due})`}
      </span>
    );
  }
  return <>{due && `Seen by ${due}`}</>;
}

function Recorded({ detail }: { detail: TeacherReferral }) {
  const { referral: r, brief } = detail;
  const guardian = r.parentMayHarm
    ? "Do not contact: the parent may be the cause of harm"
    : r.guardianContact;
  if (r.origin === "CLINICAL_LEAD") {
    return (
      <Section title="Handoff brief">
        <Details
          items={[
            { term: "Service needed", value: REFERRAL_SERVICE_LABELS[r.service] },
            { term: "What to tell the parent", value: brief?.parentScript },
            { term: "What to tell the student", value: brief?.studentScript },
            { term: "Warning signs", value: brief?.warningSigns },
            { term: "Do not disclose", value: brief?.doNotDisclose },
            { term: "Practical notes", value: brief?.practicalNotes },
            { term: "Parent or guardian", value: guardian },
          ]}
        />
      </Section>
    );
  }
  const protection = r.abuseConcern
    ? [
        "Yes",
        r.parentMayHarm && "the parent may be the cause of harm",
        r.sexualAssault72h && "sexual assault within 72 hours",
      ]
        .filter(Boolean)
        .join("; ")
    : "No";
  return (
    <Section title="What you recorded">
      <SignList signs={r.signs} />
      {r.concernNote && (
        <p className="rounded-lg bg-grey-bg p-3 text-sm whitespace-pre-line">{r.concernNote}</p>
      )}
      <Details
        items={[
          { term: "Asked about suicide", value: r.askedAboutSuicide ? "Yes" : "No" },
          { term: "Child protection", value: protection },
          { term: "Service needed", value: REFERRAL_SERVICE_LABELS[r.service] },
          { term: "Parent or guardian", value: guardian },
        ]}
      />
    </Section>
  );
}

export default async function TeacherReferralPage(props: { params: Promise<{ id: string }> }) {
  const teacher = await acceptedTeacher();
  if (!teacher) return <ConfidentialityStatement />;
  const { id } = await props.params;
  const { school } = teacher.profile;
  const [detail, timeZone] = await Promise.all([
    fetchTeacherReferral(school.id, id),
    viewerTimeZone(),
  ]);
  if (!detail) notFound();
  const { referral: r, student, facility } = detail;
  // The emergency steps stay up until a clinician has seen the student. An emergency reported after
  // that stays up until the clinical team acts on it.
  const emergency =
    r.urgency === "EMERGENCY" &&
    r.status !== "CLOSED" &&
    (r.firstSeenAt === null || emergencyUnanswered(r));
  const facilities = emergency && school.hubId ? await hubFacilities(school.hubId) : [];
  const at = (date: Date) => (timeZone ? formatDateTimeIn(date, timeZone) : null);
  // A referral closed before a visit stopped part way: its closing note says why.
  const step =
    r.status === "CLOSED" && !r.firstSeenAt && !closedInCare(r) ? -1 : progressStep(r.status);

  const progress: Detail[] = [
    {
      term: "Urgency",
      value: (
        <>
          {REFERRAL_URGENCY_LABELS[r.urgency]}: {URGENCY_GUIDE[r.urgency].due.toLowerCase()}
          <span className="block text-shamiri-text-dark-grey">
            <Deadline r={r} formatAt={at} />
          </span>
        </>
      ),
    },
    {
      term: "Facility",
      value: facility ? (
        <>
          <span className="font-semibold">{facility.name}</span>
          {(facility.address || facility.hours) && (
            <span className="block text-shamiri-text-dark-grey">
              {[facility.address, facility.hours].filter(Boolean).join(" · ")}
            </span>
          )}
          {facility.contactName && facility.contactPhone && (
            <span className="block">
              {facility.contactName}: <PhoneLink phone={facility.contactPhone} />
            </span>
          )}
        </>
      ) : r.status === "SELF_NAVIGATING" ? (
        "The student chooses from the slip"
      ) : (
        <span className="text-shamiri-text-dark-grey">The clinical team will assign it</span>
      ),
    },
    {
      term: "Appointment",
      value: r.appointmentAt ? (
        <>
          {at(r.appointmentAt)}
          {r.appointmentWith && ` with ${r.appointmentWith}`}
          {r.appointmentBring && (
            <span className="block text-shamiri-text-dark-grey">Bring: {r.appointmentBring}</span>
          )}
        </>
      ) : (
        <span className="text-shamiri-text-dark-grey">Not booked yet</span>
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
      term: "Follow-up date",
      value: r.followUpDate && formatCalendarDate(r.followUpDate),
    },
  ];
  if (r.referredOnwardTo) progress.push({ term: "Referred onward to", value: r.referredOnwardTo });

  const note =
    r.status === "CLOSED"
      ? `Closed${r.closureOutcome ? `: ${REFERRAL_CLOSURE_OUTCOME_LABELS[r.closureOutcome]}` : ""}.`
      : STATUS_NOTE[r.status];

  return (
    <div className="flex flex-col gap-6">
      <Link href="/teacher/referrals" className="self-start text-sm text-shamiri-new-blue">
        My referrals
      </Link>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold text-shamiri-black">
            {student.name ?? "Unnamed student"}
          </h1>
          <UrgencyBadge urgency={r.urgency} />
          <StatusBadge status={r.status} labels={TEACHER_STATUS_LABELS} />
        </div>
        <p className="text-shamiri-text-dark-grey">
          {[
            r.reference,
            student.admissionNumber && `Adm ${student.admissionNumber}`,
            student.form && `Form ${student.form}${student.stream ? ` ${student.stream}` : ""}`,
            r.origin === "TEACHER" ? "Started by you" : "Brief from Shamiri",
            r.enteredFromPaper && "Entered from paper",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </header>

      {emergency && (
        <Alert variant="destructive" className="font-normal">
          <span className="font-semibold">Emergency.</span> Stay with the student, make the area
          safe and get them to a facility with an adult. Phone an emergency number if you have not
          yet.
        </Alert>
      )}
      {r.status === "INFO_NEEDED" && r.infoRequest && (
        <Alert variant="primary" className="font-normal">
          <span className="font-semibold">The clinical team asks:</span> {r.infoRequest}
        </Alert>
      )}

      <section className="flex flex-col gap-4 rounded-xl border border-grey-border bg-white p-4">
        {step >= 0 && <ProgressStepper step={step} />}
        {note && <p className="text-sm">{note}</p>}
        <TeacherReferralActions
          referral={{
            id: r.id,
            status: r.status,
            urgency: r.urgency,
            shaStatus: r.shaStatus,
            infoRequest: r.infoRequest,
            followUpDate: r.followUpDate && r.followUpDate.toISOString().slice(0, 10),
            sentToClinicalTeam: r.submittedAt !== null,
            confirmBlocker: detail.confirmBlocker,
          }}
          followUpDue={followUpDue(r, new Date())}
          slipHref={r.status === "SELF_NAVIGATING" ? `/teacher/referrals/${r.id}/slip` : null}
          emergencyHref={escalation(r.status) ? `/teacher/referrals/${r.id}/escalate` : null}
        />
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <Section title="Progress">
            <Details items={progress} />
          </Section>
          {r.feedbackNextStep && (
            <Section title="Feedback from the clinical team">
              <Details
                items={[
                  { term: "Next step", value: r.feedbackNextStep },
                  { term: "Support the school can give", value: r.feedbackSchoolSupport },
                ]}
              />
            </Section>
          )}
          {detail.followUps.length > 0 && (
            <Section title="Follow-ups">
              <FollowUpList followUps={detail.followUps} />
            </Section>
          )}
          <Section title="Timeline">
            <Timeline events={detail.timeline} formatDateTime={at} />
          </Section>
        </div>
        <aside className="flex flex-col gap-6">
          {emergency && <EmergencyNumbersCard facilities={facilities} />}
          <Recorded detail={detail} />
        </aside>
      </div>
      {r.status === "BRIEF_SENT" && !detail.timeline.some((e) => e.type === "BRIEF_OPENED") && (
        <RecordBriefOpened referralId={r.id} />
      )}
      <ViewerTimeZoneCookie serverTimeZone={timeZone} />
    </div>
  );
}
