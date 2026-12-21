import { redirect } from "next/navigation";
import type React from "react";
import RenderReportingTabs from "#/app/(platform)/hc/reporting/components/render-reporting-tabs";
import { currentHubCoordinator } from "#/app/auth";
import PageFooter from "#/components/ui/page-footer";
import { Separator } from "#/components/ui/separator";

export default async function ReportingViewLayout({ children }: { children: React.ReactNode }) {
  const hubCoordinator = await currentHubCoordinator();

  if (!hubCoordinator) {
    redirect("/login");
  }

  return (
    <div className="flex h-full bg-white">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="container w-full grow space-y-5 py-7">
          <RenderReportingTabs />
          <Separator />
          {children}
        </div>
        <PageFooter />
      </div>
    </div>
  );
}
