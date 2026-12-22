"use client";

import {
  BriefcaseBusiness,
  CalendarDays,
  GraduationCap,
  School,
  Settings,
  UserCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

import { toggleVariants } from "#/components/ui/toggle";
import { cn } from "#/lib/utils";
import type { AdminHubDetail } from "../queries";

function markTabOverflow(wrapper: HTMLElement) {
  const row = wrapper.querySelector<HTMLElement>("[data-tab-row]");
  if (!row) return;
  const { scrollLeft, scrollWidth, clientWidth } = row;
  wrapper.dataset.overflowStart = String(scrollLeft > 1);
  wrapper.dataset.overflowEnd = String(scrollLeft + clientWidth < scrollWidth - 1);
}

function trackTabOverflow(wrapper: HTMLDivElement | null) {
  if (!wrapper) return;
  const row = wrapper.querySelector<HTMLElement>("[data-tab-row]");
  if (!row) return;
  const nav = row.firstElementChild;
  let frameId = 0;
  const schedule = () => {
    if (frameId) return;
    frameId = requestAnimationFrame(() => {
      frameId = 0;
      markTabOverflow(wrapper);
    });
  };
  markTabOverflow(wrapper);
  row.addEventListener("scroll", schedule, { passive: true });
  const observer = new ResizeObserver(schedule);
  observer.observe(wrapper);
  observer.observe(row);
  if (nav) observer.observe(nav);
  return () => {
    if (frameId) cancelAnimationFrame(frameId);
    row.removeEventListener("scroll", schedule);
    observer.disconnect();
  };
}

// The row scrolls sideways on narrow screens; this keeps the current tab in view without
// scrolling the page.
function centreInRow(tab: HTMLAnchorElement | null) {
  const row = tab?.closest<HTMLElement>("[data-tab-row]");
  if (!tab || !row) return;
  const tabOffset = tab.getBoundingClientRect().left - row.getBoundingClientRect().left;
  row.scrollLeft += tabOffset - (row.clientWidth - tab.offsetWidth) / 2;
  const wrapper = row.parentElement;
  if (wrapper) markTabOverflow(wrapper);
}

export default function HubTabs({ hub }: { hub: AdminHubDetail }) {
  const activeTab = useSelectedLayoutSegment();
  const tabs = [
    { segment: "students", label: "Students", icon: GraduationCap, count: hub.studentsCount },
    { segment: "sessions", label: "Sessions", icon: CalendarDays, count: hub.sessionsCount },
    { segment: "schools", label: "Schools", icon: School, count: hub.schoolsCount },
    { segment: "supervisors", label: "Supervisors", icon: UserCheck, count: hub.supervisorsCount },
    { segment: "fellows", label: "Fellows", icon: Users, count: hub.fellowsCount },
    {
      segment: "hub-managers",
      label: "Hub managers",
      icon: BriefcaseBusiness,
      count: hub.hubManagersCount,
    },
    { segment: "settings", label: "Hub settings", icon: Settings, count: undefined },
  ];

  return (
    <div ref={trackTabOverflow} className="group/tabs relative -mx-4 md:-mx-6 lg:mx-0">
      <div
        data-tab-row
        className="no-scrollbar -my-1 flex overflow-x-auto overscroll-x-contain px-4 py-1 scroll-px-4 md:px-6 md:scroll-px-6 lg:px-0"
      >
        <nav aria-label="Hub sections" className="form-toggle flex items-center gap-1">
          {tabs.map(({ segment, label, icon: Icon, count }) => {
            const active = segment === activeTab;
            return (
              <Link
                key={segment}
                href={`/admin/hubs/${hub.id}/${segment}`}
                aria-current={active ? "page" : undefined}
                data-pressed={active || undefined}
                ref={active ? centreInRow : undefined}
                className={cn(
                  toggleVariants(),
                  "form-toggle-button relative touch-target h-auto! min-h-10 gap-2 sm:min-h-8",
                )}
              >
                <Icon aria-hidden className="hidden h-4 w-4 xl:block" />
                <span className="text-nowrap">{label}</span>
                {count !== undefined && (
                  <span
                    className={cn(
                      "rounded-md px-1.5 text-sm font-semibold tabular-nums",
                      active
                        ? "bg-blue-bg text-shamiri-new-blue"
                        : "bg-shamiri-light-grey text-shamiri-text-dark-grey",
                    )}
                  >
                    {count.toLocaleString("en-US")}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-linear-to-r from-white to-transparent opacity-0 transition-opacity duration-150 group-data-[overflow-start=true]/tabs:opacity-100"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-white to-transparent opacity-0 transition-opacity duration-150 group-data-[overflow-end=true]/tabs:opacity-100"
      />
    </div>
  );
}
