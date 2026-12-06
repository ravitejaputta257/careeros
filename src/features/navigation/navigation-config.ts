import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Bell,
  Braces,
  BriefcaseBusiness,
  CalendarDays,
  Eye,
  FileText,
  Flag,
  House,
  LayoutDashboard,
  LifeBuoy,
  Map as MapIcon,
  Mic2,
  NotebookPen,
  PenLine,
  ScrollText,
  Search,
  ShieldCheck,
  Target,
  UserRound,
  UsersRound,
} from "lucide-react";
import { isAdminRole } from "@/features/admin/constants";

export type NavigationItem = {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

export const workspaceNavigation: NavigationItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    description: "Workspace overview",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "search",
    label: "Search",
    description: "Find records across your workspace",
    href: "/search",
    icon: Search,
  },
  {
    id: "applications",
    label: "Applications",
    description: "Job application tracker",
    href: "/applications",
    icon: BriefcaseBusiness,
  },
  {
    id: "imports",
    label: "Imports",
    description: "Pasted job-description drafts",
    href: "/imports",
    icon: FileText,
  },
  {
    id: "analytics",
    label: "Analytics",
    description: "Job-search metrics and progress",
    href: "/analytics",
    icon: Activity,
  },
  {
    id: "notifications",
    label: "Notifications",
    description: "Updates and preferences",
    href: "/notifications",
    icon: Bell,
  },
  {
    id: "resumes",
    label: "Resumes",
    description: "ATS-conscious resume versions",
    href: "/resumes",
    icon: FileText,
  },
  {
    id: "calendar",
    label: "Calendar",
    description: "Interviews, deadlines, and revisions",
    href: "/calendar",
    icon: CalendarDays,
  },
  {
    id: "cover-letters",
    label: "Cover letters",
    description: "Grounded drafts with version history",
    href: "/cover-letters",
    icon: PenLine,
  },
  {
    id: "interviews",
    label: "Interview prep",
    description: "Curated questions and practice sessions",
    href: "/interviews",
    icon: Mic2,
  },
  {
    id: "dsa",
    label: "DSA tracker",
    description: "Problems, patterns, and revisions",
    href: "/dsa",
    icon: Braces,
  },
  {
    id: "roadmap",
    label: "Learning roadmap",
    description: "Staged role-based learning",
    href: "/roadmap",
    icon: MapIcon,
  },
  {
    id: "notes",
    label: "Notes",
    description: "Private notes and linked records",
    href: "/notes",
    icon: NotebookPen,
  },
  {
    id: "profile",
    label: "Profile",
    description: "Reusable career facts",
    href: "/profile",
    icon: UserRound,
  },
  {
    id: "target-roles",
    label: "Target roles",
    description: "Roles you are aiming for",
    href: "/target-roles",
    icon: Target,
  },
];

export const generalNavigation: NavigationItem[] = [
  {
    id: "home",
    label: "CareerOS home",
    description: "Product overview",
    href: "/",
    icon: House,
  },
];

export const adminNavigation: NavigationItem[] = [
  {
    id: "admin-overview",
    label: "Admin console",
    description: "Health, users, and audits",
    href: "/admin",
    icon: ShieldCheck,
  },
  {
    id: "admin-users",
    label: "Admin users",
    description: "Status and support actions",
    href: "/admin/users",
    icon: UsersRound,
  },
  {
    id: "admin-audit",
    label: "Admin audit",
    description: "Security and admin events",
    href: "/admin/audit",
    icon: ScrollText,
  },
  {
    id: "admin-flags",
    label: "Feature flags",
    description: "Scoped rollout rules",
    href: "/admin/flags",
    icon: Flag,
  },
  {
    id: "admin-support",
    label: "Support cases",
    description: "Assigned case queue",
    href: "/admin/support",
    icon: LifeBuoy,
  },
  {
    id: "admin-impersonation",
    label: "Support view",
    description: "Approved read-only access",
    href: "/admin/impersonation",
    icon: Eye,
  },
];

export function getAdminNavigation(platformRole: string | null | undefined): NavigationItem[] {
  return isAdminRole(platformRole) ? adminNavigation : [];
}

export function isNavigationItemActive(item: NavigationItem, pathname: string): boolean {
  if (item.href === "/") {
    return pathname === "/";
  }
  if (item.href === "/admin") {
    return pathname === "/admin";
  }

  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
