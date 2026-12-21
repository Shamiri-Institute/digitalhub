import { Badge } from "#/components/ui/badge";
import type { TeacherReferralStatus } from "#/db/enums";
import { referralTag } from "#/lib/teacher-referrals/brief";

/** The case's referral, for clinical leads and the clinical team. */
export function ReferralTag({ status }: { status: TeacherReferralStatus | null }) {
  if (!status) return null;
  return (
    <Badge
      variant={status === "CLOSED" ? "outline-solid" : "default"}
      className="text-xs font-medium whitespace-nowrap"
    >
      {referralTag(status)}
    </Badge>
  );
}
