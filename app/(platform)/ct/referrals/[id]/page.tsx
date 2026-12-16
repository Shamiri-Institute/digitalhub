import Link from "next/link";

import RenderParsedPhoneNumber from "#/components/common/render-parsed-phone-number";
import { ViewerTimeZoneCookie } from "#/components/common/viewer-time-zone";
import { Alert } from "#/components/ui/alert";
import { Badge } from "#/components/ui/badge";
import {
  FACILITY_SERVICE_LABELS,
  PARENT_CONSENT_LABELS,
  REFERRAL_CLOSURE_OUTCOME_LABELS,
  REFERRAL_SERVICE_LABELS,
  REFERRAL_URGENCY_LABELS,
  SHA_STATUS_LABELS,
} from "#/db/enums";
import { formatDateIn, formatDateTimeIn } from "#/lib/date-utils";
import { REFERRAL_SIGN_GROUPS, URGENCY_GUIDE } from "#/lib/teacher-referrals/form";
import { isOverdue } from "#/lib/teacher-referrals/queue";
import { describeEvent } from "#/lib/teacher-referrals/timeline";
import { viewerTimeZone } from "#/lib/viewer-time-zone";
import { StatusBadge, UrgencyBadge } from "../components/badges";
import { fetchReferral } from "../queries";
import { CoordinationNoteForm } from "./components/coordination-note-form";
import { ReferralActions } from "./components/referral-actions";

const SIGN_LABELS = new Map(
  REFERRAL_SIGN_GROUPS.flatMap((group) =>
    Object.entries(group.signs).map(([code, label]) => [code, { label, danger: group.danger }]),
  ),
);

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="border-b border-grey-border pb-2 text-base font-semibold text-shamiri-black">
        {title}
      </h2>
      {children}
    </section>
  );
}

type Detail = { term: string; value: React.ReactNode };

function Details({ items }: { items: Detail[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
      {items.map(({ term, value }) => (
        <div key={term} className="contents">
          <dt className="text-shamiri-text-dark-grey">{term}</dt>
          <dd className="text-shamiri-black">{value ?? "Not recorded"}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function ReferralPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const [detail, timeZone] = await Promise.all([fetchReferral(id), viewerTimeZone()]);
  const { referral: r, student, facilities } = detail;
  const at = (date: Date | null) => (date && timeZone ? formatDateTimeIn(date, timeZone) : null);
  const day = (date: Date | null) => (date && timeZone ? formatDateIn(date, timeZone) : null);
  const overdue = isOverdue(
    { ...r, lastTeacherUpdateAt: null, lastClinicalTeamAt: null },
    new Date(),
  );
  const notes = detail.timeline.filter((e) => e.type === "NOTE_ADDED");
  const timeline = detail.timeline.filter((e) => e.type !== "NOTE_ADDED");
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
      <Link href="/ct/referrals" className="text-sm text-shamiri-new-blue hover:underline">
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
                { term: "School follow-up", value: day(r.followUpDate) },
              ]}
            />
          </Section>

          <Section title="What the teacher noticed">
            {r.signs.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {r.signs.map((code) => {
                  const sign = SIGN_LABELS.get(code);
                  return (
                    <li key={code}>
                      <Badge
                        variant={sign?.danger ? "destructive" : "outline-solid"}
                        className="text-xs font-medium"
                      >
                        {sign?.label ?? code}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
            {r.concernNote && (
              <p className="rounded-lg bg-grey-bg p-3 text-sm whitespace-pre-line">
                {r.concernNote}
              </p>
            )}
            {r.askedAboutSuicide && (
              <p className="text-sm">The teacher asked the student directly about suicide.</p>
            )}
          </Section>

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

          <Section title="Timeline">
            <ol className="flex flex-col">
              {timeline.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-col gap-0.5 border-l border-grey-border py-2 pl-4 text-sm"
                >
                  <span className="text-shamiri-black">{describeEvent(e, formatIso)}</span>
                  <span className="text-xs text-shamiri-text-grey">
                    {e.actorName ?? "Unknown"}
                    {timeZone && ` · ${at(e.occurredAt)}`}
                  </span>
                </li>
              ))}
            </ol>
          </Section>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-6">
          <ReferralActions
            referral={{
              id: r.id,
              reference: r.reference,
              status: r.status,
              urgency: r.urgency,
              facilityId: r.facilityId,
              appointmentWith: r.appointmentWith,
              appointmentBring: r.appointmentBring,
            }}
            hubId={detail.hub.id}
            facilities={facilities}
            closureOutcome={r.closureOutcome}
          />

          <section className="flex flex-col gap-3 rounded-xl border border-grey-border bg-white p-4">
            <h2 className="text-base font-semibold text-shamiri-black">Coordination notes</h2>
            {r.status !== "CLOSED" && <CoordinationNoteForm referralId={r.id} />}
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
                None on file.{" "}
                <Link href="/ct/facilities" className="text-shamiri-new-blue underline">
                  Add one in Facilities
                </Link>
              </p>
            )}
          </section>
        </aside>
      </div>
      <ViewerTimeZoneCookie serverTimeZone={timeZone} />
    </div>
  );
}
