import { redirect } from "next/navigation";

import { currentTeacher } from "#/app/auth";
import { ActionButton } from "#/components/common/action-button";
import { acceptConfidentiality } from "#/lib/actions/teacher/confidentiality";

/**
 * The signed-in teacher, or null until they accept the confidentiality statement. Each page checks
 * it itself: Next renders a page even when its layout leaves the page out.
 */
export async function acceptedTeacher() {
  const teacher = await currentTeacher();
  if (!teacher) redirect("/login");
  return teacher.profile.confidentialityAcceptedAt ? teacher : null;
}

export function ConfidentialityStatement() {
  return (
    <section className="flex max-w-xl flex-col gap-6">
      <h1 className="text-4xl font-semibold text-shamiri-black">Confidentiality statement</h1>
      <p>
        I will keep student information confidential and use this platform only for my school&apos;s
        referral role.
      </p>
      <ActionButton action={acceptConfidentiality} className="self-start">
        Accept
      </ActionButton>
    </section>
  );
}
