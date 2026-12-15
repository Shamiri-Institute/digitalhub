import type React from "react";
import { redirect } from "next/navigation";

import { currentTeacher } from "#/app/auth";
import PageFooter from "#/components/ui/page-footer";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  if (!(await currentTeacher())) redirect("/login");
  return (
    <div className="w-full self-stretch">
      <div className="container w-full grow bg-white py-10">{children}</div>
      <PageFooter />
    </div>
  );
}
