import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AdminAuditTable,
  AdminNav,
  AdminPageShell,
  AdminSection,
  AdminStats,
  AdminTable,
} from "@/features/admin/components/admin-ui";
import { adminLabel, formatAdminDate } from "@/features/admin/format";
import { adminRoleOf, requireAdminPage } from "@/server/admin/admin-access";
import { getAdminOverview } from "@/server/admin/admin-service";

export const metadata: Metadata = {
  title: "Admin console",
  description: "Platform health, account activity, and administrative queues.",
};

export default async function AdminPage() {
  const user = await requireAdminPage();
  const role = adminRoleOf(user);
  const overview = await getAdminOverview();
  const generatedLabel = formatAdminDate(overview.generatedAt) ?? "just now";

  return (
    <AdminPageShell
      title="Admin console"
      description="A live view of platform health, account activity, and the queues that need attention."
      badge={
        <>
          <Badge variant="secondary">{adminLabel(role)}</Badge>
          <Badge variant={overview.health.status === "ok" ? "success" : "destructive"}>
            {overview.health.status === "ok" ? "Systems operational" : "Attention required"}
          </Badge>
        </>
      }
      actions={<span className="text-xs text-muted-foreground">Updated {generatedLabel}</span>}
    >
      <AdminNav current="overview" />

      <AdminStats
        items={[
          { label: "Total users", value: overview.counts.users },
          { label: "Active users", value: overview.counts.activeUsers },
          { label: "Suspended users", value: overview.counts.suspendedUsers },
          { label: "Active subscriptions", value: overview.counts.activeSubscriptions },
          { label: "Open support cases", value: overview.counts.openCases },
          { label: "Active feature flags", value: overview.counts.activeFlags },
          { label: "Audit events, last 7 days", value: overview.counts.auditLast7Days },
        ]}
      />

      <AdminSection
        title="System health"
        description={`Readiness checked ${formatAdminDate(overview.health.checkedAt) ?? "recently"}.`}
        count={overview.health.checks.length}
      >
        <ul className="divide-y divide-border">
          {overview.health.checks.map((check) => (
            <li
              key={check.name}
              className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0 space-y-1">
                <p className="font-medium">{adminLabel(check.name)}</p>
                <p className="break-words text-sm text-muted-foreground">{check.detail}</p>
              </div>
              <Badge variant={check.status === "ok" ? "success" : "destructive"}>
                {check.status === "ok" ? "Healthy" : "Failing"}
              </Badge>
            </li>
          ))}
        </ul>
      </AdminSection>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminSection
          title="Subscription breakdown"
          description="Current subscription records grouped by status."
          count={overview.subscriptions.length}
        >
          {overview.subscriptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No subscriptions have been recorded yet.</p>
          ) : (
            <AdminTable
              caption="Subscription counts by status"
              headings={["Status", "Count"]}
              minWidth="min-w-[320px]"
            >
              {overview.subscriptions.map((subscription) => (
                <tr key={subscription.status}>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        subscription.status === "ACTIVE"
                          ? "success"
                          : subscription.status === "PAST_DUE"
                            ? "warning"
                            : "secondary"
                      }
                    >
                      {subscription.label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-medium" aria-live="polite">
                    {subscription.count}
                  </td>
                </tr>
              ))}
            </AdminTable>
          )}
        </AdminSection>

        <AdminSection
          title="Queue shortcuts"
          description="Jump to the queue that needs review."
        >
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/users">Review users</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/support">Open support queue</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/impersonation">Support view requests</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/flags">Manage feature flags</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/audit">Search audit log</Link>
            </Button>
          </div>
        </AdminSection>
      </div>

      <AdminSection
        title="Recent audit activity"
        description="The six most recent recorded events across the platform."
        count={overview.recentAudit.length}
        action={
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/audit">View all events</Link>
          </Button>
        }
      >
        <AdminAuditTable items={overview.recentAudit} />
      </AdminSection>
    </AdminPageShell>
  );
}
