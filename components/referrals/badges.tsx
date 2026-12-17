import { Badge, type BadgeProps } from "#/components/ui/badge";
import {
  REFERRAL_URGENCY_LABELS,
  type ReferralUrgency,
  TEACHER_REFERRAL_STATUS_LABELS,
  type TeacherReferralStatus,
} from "#/db/enums";

const URGENCY_VARIANT: Record<ReferralUrgency, BadgeProps["variant"]> = {
  EMERGENCY: "destructive",
  URGENT: "warning",
  PRIORITY: "default",
  ROUTINE: "outline-solid",
};

export function UrgencyBadge({ urgency }: { urgency: ReferralUrgency }) {
  return (
    <Badge variant={URGENCY_VARIANT[urgency]} className="text-xs">
      {REFERRAL_URGENCY_LABELS[urgency]}
    </Badge>
  );
}

const STATUS_VARIANT: Partial<Record<TeacherReferralStatus, BadgeProps["variant"]>> = {
  SUBMITTED: "default",
  CONSENT_PENDING: "warning",
  BRIEF_SENT: "warning",
  INFO_NEEDED: "warning",
  DID_NOT_ATTEND: "destructive",
  CARE_COMPLETED: "shamiri-green",
};

/** The status, in the clinical team's words unless `labels` gives the viewer's own. */
export function StatusBadge({
  status,
  labels = TEACHER_REFERRAL_STATUS_LABELS,
}: {
  status: TeacherReferralStatus;
  labels?: Record<TeacherReferralStatus, string>;
}) {
  return (
    <Badge variant={STATUS_VARIANT[status] ?? "outline-solid"} className="text-xs font-medium">
      {labels[status]}
    </Badge>
  );
}
