"use client";
import TabToggleNavigation, { type TabType } from "#/components/common/tabs/tab-navigation";
import PageHeading from "#/components/ui/page-heading";

export default function RenderAdminReportingTabs() {
  const expensesReportOptions: TabType[] = [
    { name: "Fellows", href: "/admin/reporting/expenses/fellows" },
    { name: "Payout history", href: "/admin/reporting/expenses/payout-history" },
  ];
  return (
    <>
      <PageHeading title="Expenses" />
      <TabToggleNavigation options={expensesReportOptions} className="px-0" />
    </>
  );
}
