import {
  Building2,
  Calendar,
  ChartColumn,
  CircleUser,
  ClipboardCheck,
  FileBarChart,
  GraduationCap,
  Hospital,
  House,
  LibraryBig,
  type LucideIcon,
  Presentation,
  Receipt,
  School,
  Send,
  ShieldAlert,
  Stethoscope,
  Ticket,
  Users,
  Video,
} from "lucide-react";

import type { ImplementerRole } from "#/db/enums";

export type AdminTabs = { users: boolean; surveys: boolean; payouts: boolean };

export type RoleTab = {
  segment: string;
  label: string;
  icon: LucideIcon;
  alsoActiveOn?: string;
  group?: string;
};

export type NavLinkItem = { href: string; label: string; icon: LucideIcon };

const scheduleTab: RoleTab = { segment: "schedule", label: "Schedule", icon: Calendar };
const schoolsTab: RoleTab = { segment: "schools", label: "Schools", icon: School };
const supervisorsTab: RoleTab = { segment: "supervisors", label: "Supervisors", icon: Users };
const fellowsTab: RoleTab = { segment: "fellows", label: "Fellows", icon: CircleUser };
const studentsTab: RoleTab = { segment: "students", label: "Students", icon: GraduationCap };
const clinicalTab: RoleTab = { segment: "clinical", label: "Clinical cases", icon: Stethoscope };
const triageTab: RoleTab = { segment: "triage", label: "Triage", icon: ShieldAlert };
const ticketsTab: RoleTab = { segment: "tickets", label: "Tickets", icon: Ticket };
const surveysTab: RoleTab = { segment: "surveys", label: "Surveys", icon: ClipboardCheck };
const referralsTab: RoleTab = { segment: "referrals", label: "Referrals", icon: Send };

/** The main navigation of each role area, grouped in chunks of <=4 items for quick scanning. */
export function roleTabs(mainRoute: string, adminTabs: AdminTabs): RoleTab[] {
  switch (mainRoute) {
    case "admin":
      // Hiding the Users, Surveys and Reporting tabs is cosmetic: their pages and actions check access themselves.
      return [
        { ...scheduleTab, group: "Operations" },
        {
          segment: "hubs",
          label: "Hubs",
          icon: Building2,
          alsoActiveOn: "schools",
          group: "Operations",
        },
        { ...ticketsTab, group: "Operations" },
        ...(adminTabs.users
          ? [{ segment: "users", label: "Users", icon: Users, group: "Management" }]
          : []),
        ...(adminTabs.surveys ? [{ ...surveysTab, group: "Management" }] : []),
        ...(adminTabs.payouts
          ? [{ segment: "reporting", label: "Reporting", icon: ChartColumn, group: "Management" }]
          : []),
      ];
    case "hc":
      return [
        { ...scheduleTab, group: "Field" },
        { ...schoolsTab, group: "Field" },
        { ...supervisorsTab, group: "People" },
        { ...fellowsTab, group: "People" },
        { ...studentsTab, group: "People" },
        { ...ticketsTab, group: "Operations" },
        { ...surveysTab, group: "Operations" },
      ];
    case "sc":
      return [
        { ...scheduleTab, group: "Field" },
        { ...schoolsTab, group: "Field" },
        { ...fellowsTab, group: "People" },
        { ...studentsTab, group: "People" },
        { ...clinicalTab, group: "Care" },
        { ...triageTab, group: "Care" },
        { ...ticketsTab, group: "Operations" },
      ];
    case "fel":
      return [
        { ...scheduleTab, group: "Field" },
        { ...schoolsTab, group: "Field" },
        { segment: "portal", label: "Fellow portal", icon: CircleUser, group: "Field" },
        { ...ticketsTab, group: "Field" },
      ];
    case "cl":
      return [
        { ...clinicalTab, group: "Care" },
        { ...triageTab, group: "Care" },
        { ...referralsTab, group: "Care" },
        { ...supervisorsTab, group: "People" },
        { ...fellowsTab, group: "People" },
        { ...studentsTab, group: "People" },
        { segment: "teachers", label: "Teachers", icon: Presentation, group: "People" },
        { ...ticketsTab, group: "Support" },
      ];
    case "ct":
      return [
        { ...clinicalTab, group: "Care" },
        { ...referralsTab, group: "Care" },
        { segment: "facilities", label: "Facilities", icon: Hospital, group: "Care" },
        { ...supervisorsTab, group: "People" },
        { ...fellowsTab, group: "People" },
        { ...studentsTab, group: "People" },
        { ...ticketsTab, group: "Support" },
      ];
    case "teacher":
      return [
        { segment: "", label: "Home", icon: House, group: "Referrals" },
        { segment: "referrals", label: "My referrals", icon: Send, group: "Referrals" },
        { segment: "summary", label: "School summary", icon: School, group: "Referrals" },
        { segment: "resources", label: "Resources", icon: LibraryBig, group: "Referrals" },
      ];
    default:
      return [];
  }
}

export function groupRoleTabs(tabs: RoleTab[]): Array<{ label: string; tabs: RoleTab[] }> {
  const groups: Array<{ label: string; tabs: RoleTab[] }> = [];
  for (const tab of tabs) {
    const label = tab.group ?? "Menu";
    const existing = groups.find((group) => group.label === label);
    if (existing) {
      existing.tabs.push(tab);
    } else {
      groups.push({ label, tabs: [tab] });
    }
  }
  return groups;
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
