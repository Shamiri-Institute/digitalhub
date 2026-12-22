"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ImplementerRole } from "#/db/enums";
import { cn } from "#/lib/utils";

type TabType = {
  name: string;
  href: string;
};

export default function SchoolsNav({ role }: { role: ImplementerRole | undefined }) {
  const pathname = usePathname();
  const visibleId = pathname.split("/")[3];

  const options: TabType[] =
    role === "ADMIN"
      ? [
          { name: "Sessions", href: `/admin/schools/${visibleId}/sessions` },
          { name: "Supervisors", href: `/admin/schools/${visibleId}/supervisors` },
          { name: "Fellows", href: `/admin/schools/${visibleId}/fellows` },
          { name: "Students", href: `/admin/schools/${visibleId}/students` },
          { name: "Groups", href: `/admin/schools/${visibleId}/groups` },
        ]
      : role === "HUB_COORDINATOR"
        ? [
            { name: "Sessions", href: `/hc/schools/${visibleId}/sessions` },
            { name: "Supervisors", href: `/hc/schools/${visibleId}/supervisors` },
            { name: "Fellows", href: `/hc/schools/${visibleId}/fellows` },
            { name: "Students", href: `/hc/schools/${visibleId}/students` },
            { name: "Groups", href: `/hc/schools/${visibleId}/groups` },
          ]
        : role === "SUPERVISOR"
          ? [
              { name: "Sessions", href: `/sc/schools/${visibleId}/sessions` },
              { name: "Fellows", href: `/sc/schools/${visibleId}/fellows` },
              { name: "Students", href: `/sc/schools/${visibleId}/students` },
              { name: "Groups", href: `/sc/schools/${visibleId}/groups` },
            ]
          : role === "FELLOW"
            ? [
                { name: "Sessions", href: `/fel/schools/${visibleId}/sessions` },
                { name: "Group", href: `/fel/schools/${visibleId}/group` },
                { name: "Students", href: `/fel/schools/${visibleId}/students` },
              ]
            : [];

  return (
    <nav
      aria-label="School sections"
      className="no-scrollbar -mx-4 -my-1.5 flex overflow-x-auto overscroll-x-contain px-4 py-1.5 scroll-px-4 md:mx-0 md:px-0"
    >
      <div className="inline-flex shrink-0 items-center gap-0.5 rounded-[0.625rem] bg-shell p-0.5 ring-1 ring-black/[0.04] ring-inset">
        {options.map((option) => {
          const active = pathname === option.href;
          return (
            <Link
              key={option.href}
              href={option.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative touch-target flex h-8 pointer-coarse:h-10 items-center rounded-lg px-3.5 text-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-shamiri-new-blue",
                active
                  ? "bg-white text-shamiri-black shadow-panel"
                  : "text-shamiri-text-dark-grey hover:bg-black/[0.04] hover:text-shamiri-black",
              )}
            >
              {option.name}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
