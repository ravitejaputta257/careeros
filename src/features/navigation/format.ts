import type { SidebarUser } from "@/features/navigation/types";

export function userInitials(user: SidebarUser): string {
  const source = user.name?.trim() || user.email;
  const localPart = source.includes("@") ? (source.split("@")[0] ?? "") : source;
  const parts = localPart.split(/[\s._-]+/).filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return initials || "CO";
}
