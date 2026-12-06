const LABELS: Record<string, string> = {
  PENDING_VERIFICATION: "Pending verification",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  DELETED: "Deleted",
  USER: "User",
  SUPPORT: "Support",
  ADMIN: "Admin",
  SUPER_ADMIN: "Super admin",
  OWNER: "Owner",
  MEMBER: "Member",
  BILLING: "Billing",
  SUPPORT_ROLE: "Support",
  CREATE: "Created",
  UPDATE: "Updated",
  DELETE: "Deleted",
  READ: "Read",
  EXPORT: "Exported",
  LOGIN: "Signed in",
  LOGOUT: "Signed out",
  MFA_ENABLED: "MFA enabled",
  MFA_DISABLED: "MFA disabled",
  PERMISSION_CHANGE: "Permission changed",
  BILLING_CHANGE: "Billing changed",
  ADMIN_IMPERSONATION: "Support view",
  DATA_DELETION: "Data deleted",
  DRAFT: "Draft",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
  GLOBAL: "Global",
  PLAN: "Plan",
  TENANT: "Workspace",
  USER_SCOPE: "User",
  ENVIRONMENT: "Environment",
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  WAITING: "Waiting",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  TRIALING: "Trialing",
  PAST_DUE: "Past due",
  CANCELED: "Canceled",
  INCOMPLETE: "Incomplete",
  PAUSED: "Paused",
  USER_PROFILE: "User profile",
  APPLICATIONS: "Applications",
  AUDIT: "Audit events",
  SUBSCRIPTIONS: "Subscriptions",
};

export function adminLabel(value: string | null | undefined): string {
  if (!value) return "—";
  if (LABELS[value]) return LABELS[value];
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function formatAdminDate(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return `${new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }).format(date)} UTC`;
}

export function formatTimeOnly(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return `${new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }).format(date)} UTC`;
}

export function summarizeAuditContext(context: unknown): string {
  if (!context || typeof context !== "object" || Array.isArray(context)) return "No extra context";

  const record = context as Record<string, unknown>;
  const parts: string[] = [];

  for (const key of ["event", "action", "scope", "status", "key", "reason"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      parts.push(`${key}: ${value.trim().slice(0, 80)}`);
    }
  }

  return parts.length > 0 ? parts.join(" · ") : "Context recorded";
}
