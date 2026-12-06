import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  IMPERSONATION_COOKIE,
  canApproveImpersonation,
  canManageUsers,
  isAdminRole,
  type AdminRole,
} from "@/features/admin/constants";
import { ForbiddenError, ImpersonationReadOnlyError } from "@/lib/errors";
import { requireUser, type AuthUser } from "@/server/auth/session";
import { readActiveImpersonation } from "@/server/admin/impersonation-session";

export function adminRoleOf(user: AuthUser): AdminRole {
  const role = String(user.platformRole ?? "USER");
  if (!isAdminRole(role)) {
    throw new ForbiddenError("Admin access is required.");
  }
  return role;
}

export function assertAdminAccess(user: AuthUser, allowedRoles?: readonly AdminRole[]): void {
  const role = adminRoleOf(user);
  if (allowedRoles && !allowedRoles.includes(role)) {
    throw new ForbiddenError("Your admin role cannot perform this action.");
  }
}

export function assertCanManageUsers(user: AuthUser): void {
  assertAdminAccess(user);
  if (!canManageUsers(adminRoleOf(user))) {
    throw new ForbiddenError("User management requires an admin or super-admin role.");
  }
}

export function assertCanApproveImpersonation(user: AuthUser): void {
  assertAdminAccess(user);
  if (!canApproveImpersonation(adminRoleOf(user))) {
    throw new ForbiddenError("Only a super admin can approve support view.");
  }
}

export async function requireAdminUser(allowedRoles?: readonly AdminRole[]): Promise<AuthUser> {
  const user = await requireUser();
  assertAdminAccess(user, allowedRoles);
  return user;
}

export async function requireAdminPage(allowedRoles?: readonly AdminRole[]): Promise<AuthUser> {
  try {
    return await requireAdminUser(allowedRoles);
  } catch (error) {
    if (error instanceof ForbiddenError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

export async function getActiveImpersonationForUser(user: AuthUser) {
  const cookieStore = await cookies();
  return readActiveImpersonation(cookieStore.get(IMPERSONATION_COOKIE)?.value, user.id);
}

export async function assertWritableAdminAction(user: AuthUser): Promise<void> {
  const active = await getActiveImpersonationForUser(user);
  if (active) {
    throw new ImpersonationReadOnlyError(
      "Exit read-only support view before changing admin records.",
    );
  }
}

export async function assertWritableAdminRequest(
  user: AuthUser,
  cookieValue: string | undefined,
): Promise<void> {
  const active = await readActiveImpersonation(cookieValue, user.id);
  if (active) {
    throw new ImpersonationReadOnlyError(
      "Exit read-only support view before changing admin records.",
    );
  }
}

export async function readAdminRequestHeaders(): Promise<Headers> {
  return new Headers(await headers());
}
