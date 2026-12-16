import Link from "next/link";

import { StatusBadge, UrgencyBadge } from "#/components/referrals/badges";
import { REFERRAL_SERVICE_LABELS } from "#/db/enums";
import { formatDateIn, formatDateTimeIn } from "#/lib/date-utils";
import { notYetSeen } from "#/lib/teacher-referrals/queue";
import {
  byUrgencyThenNewest,
  followUpDue,
  TEACHER_NEXT_STEP,
  TEACHER_STATUS_LABELS,
} from "#/lib/teacher-referrals/teacher-view";
import { isOverdue } from "#/lib/teacher-referrals/queue";
import type { SchoolReferral } from "../referrals/queries";

export type ReferralListRow = SchoolReferral & {
  overdue: boolean;
  followUpDue: boolean;
  nextStep: string | null;
};

/** The rows for a list, most urgent first, each with what the teacher should do next. */
export function listRows(referrals: SchoolReferral[], now: Date): ReferralListRow[] {
  return referrals.toSorted(byUrgencyThenNewest).map((r) => ({
    ...r,
    overdue: isOverdue(r, now),
    followUpDue: followUpDue(r, now),
    nextStep: TEACHER_NEXT_STEP[r.status] ?? null,
  }));
}

function Deadline({ row, timeZone }: { row: ReferralListRow; timeZone: string | null }) {
  if (!notYetSeen(row) || !row.dueAt) return null;
  if (row.status === "INFO_NEEDED") return <span>· Deadline paused</span>;
  if (row.overdue)
    return <span className="font-medium text-shamiri-light-red">· Past the deadline</span>;
  return timeZone ? <span>· Seen by {formatDateTimeIn(row.dueAt, timeZone)}</span> : null;
}

/** The school's referrals as rows: each one opens the referral. */
export function ReferralList({
  rows,
  timeZone,
  empty,
}: {
  rows: ReferralListRow[];
  timeZone: string | null;
  empty: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-grey-border p-6 text-center text-sm text-shamiri-text-dark-grey">
        {empty}
      </p>
    );
  }
  return (
    <ul className="flex flex-col divide-y divide-grey-border overflow-hidden rounded-xl border border-grey-border bg-white">
      {rows.map((row) => {
        const action =
          row.followUpDue && row.followUpDate && timeZone
            ? `Follow-up due ${formatDateIn(row.followUpDate, timeZone)}`
            : row.nextStep;
        return (
          <li key={row.id}>
            <Link
              href={`/teacher/referrals/${row.id}`}
              className="flex flex-col gap-2 p-4 transition-colors hover:bg-grey-bg sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-shamiri-black">
                    {row.studentName ?? "Unnamed student"}
                  </span>
                  <UrgencyBadge urgency={row.urgency} />
                </p>
                <p className="flex flex-wrap gap-x-2 text-sm text-shamiri-text-dark-grey">
                  <span className="tabular-nums">{row.reference}</span>
                  {row.form && (
                    <span>
                      · Form {row.form}
                      {row.stream ? ` ${row.stream}` : ""}
                    </span>
                  )}
                  <span>
                    · {row.origin === "TEACHER" ? "Started by you" : "Brief from Shamiri"}
                  </span>
                  <span>· {row.facilityName ?? REFERRAL_SERVICE_LABELS[row.service]}</span>
                  <Deadline row={row} timeZone={timeZone} />
                </p>
                {action && <p className="text-sm font-medium text-shamiri-new-blue">{action}</p>}
              </div>
              <div className="shrink-0">
                <StatusBadge status={row.status} labels={TEACHER_STATUS_LABELS} />
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
