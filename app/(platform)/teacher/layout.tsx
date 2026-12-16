import type React from "react";

import { requireTeacher } from "#/app/auth";
import PageFooter from "#/components/ui/page-footer";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  await requireTeacher();
  return (
    <div className="w-full self-stretch">
      <div className="container w-full grow bg-white py-10">{children}</div>
      <PageFooter />
    </div>
  );
}
