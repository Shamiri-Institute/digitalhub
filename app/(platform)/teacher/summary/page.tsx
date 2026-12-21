import {
  acceptedTeacher,
  ConfidentialityStatement,
} from "#/app/(platform)/teacher/accepted-teacher";
import { fetchSchoolReferrals } from "#/app/(platform)/teacher/referrals/queries";
import { PrintButton } from "#/components/referrals/print-button";
import { StatCards } from "#/components/referrals/stat-cards";
import PageHeading from "#/components/ui/page-heading";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#/components/ui/table";
import { REFERRAL_URGENCY_LABELS } from "#/db/enums";
import { URGENCY_GUIDE } from "#/lib/teacher-referrals/form";
import { SUMMARY_STAGES, schoolSummary } from "#/lib/teacher-referrals/school-summary";

function CountTable({
  label,
  rows,
}: {
  label: string;
  rows: { key: string; name: React.ReactNode; count: number }[];
}) {
  return (
    <div className="rounded-lg border print:break-inside-avoid">
      <Table aria-label={label}>
        <TableHeader>
          <TableRow>
            <TableHead>{label}</TableHead>
            <TableHead className="w-24 text-right">Referrals</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.key}>
              <TableCell>{row.name}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{row.count}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default async function TeacherSummaryPage() {
  const teacher = await acceptedTeacher();
  if (!teacher) return <ConfidentialityStatement />;
  const { school } = teacher.profile;
  const summary = schoolSummary(await fetchSchoolReferrals(school.id), new Date());

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <PageHeading title="School summary" />
          <p className="text-shamiri-text-dark-grey">
            Every referral at {school.schoolName}, with no student names.
          </p>
        </div>
        <PrintButton />
      </div>
      <StatCards
        stats={[
          { label: "Referrals", value: summary.total },
          { label: "Started by the school", value: summary.startedBySchool },
          {
            label: "Seen on time",
            value:
              summary.seenOnTimePercent === null ? "None due yet" : `${summary.seenOnTimePercent}%`,
          },
          {
            label: "Average days to first visit",
            value: summary.averageDaysToFirstVisit ?? "None seen yet",
          },
        ]}
      />
      <div className="grid items-start gap-6 lg:grid-cols-2 print:grid-cols-2">
        <CountTable
          label="Stage"
          rows={summary.byStage.map(({ key, count }) => ({
            key,
            name: SUMMARY_STAGES[key],
            count,
          }))}
        />
        <CountTable
          label="Urgency"
          rows={summary.byUrgency.map(({ key, count }) => ({
            key,
            name: (
              <>
                <span className="font-medium">{REFERRAL_URGENCY_LABELS[key]}</span>
                <span className="text-shamiri-text-dark-grey">
                  {" "}
                  · {URGENCY_GUIDE[key].due.toLowerCase()}
                </span>
              </>
            ),
            count,
          }))}
        />
      </div>
    </div>
  );
}
