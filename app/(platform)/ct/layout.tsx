import type React from "react";
import PageFooter from "#/components/ui/page-footer";

export default function ClinicalTeamLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col self-stretch">
      <div className="container flex min-h-0 w-full flex-1 flex-col bg-white py-7">{children}</div>
      <PageFooter />
    </div>
  );
}
