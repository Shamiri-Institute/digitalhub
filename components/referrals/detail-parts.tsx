import { Badge } from "#/components/ui/badge";
import { REFERRAL_SIGN_GROUPS } from "#/lib/teacher-referrals/form";
import { describeEvent, type TimelineEvent } from "#/lib/teacher-referrals/timeline";

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="border-b border-grey-border pb-2 text-base font-semibold text-shamiri-black">
        {title}
      </h2>
      {children}
    </section>
  );
}

export type Detail = { term: string; value: React.ReactNode };

export function Details({ items }: { items: Detail[] }) {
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

const SIGN_LABELS = new Map(
  REFERRAL_SIGN_GROUPS.flatMap((group) =>
    Object.entries(group.signs).map(([code, label]) => [code, { label, danger: group.danger }]),
  ),
);

/** The signs the teacher ticked, danger signs in red. */
export function SignList({ signs }: { signs: string[] }) {
  if (signs.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {signs.map((code) => {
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
  );
}

/** Events, newest first, each with who made it and when. */
export function Timeline({
  events,
  formatDateTime,
}: {
  events: TimelineEvent[];
  formatDateTime: (date: Date) => string | null;
}) {
  const formatIso = (iso: string) => formatDateTime(new Date(iso)) ?? "";
  return (
    <ol className="flex flex-col">
      {events.map((e) => {
        const when = formatDateTime(e.occurredAt);
        return (
          <li
            key={e.id}
            className="flex flex-col gap-0.5 border-l border-grey-border py-2 pl-4 text-sm"
          >
            <span className="text-shamiri-black">{describeEvent(e, formatIso)}</span>
            <span className="text-xs text-shamiri-text-grey">
              {e.actorName ?? "Unknown"}
              {when && ` · ${when}`}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
