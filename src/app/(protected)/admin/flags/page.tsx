import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/features/admin/components/admin-badge";
import { CreateFlagForm } from "@/features/admin/components/flag-forms";
import {
  AdminBooleanBadge,
  AdminKeyValue,
  AdminNav,
  AdminPageShell,
  AdminSection,
  AdminTable,
} from "@/features/admin/components/admin-ui";
import { requireAdminPage } from "@/server/admin/admin-access";
import {
  getAdminFlagContext,
  listFlagEvaluations,
  listFlags,
} from "@/server/admin/feature-flag-service";

export const metadata: Metadata = {
  title: "Feature flags",
  description: "Create flags, manage scoped rules, and preview effective values.",
};

export default async function AdminFlagsPage() {
  const user = await requireAdminPage();
  const [flags, context] = await Promise.all([listFlags(), getAdminFlagContext(user.id)]);
  const evaluations = await listFlagEvaluations(context);

  return (
    <AdminPageShell
      title="Feature flags"
      description="Roll out behaviour by flag defaults and scoped rules. Every change is audited."
      badge={<Badge variant="secondary">{flags.length} flags</Badge>}
    >
      <AdminNav current="flags" />

      <AdminSection
        title="Create a feature flag"
        description="Keys are uppercase identifiers. A new flag starts with the status you choose."
      >
        <CreateFlagForm />
      </AdminSection>

      <AdminSection
        title="All flags"
        description="Open a flag to add rules or change its status."
        count={flags.length}
      >
        {flags.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No feature flags have been created yet.
          </p>
        ) : (
          <AdminTable
            caption="Feature flags"
            headings={["Flag", "Status", "Default", "Rules", "Updated", "Actions"]}
          >
            {flags.map((flag) => (
              <tr key={flag.id}>
                <td className="px-4 py-3">
                  <p className="font-medium">{flag.key}</p>
                  {flag.description ? (
                    <p className="max-w-xs break-words text-xs text-muted-foreground">
                      {flag.description}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={flag.status} />
                </td>
                <td className="px-4 py-3">
                  <AdminBooleanBadge value={flag.defaultEnabled} />
                </td>
                <td className="px-4 py-3" aria-live="polite">
                  {flag.ruleCount}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{flag.updatedLabel}</td>
                <td className="px-4 py-3">
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/admin/flags/${flag.id}`}>Manage</Link>
                  </Button>
                </td>
              </tr>
            ))}
          </AdminTable>
        )}
      </AdminSection>

      <AdminSection
        title="Effective flags for your admin context"
        description="Evaluated with your user ID, workspace memberships, plan keys, and environment."
        count={evaluations.length}
      >
        <AdminKeyValue
          items={[
            { label: "User ID", value: <span className="break-all">{context.userId}</span> },
            { label: "Environment", value: <Badge variant="outline">{context.environment}</Badge> },
            {
              label: "Workspaces",
              value: context.tenantIds.length === 0 ? "None" : `${context.tenantIds.length} linked`,
            },
            {
              label: "Plans",
              value: context.planKeys.length === 0 ? "None" : context.planKeys.join(", "),
            },
          ]}
        />
        {evaluations.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active flags are available to evaluate.</p>
        ) : (
          <AdminTable
            caption="Effective feature flag values for the current admin"
            headings={["Flag", "Result", "Source", "Status"]}
            minWidth="min-w-[520px]"
          >
            {evaluations.map((evaluation) => (
              <tr key={evaluation.key}>
                <td className="px-4 py-3 font-medium">{evaluation.key}</td>
                <td className="px-4 py-3">
                  <AdminBooleanBadge value={evaluation.enabled} />
                </td>
                <td className="px-4 py-3 text-muted-foreground">{evaluation.source}</td>
                <td className="px-4 py-3 text-muted-foreground">{evaluation.statusLabel}</td>
              </tr>
            ))}
          </AdminTable>
        )}
      </AdminSection>
    </AdminPageShell>
  );
}
