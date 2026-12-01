import { Briefcase, CircleUser, FileUser, FolderKanban, GraduationCap, LayoutDashboard, Share2, UserRound, Wrench, type LucideIcon } from "lucide-react";
import type { BreadcrumbItem } from "./cms/Breadcrumb";

export type NavGroupId = "overview" | "content" | "site" | "system";

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  group: NavGroupId;
  /** One-line explanation of what the module manages */
  description: string;
}

export const NAV_GROUPS: Array<{ id: NavGroupId; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "content", label: "Content" },
  { id: "site", label: "Site" },
  { id: "system", label: "System" },
];

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard, group: "overview", description: "Content status and recent activity." },
  { id: "profile", label: "Profile & About", path: "/admin/profile", icon: UserRound, group: "content", description: "Name, title, introduction, avatar and About section." },
  { id: "skills", label: "Skills", path: "/admin/skills", icon: Wrench, group: "content", description: "Skills with categories, icons and ordering." },
  { id: "experience", label: "Experience", path: "/admin/experience", icon: Briefcase, group: "content", description: "Work history." },
  { id: "projects", label: "Projects", path: "/admin/projects", icon: FolderKanban, group: "content", description: "Projects with images, links and technologies." },
  { id: "education", label: "Education & Certificates", path: "/admin/education", icon: GraduationCap, group: "content", description: "Education, awards and certificates." },
  { id: "resume", label: "Resume", path: "/admin/resume", icon: FileUser, group: "site", description: "Vietnamese and English CV (PDF)." },
  { id: "contact", label: "Contact & Social Links", path: "/admin/contact", icon: Share2, group: "site", description: "Contact email and social profile links." },
  { id: "account", label: "Account", path: "/admin/account", icon: CircleUser, group: "system", description: "Your sign-in details and password." },
];

export function findNavItem(pathname: string): NavItem | undefined {
  const clean = pathname.replace(/\/+$/, "");
  return NAV_ITEMS.find((i) => clean === i.path || clean.startsWith(`${i.path}/`));
}

/** Title for routes that are not in the navigation registry. */
export function fallbackLabel(pathname: string): string {
  return pathname.replace(/\/+$/, "") === "/admin/_components" ? "Component gallery" : "Not found";
}

export function breadcrumbsFor(pathname: string, pageLabel?: string): BreadcrumbItem[] {
  const item = findNavItem(pathname);
  const trail: BreadcrumbItem[] = [{ label: "Admin", to: "/admin/dashboard" }];
  if (!item) {
    trail.push({ label: pageLabel ?? fallbackLabel(pathname) });
    return trail;
  }
  if (item.id !== "dashboard") {
    const group = NAV_GROUPS.find((g) => g.id === item.group);
    if (group) trail.push({ label: group.label });
  }
  trail.push({ label: item.label });
  return trail;
}
