import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/features/admin/components/admin-badge";
import { UserActionForm } from "@/features/admin/components/user-action-form";
import {
  AdminAuditTable,
  AdminKeyValue,
  AdminPageShell,
  AdminSection,
  AdminTable,
} from "@/features/admin/components/admin-ui";
import { formatAdminDate } from "@/features/admin/format";
import { NotFoundError } from "@/lib/errors";
import { adminRoleOf, requireAdminPage } from "@/server/admin/admin-access";
import { getAdminUserDetail } from "@/server/admin/admin-service";

export const metadata: Metadata = {
  title: "Admin user detail",
  description: "Account status, memberships, subscriptions, and recent audit history.",
};

type UserDetailPageProps = { params: Promise<{ id: string }> };

export default async function AdminUserDetailPage({ params }: UserDetailPageProps) {
  const { id } = await params;
  const admin = await requireAdminPage();
  const role = adminRoleOf(admin);

  let detail;
  try {
    detail = await getAdminUserDetail(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  const canManage = role === "ADMIN" || role === "SUPER_ADMIN";

  return (
    <AdminPageShell
      title={detail.name}
      description={detail.email}
      backHref="/admin/users"
      backLabel="Back to users"
      badge={
        <>
          <StatusBadge status={detail.status} />
          <Badge variant="outline">{detail.roleLabel}</Badge>
        </>
      }
    >
      <AdminSection title="Account overview" description="Key facts recorded for this account.">
        <AdminKeyValue
          items={[
            { label: "Open support cases", value: <span aria-live="polite">{detail.openCases}</span> },
            { label: "Created", value: detail.createdLabel },
            { label: "Last sign-in", value: detail.lastLoginLabel },
            {
              label: "Latest subscription",
              value: detail.subscriptionLabel ? (
                <StatusBadge status={detail.subscriptionStatus} />
              ) : (
                "No subscription"
              ),
            },
          ]}
        />
      </AdminSection>

      <div className="grid gap-6 xl:grid-cols-2">
        <AdminSection
          title="Change account status"
          description="Every change is recorded with your reason and signs out existing sessions."
        >
          <UserActionForm userId={detail.id} canManage={canManage} />
        </AdminSection>

        <AdminSection
          title="Memberships"
          description="Workspaces this account belongs to."
          count={detail.memberships.length}
        >
          {detail.memberships.length === 0 ? (
            <p className="text-sm text-muted-foreground">This account has no workspace memberships.</p>
          ) : (
            <AdminTable
              caption="Workspace memberships"
              headings={["Workspace", "Role", "Status"]}
              minWidth="min-w-[420px]"
            >
              {detail.memberships.map((membership) => (
                <tr key={membership.tenantId}>
                  <td className="px-4 py-3 font-medium">{membership.tenantName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{membership.roleLabel}</td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary">{membership.status}</Badge>
                  </td>
                </tr>
              ))}
            </AdminTable>
          )}
        </AdminSection>
      </div>

      <AdminSection
        title="Subscriptions"
        description="Subscription history, newest first."
        count={detail.subscriptions.length}
      >
        {detail.subscriptions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No subscriptions have been recorded.</p>
        ) : (
          <AdminTable
            caption="Subscriptions"
            headings={["Plan", "Status", "Current period ends", "Renewal"]}
          >
            {detail.subscriptions.map((subscription) => (
              <tr key={subscription.id}>
                <td className="px-4 py-3">
                  <p className="font-medium">{subscription.planName}</p>
                  <p className="text-xs text-muted-foreground">{subscription.planKey}</p>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={subscription.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                  {subscription.currentPeriodEndLabel ?? "—"}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {subscription.cancelAtPeriodEnd ? "Cancels at period end" : "Continues"}
                </td>
              </tr>
            ))}
          </AdminTable>
        )}
      </AdminSection>

      <AdminSection
        title="Recent audit history"
        description="Events where this account was the actor or the target."
        count={detail.recentAudit.length}
      >
        <AdminAuditTable
          items={detail.recentAudit}
          emptyMessage="No audit events reference this account."
        />
        <p className="text-xs text-muted-foreground">
          Times shown in UTC. Created {formatAdminDate(detail.createdAt) ?? detail.createdLabel}.
        </p>
      </AdminSection>
    </AdminPageShell>
  );
}
