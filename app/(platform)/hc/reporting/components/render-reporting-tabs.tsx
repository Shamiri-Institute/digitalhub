"use client";
import { usePathname } from "next/navigation";
import TabToggleNavigation, { type TabType } from "#/components/common/tabs/tab-navigation";
import PageHeading from "#/components/ui/page-heading";

export default function RenderReportingTabs() {
  const pathname = usePathname();

  const isFellowReports = pathname.includes("reporting/fellow-reports");
  const isSchoolReports = pathname.includes("reporting/school-reports");
  const isExpenses = pathname.includes("reporting/expenses");

  const fellowReportOptions: TabType[] = [
    {
      name: "Weekly fellow evaluation",
      href: "/hc/reporting/fellow-reports/weekly-fellow-evaluation",
    },
    {
      name: "Student group evaluation",
      href: "/hc/reporting/fellow-reports/student-group-evaluation",
    },
    {
      name: "Group report",
      href: "/hc/reporting/fellow-reports/group-report",
    },
    { name: "Complaints", href: "/hc/reporting/fellow-reports/complaints" },
  ];

  const schoolReportOptions: TabType[] = [
    { name: "Session", href: "/hc/reporting/school-reports/session" },
    {
      name: "School Feedback",
      href: "/hc/reporting/school-reports/school-feedback",
    },
  ];

  const expensesReportOptions: TabType[] = [
    { name: "Fellows", href: "/hc/reporting/expenses/fellows" },
    { name: "Payout history", href: "/hc/reporting/expenses/payout-history" },
  ];
  // The Reporting tab is a menu, so the page names its section here.
  const sectionTitle = isFellowReports
    ? "Fellow reports"
    : isSchoolReports
      ? "School reports"
      : isExpenses
        ? "Expenses"
        : "Monitoring and evaluation";

  return (
    <>
      <PageHeading title={sectionTitle} />
      {isFellowReports && <TabToggleNavigation options={fellowReportOptions} className="px-0" />}
      {isSchoolReports && <TabToggleNavigation options={schoolReportOptions} className="px-0" />}
      {isExpenses && <TabToggleNavigation options={expensesReportOptions} className="px-0" />}
    </>
  );
}
