import type { ReactNode } from "react";
import PageFooter from "#/components/ui/page-footer";
import PageHeading from "#/components/ui/page-heading";
import { Separator } from "#/components/ui/separator";

export default function SupervisorStudentsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="container w-full grow space-y-3 py-7">
        <PageHeading title="Students" />
        <Separator />
        {children}
      </div>
      <PageFooter />
    </div>
  );
}
