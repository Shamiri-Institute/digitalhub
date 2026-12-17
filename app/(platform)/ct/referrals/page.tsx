import Link from "next/link";

import { ViewerTimeZoneCookie } from "#/components/common/viewer-time-zone";
import { Alert } from "#/components/ui/alert";
import PageHeading from "#/components/ui/page-heading";
import { Separator } from "#/components/ui/separator";
import { formatDateTimeIn } from "#/lib/date-utils";
import {
  byUrgencyThenDeadline,
  inTab,
  isOpenEmergency,
  isOverdue,
  QUEUE_TABS,
  type QueueTab,
  queueCounts,
  queueTab,
  updatedByTeacher,
} from "#/lib/teacher-referrals/queue";
import { cn } from "#/lib/utils";
import { viewerTimeZone } from "#/lib/viewer-time-zone";
import { QueueFilters } from "./components/queue-filters";
import { QueueTable } from "./components/queue-table";
import { fetchReferralQueue } from "./queries";

type SearchParams = { tab?: string; hub?: string; school?: string };

function uniqueBy<T>(items: T[], key: (item: T) => string) {
  return [...new Map(items.map((item) => [key(item), item])).values()];
}

export default async function ReferralsPage(props: { searchParams: Promise<SearchParams> }) {
  const [searchParams, timeZone, all] = await Promise.all([
    props.searchParams,
    viewerTimeZone(),
    fetchReferralQueue(),
  ]);
  const tab = queueTab(searchParams.tab);
  const now = new Date();

  const hubs = uniqueBy(all, (r) => r.hubId)
    .map((r) => ({ id: r.hubId, name: r.hubName }))
    .toSorted((a, b) => a.name.localeCompare(b.name));
  const schools = uniqueBy(
    all.filter((r) => !searchParams.hub || r.hubId === searchParams.hub),
    (r) => r.schoolId,
  )
    .map((r) => ({ id: r.schoolId, name: r.schoolName }))
    .toSorted((a, b) => a.name.localeCompare(b.name));

  const filtered = all
    .filter(
      (r) =>
        (!searchParams.hub || r.hubId === searchParams.hub) &&
        (!searchParams.school || r.schoolId === searchParams.school),
    )
    .toSorted(byUrgencyThenDeadline);
  const counts = queueCounts(filtered, now);
  const emergencies = filtered.filter(isOpenEmergency);
  const rows = filtered
    .filter((r) => inTab(tab, r.status))
    .map((r) => ({ ...r, overdue: isOverdue(r, now), teacherUpdate: updatedByTeacher(r) }));

  const tabHref = (key: QueueTab) => {
    const params = new URLSearchParams();
    if (key !== "new") params.set("tab", key);
    if (searchParams.hub) params.set("hub", searchParams.hub);
    if (searchParams.school) params.set("school", searchParams.school);
    const query = params.toString();
    return query ? `/ct/referrals?${query}` : "/ct/referrals";
  };

  const stats = [
    { label: "New", value: counts.new },
    { label: "Emergency or urgent, not yet seen", value: counts.emergencyOrUrgent },
    { label: "Past the deadline", value: counts.overdue, alarm: counts.overdue > 0 },
    { label: "Appointments in the next 7 days", value: counts.appointmentsThisWeek },
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="container w-full grow space-y-5 pb-10">
        <PageHeading title="Referrals" />
        <Separator />
        {emergencies.length > 0 && (
          <Alert variant="destructive" className="flex flex-col gap-1">
            <p className="font-semibold">
              {emergencies.length === 1
                ? "1 open emergency"
                : `${emergencies.length} open emergencies`}
            </p>
            <ul className="flex flex-col gap-0.5 font-normal">
              {emergencies.map((r) => (
                <li key={r.id}>
                  <Link href={`/ct/referrals/${r.id}`} className="font-semibold underline">
                    {r.reference}
                  </Link>{" "}
                  from {r.schoolName}
                  {r.dueAt && timeZone && `, due ${formatDateTimeIn(r.dueAt, timeZone)}`}
                </li>
              ))}
            </ul>
          </Alert>
        )}
        <dl className="grid grid-cols-2 divide-grey-border overflow-hidden rounded-xl border border-grey-border bg-white lg:grid-cols-4 lg:divide-x">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col gap-1 p-4">
              <dt className="text-sm text-shamiri-text-dark-grey">{stat.label}</dt>
              <dd
                className={cn(
                  "text-2xl font-semibold tabular-nums text-shamiri-black",
                  stat.alarm && "text-shamiri-light-red",
                )}
              >
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <nav
            aria-label="Referral stages"
            className="flex overflow-x-auto rounded-md border bg-background-secondary p-1 text-shamiri-text-dark-grey"
          >
            {(Object.keys(QUEUE_TABS) as QueueTab[]).map((key) => {
              const count = filtered.filter((r) => inTab(key, r.status)).length;
              return (
                <Link
                  key={key}
                  href={tabHref(key)}
                  aria-current={key === tab ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded px-3 py-1.5 text-sm text-nowrap transition-colors hover:text-shamiri-black",
                    key === tab && "border bg-white text-shamiri-black shadow-sm",
                  )}
                >
                  {QUEUE_TABS[key].label}
                  {key !== "all" && (
                    <span className="text-xs tabular-nums text-shamiri-text-grey">{count}</span>
                  )}
                </Link>
              );
            })}
          </nav>
          <QueueFilters hubs={hubs} schools={schools} />
        </div>
        <QueueTable rows={rows} timeZone={timeZone} />
        <ViewerTimeZoneCookie serverTimeZone={timeZone} />
      </div>
    </div>
  );
}
