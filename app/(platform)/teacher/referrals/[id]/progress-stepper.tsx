import { Check } from "lucide-react";

import { cn } from "#/lib/utils";
import { PROGRESS_STEPS } from "#/lib/teacher-referrals/teacher-view";

/** Where the referral is on its way: steps before `step` are done, `step` is the current one. */
export function ProgressStepper({ step }: { step: number }) {
  return (
    <ol aria-label="Progress" className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-6">
      {PROGRESS_STEPS.map((label, i) => {
        const done = i <= step;
        const current = i === step;
        return (
          <li
            key={label}
            aria-current={current ? "step" : undefined}
            className="flex flex-col gap-2"
          >
            <span
              className={cn(
                "h-1.5 rounded-full",
                done ? "bg-shamiri-new-blue" : "bg-shamiri-light-grey",
              )}
            />
            <span
              className={cn(
                "flex items-center gap-1 text-xs",
                current
                  ? "font-semibold text-shamiri-black"
                  : done
                    ? "text-shamiri-text-dark-grey"
                    : "text-shamiri-text-grey",
              )}
            >
              {done && !current && <Check className="size-3.5 shrink-0" aria-hidden />}
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
