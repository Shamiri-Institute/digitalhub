import { ShieldCheck } from "lucide-react";
import { requireTeacher } from "#/app/auth";
import { ActionButton } from "#/components/common/action-button";
import { acceptConfidentiality } from "#/lib/actions/teacher/confidentiality";

/**
 * The signed-in teacher, or null until they accept the confidentiality statement. Each page checks
 * it itself: Next renders a page even when its layout leaves the page out.
 */
export async function acceptedTeacher() {
  const teacher = await requireTeacher();
  return teacher.profile.confidentialityAcceptedAt ? teacher : null;
}

export function ConfidentialityStatement() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <section className="w-full max-w-lg space-y-5 rounded-xl border bg-background-secondary/60 p-6 sm:p-8">
        <div className="grid size-11 place-items-center rounded-xl bg-shamiri-new-light-blue text-shamiri-new-blue ring-1 ring-shamiri-new-lighter-blue">
          <ShieldCheck aria-hidden className="size-5" />
        </div>
        <div className="space-y-2">
          <h1 className="font-heading text-2xl font-semibold tracking-heading text-shamiri-black">
            Confidentiality statement
          </h1>
          <p className="text-sm leading-6 text-shamiri-text-dark-grey">
            I will keep student information confidential and use this platform only for my
            school&apos;s referral role.
          </p>
        </div>
        <ActionButton action={acceptConfidentiality} variant="brand">
          Accept
        </ActionButton>
      </section>
    </div>
  );
}
