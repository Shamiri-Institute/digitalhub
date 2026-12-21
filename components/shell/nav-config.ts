import {
  Building2,
  Calendar,
  ChartColumn,
  CircleUser,
  ClipboardList,
  FileBarChart,
  GraduationCap,
  Hospital,
  House,
  LibraryBig,
  type LucideIcon,
  Presentation,
  Receipt,
  School,
  ShieldAlert,
  Stethoscope,
  Ticket,
  Users,
  Video,
} from "lucide-react";

import type { ImplementerRole } from "#/db/enums";

export type AdminTabs = { users: boolean; surveys: boolean; payouts: boolean };

export type RoleTab = { segment: string; label: string; icon: LucideIcon; alsoActiveOn?: string };

export type NavLinkItem = { href: string; label: string; icon: LucideIcon };

const scheduleTab: RoleTab = { segment: "schedule", label: "Schedule", icon: Calendar };
const schoolsTab: RoleTab = { segment: "schools", label: "Schools", icon: School };
const supervisorsTab: RoleTab = { segment: "supervisors", label: "Supervisors", icon: Users };
const fellowsTab: RoleTab = { segment: "fellows", label: "Fellows", icon: CircleUser };
const studentsTab: RoleTab = { segment: "students", label: "Students", icon: GraduationCap };
const clinicalTab: RoleTab = { segment: "clinical", label: "Clinical cases", icon: Stethoscope };
const triageTab: RoleTab = { segment: "triage", label: "Triage", icon: ShieldAlert };
const ticketsTab: RoleTab = { segment: "tickets", label: "Tickets", icon: Ticket };
const surveysTab: RoleTab = { segment: "surveys", label: "Surveys", icon: ClipboardList };
const referralsTab: RoleTab = { segment: "referrals", label: "Referrals", icon: ClipboardList };

/** The main navigation of each role area, in the order the sidebar and tab bar show it. */
export function roleTabs(mainRoute: string, adminTabs: AdminTabs): RoleTab[] {
  switch (mainRoute) {
    case "admin":
      // Hiding the Users, Surveys and Reporting tabs is cosmetic: their pages and actions check access themselves.
      return [
        scheduleTab,
        { segment: "hubs", label: "Hubs", icon: Building2, alsoActiveOn: "schools" },
        ticketsTab,
        ...(adminTabs.users ? [{ segment: "users", label: "Users", icon: Users }] : []),
        ...(adminTabs.surveys ? [surveysTab] : []),
        ...(adminTabs.payouts
          ? [{ segment: "reporting", label: "Reporting", icon: ChartColumn }]
          : []),
      ];
    case "hc":
      return [
        scheduleTab,
        schoolsTab,
        supervisorsTab,
        fellowsTab,
        studentsTab,
        ticketsTab,
        surveysTab,
      ];
    case "sc":
      return [scheduleTab, schoolsTab, fellowsTab, studentsTab, clinicalTab, triageTab, ticketsTab];
    case "fel":
      return [
        scheduleTab,
        schoolsTab,
        { segment: "portal", label: "Fellow portal", icon: CircleUser },
        ticketsTab,
      ];
    case "cl":
      return [
        supervisorsTab,
        fellowsTab,
        studentsTab,
        clinicalTab,
        triageTab,
        { segment: "teachers", label: "Teachers", icon: Presentation },
        referralsTab,
        ticketsTab,
      ];
    case "ct":
      return [
        supervisorsTab,
        fellowsTab,
        studentsTab,
        clinicalTab,
        referralsTab,
        { segment: "facilities", label: "Facilities", icon: Hospital },
        ticketsTab,
      ];
    case "teacher":
      return [
        { segment: "", label: "Home", icon: House },
        { segment: "referrals", label: "My referrals", icon: ClipboardList },
        { segment: "summary", label: "School summary", icon: School },
        { segment: "resources", label: "Resources", icon: LibraryBig },
      ];
    default:
      return [];
  }
}

// The phone tab bar holds four; these come first in it, by how often and how urgently each role
// needs them (a supervisor's and a clinician's safety queues ahead of their lists). The sidebar keeps
// the order above.
const phonePriority: Record<string, string[]> = {
  sc: ["schedule", "clinical", "triage", "fellows"],
  cl: ["clinical", "triage", "referrals", "supervisors"],
  ct: ["clinical", "referrals", "students", "supervisors"],
};

/** The role's tabs in phone tab bar order: its priorities first, then the rest as the sidebar has them. */
export function phoneTabOrder(mainRoute: string, tabs: RoleTab[]): RoleTab[] {
  const priority = phonePriority[mainRoute] ?? [];
  const rank = (tab: RoleTab) => {
    const index = priority.indexOf(tab.segment);
    return index === -1 ? priority.length : index;
  };
  return tabs.toSorted((a, b) => rank(a) - rank(b));
}

export function tabHref(mainRoute: string, tab: RoleTab) {
  return tab.segment ? `/${mainRoute}/${tab.segment}` : `/${mainRoute}`;
}

/** Hub coordinators and supervisors open their reports from a Reporting menu; other roles have none. */
export function reportingLinks(mainRoute: string): NavLinkItem[] {
  if (mainRoute !== "hc" && mainRoute !== "sc") return [];
  return [
    {
      href: `/${mainRoute}/reporting/expenses/fellows`,
      label: "Expenses",
      icon: Receipt,
    },
    {
      href: `/${mainRoute}/reporting/school-reports`,
      label: "School Reports",
      icon: School,
    },
    {
      href: `/${mainRoute}/reporting/fellow-reports`,
      label: "Fellow Reports",
      icon: CircleUser,
    },
    {
      href: `/${mainRoute}/reporting/monitoring-and-evaluation`,
      label: "Monitoring and Evaluation",
      icon: FileBarChart,
    },
    ...(mainRoute === "sc"
      ? [{ href: `/${mainRoute}/reporting/recordings`, label: "Session Recordings", icon: Video }]
      : []),
  ];
}

export const roleLabels: Record<ImplementerRole, string> = {
  ADMIN: "Admin",
  HUB_COORDINATOR: "Hub coordinator",
  SUPERVISOR: "Supervisor",
  OPERATIONS: "Operations",
  FELLOW: "Fellow",
  CLINICAL_LEAD: "Clinical lead",
  CLINICAL_TEAM: "Clinical team",
  TEACHER: "Teacher",
};
