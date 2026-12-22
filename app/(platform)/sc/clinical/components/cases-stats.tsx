import { Fragment } from "react";
import { CASE_STATUS_COLORS } from "#/components/charts/constants";
import { getClinicalCasesStats } from "../action";

export default async function ClinicalCasesStats() {
  const { totalCases, completedCases, followUpCases, activeCases } = await getClinicalCasesStats();
  const segments = [
    { label: "Active", count: activeCases, color: CASE_STATUS_COLORS.Active },
    { label: "Follow-up", count: followUpCases, color: CASE_STATUS_COLORS.FollowUp },
    { label: "Terminated", count: completedCases, color: CASE_STATUS_COLORS.Terminated },
  ];

  return (
    <div className="flex w-full flex-1 flex-col gap-3 sm:gap-2">
      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-2">
        <div className="flex items-center rounded-lg border bg-background-secondary px-3 py-2 sm:mr-auto sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
          <span className="text-sm font-medium tabular-nums text-shamiri-black">
            Total Cases: {totalCases}
          </span>
        </div>
        {segments.map(({ label, count, color }, index) => (
          <Fragment key={label}>
            {index > 0 && (
              <div aria-hidden="true" className="hidden h-4 w-px bg-shamiri-light-grey sm:block" />
            )}
            <div className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
              <svg aria-hidden="true" className="size-2 shrink-0" viewBox="0 0 8 8">
                <circle cx="4" cy="4" r="4" fill={color} />
              </svg>
              <span className="text-sm font-medium tabular-nums text-shamiri-text-dark-grey">
                {count} {label}
              </span>
            </div>
          </Fragment>
        ))}
      </div>
      {/* Segment widths are case counts in the viewBox, so the bar needs no inline style. */}
      <svg
        aria-hidden="true"
        className="h-2 w-full overflow-hidden rounded-full bg-shamiri-light-grey"
        viewBox={`0 0 ${Math.max(totalCases, 1)} 1`}
        preserveAspectRatio="none"
      >
        {segments.map(({ label, count, color }, index) => (
          <rect
            key={label}
            x={segments.slice(0, index).reduce((offset, segment) => offset + segment.count, 0)}
            width={count}
            height="1"
            fill={color}
          />
        ))}
      </svg>
    </div>
  );
}
