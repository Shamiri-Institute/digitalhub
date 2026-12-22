import type React from "react";

import { requireTeacher } from "#/app/auth";
import PageFooter from "#/components/ui/page-footer";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  await requireTeacher();
  return (
    <div className="flex h-full w-full flex-col bg-white">
      <div className="container w-full grow py-7">{children}</div>
      <PageFooter />
    </div>
  );
}
