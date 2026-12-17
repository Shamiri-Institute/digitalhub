import { Badge } from "#/components/ui/badge";
import { REFERRAL_FOLLOW_UP_TYPE_LABELS, SCHOOL_ATTENDANCE_LABELS } from "#/db/enums";
import { formatCalendarDate } from "#/lib/date-utils";
import type { ReferralFollowUp } from "#/lib/teacher-referrals/follow-ups";

const yesNo = (value: boolean | null, no: string) => (value === null ? null : value ? "Yes" : no);

export function FollowUpList({ followUps }: { followUps: ReferralFollowUp[] }) {
  return (
    <ul className="flex flex-col divide-y divide-grey-border">
      {followUps.map((f) => {
        const facts = [
          f.stillInCare !== null && `In care: ${yesNo(f.stillInCare, "No")}`,
          f.seenAtFacility !== null && `Seen at a facility: ${yesNo(f.seenAtFacility, "Not yet")}`,
          f.schoolAttendance && `Attending school: ${SCHOOL_ATTENDANCE_LABELS[f.schoolAttendance]}`,
          f.studentRating !== null && `Student's rating: ${f.studentRating} of 5`,
        ].filter(Boolean);
        return (
          <li key={f.id} className="flex flex-col gap-1 py-3 text-sm first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-shamiri-black">
                {REFERRAL_FOLLOW_UP_TYPE_LABELS[f.type]} · {formatCalendarDate(f.followUpDate)}
              </span>
              {f.concernRaised && <Badge variant="destructive">Concern raised</Badge>}
            </div>
            {facts.length > 0 && <p className="text-shamiri-text-dark-grey">{facts.join(" · ")}</p>}
            {f.note && <p className="whitespace-pre-line">{f.note}</p>}
            {f.loggedBy && <p className="text-xs text-shamiri-text-grey">{f.loggedBy}</p>}
          </li>
        );
      })}
    </ul>
  );
}
