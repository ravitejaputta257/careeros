export const ADMIN_ROLES = ["SUPPORT", "ADMIN", "SUPER_ADMIN"] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export const USER_ACTION_VALUES = ["SUSPEND", "RESTORE", "SOFT_DELETE"] as const;
export type UserActionValue = (typeof USER_ACTION_VALUES)[number];

export const FLAG_SCOPES = ["GLOBAL", "PLAN", "TENANT", "USER", "ENVIRONMENT"] as const;
export type FlagScopeValue = (typeof FLAG_SCOPES)[number];

export const IMPERSONATION_SCOPES = [
  "USER_PROFILE",
  "APPLICATIONS",
  "AUDIT",
  "SUBSCRIPTIONS",
] as const;
export type ImpersonationScopeValue = (typeof IMPERSONATION_SCOPES)[number];

export const ADMIN_CONSOLE_FLAG_KEY = "ADMIN_CONSOLE";
export const GLOBAL_SCOPE_VALUE = "global";
export const IMPERSONATION_COOKIE = "careeros_support_view";
export const MAX_IMPERSONATION_MINUTES = 30;
export const MIN_REASON_LENGTH = 20;

export function isAdminRole(value: string | null | undefined): value is AdminRole {
  return value === "SUPPORT" || value === "ADMIN" || value === "SUPER_ADMIN";
}

export function canManageUsers(value: string | null | undefined): boolean {
  return value === "ADMIN" || value === "SUPER_ADMIN";
}

export function canApproveImpersonation(value: string | null | undefined): boolean {
  return value === "SUPER_ADMIN";
}
