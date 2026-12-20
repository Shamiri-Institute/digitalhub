import type React from "react";
import RenderAdminReportingTabs from "#/app/(platform)/admin/reporting/components/render-reporting-tabs";
import PageFooter from "#/components/ui/page-footer";
import { Separator } from "#/components/ui/separator";

export default function ReportingViewLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full bg-white">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="container w-full grow space-y-5 pb-6 pl-6 pr-8 pt-5">
          <RenderAdminReportingTabs />
          <Separator />
          {children}
        </div>
        <PageFooter />
      </div>
    </div>
  );
}
