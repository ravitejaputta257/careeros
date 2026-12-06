import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ImpersonationBanner } from "@/components/layout/impersonation-banner";
import { getActiveImpersonationForUser } from "@/server/admin/admin-access";
import { requireUser } from "@/server/auth/session";
import { getNotificationUnreadCount } from "@/server/notifications/notification-service";
import { getAccessibleWorkspaces } from "@/server/workspaces/workspace-service";

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const [{ workspace, tenantIds }, activeImpersonation] = await Promise.all([
    getAccessibleWorkspaces(user.id),
    getActiveImpersonationForUser(user),
  ]);
  const unreadCount = await getNotificationUnreadCount(user.id, tenantIds);

  return (
    <AppShell
      user={{
        name: user.name ?? null,
        email: user.email,
        platformRole: user.platformRole ?? null,
      }}
      workspace={workspace}
      unreadCount={unreadCount}
    >
      {activeImpersonation ? <ImpersonationBanner view={activeImpersonation} /> : null}
      {children}
    </AppShell>
  );
}
