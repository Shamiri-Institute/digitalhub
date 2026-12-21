import { ClinicalReferralDetail } from "#/components/referrals/clinical-referral-detail";
import { fetchReferral } from "#/lib/teacher-referrals/clinical-queries";
import { waitingAfterReopen } from "#/lib/teacher-referrals/follow-through";
import { viewerTimeZone } from "#/lib/viewer-time-zone";
import { CoordinationNoteForm } from "./components/coordination-note-form";
import { ReferralActions } from "./components/referral-actions";

export default async function ReferralPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const [detail, timeZone] = await Promise.all([
    fetchReferral(id, "CLINICAL_TEAM"),
    viewerTimeZone(),
  ]);
  const { referral: r } = detail;
  return (
    <ClinicalReferralDetail
      detail={detail}
      timeZone={timeZone}
      basePath="/ct/referrals"
      actions={
        <ReferralActions
          referral={{
            id: r.id,
            reference: r.reference,
            status: r.status,
            urgency: r.urgency,
            facilityId: r.facilityId,
            appointmentWith: r.appointmentWith,
            appointmentBring: r.appointmentBring,
            waitingAfterReopen: waitingAfterReopen({
              firstSeenAt: r.firstSeenAt,
              reopenedAfterCare: detail.reopenedAfterCare,
            }),
          }}
          hubId={detail.hub.id}
          facilities={detail.facilities}
          closureOutcome={r.closureOutcome}
        />
      }
      // A referral the team was never sent is read-only to it, apart from closing.
      noteForm={
        r.status !== "CLOSED" && r.submittedAt ? <CoordinationNoteForm referralId={r.id} /> : null
      }
    />
  );
}
