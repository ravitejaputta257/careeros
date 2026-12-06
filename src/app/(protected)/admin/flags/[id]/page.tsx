import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/features/admin/components/admin-badge";
import {
  DeleteFlagRuleButton,
  FlagRuleForm,
  FlagStatusButton,
} from "@/features/admin/components/flag-forms";
import {
  AdminBooleanBadge,
  AdminKeyValue,
  AdminPageShell,
  AdminSection,
  AdminTable,
} from "@/features/admin/components/admin-ui";
import { NotFoundError } from "@/lib/errors";
import { requireAdminPage } from "@/server/admin/admin-access";
import { getFlagDetail } from "@/server/admin/feature-flag-service";

export const metadata: Metadata = {
  title: "Feature flag detail",
  description: "Flag status, scoped rules, and the reason for each change.",
};

type FlagDetailPageProps = { params: Promise<{ id: string }> };

export default async function AdminFlagDetailPage({ params }: FlagDetailPageProps) {
  const { id } = await params;
  await requireAdminPage();

  let flag;
  try {
    flag = await getFlagDetail(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  return (
    <AdminPageShell
      title={flag.key}
      description={flag.description ?? "No description recorded for this feature flag."}
      backHref="/admin/flags"
      backLabel="Back to feature flags"
      badge={
        <>
          <StatusBadge status={flag.status} />
          <AdminBooleanBadge value={flag.defaultEnabled} />
        </>
      }
    >
      <AdminSection title="Flag details" description="Identifiers and timestamps recorded for this flag.">
        <AdminKeyValue
          items={[
            { label: "Key", value: <span className="break-all">{flag.key}</span> },
            { label: "Default value", value: <AdminBooleanBadge value={flag.defaultEnabled} /> },
            { label: "Created", value: flag.createdLabel },
            { label: "Last updated", value: flag.updatedLabel },
          ]}
        />
      </AdminSection>

      <AdminSection
        title="Change status"
        description="Moving a flag to Archived removes it from active evaluation. A reason is required."
      >
        <FlagStatusButton flagId={flag.id} status={flag.status} />
      </AdminSection>

      <div className="grid gap-6 xl:grid-cols-2">
        <AdminSection
          title="Add a scoped rule"
          description="User rules win over workspace, plan, environment, and global rules."
        >
          <FlagRuleForm flagId={flag.id} />
        </AdminSection>

        <AdminSection
          title="Rules"
          description="Removing a rule also requires a recorded justification."
          count={flag.rules.length}
        >
          {flag.rules.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No rules yet. The flag default applies to every context.
            </p>
          ) : (
            <AdminTable
              caption="Feature flag rules"
              headings={["Scope", "Value", "Result", "Created", "Removal"]}
              minWidth="min-w-[640px]"
            >
              {flag.rules.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-3">
                    <Badge variant="outline">{rule.scopeLabel}</Badge>
                  </td>
                  <td className="max-w-[16rem] break-all px-4 py-3">{rule.scopeValue}</td>
                  <td className="px-4 py-3">
                    <AdminBooleanBadge value={rule.enabled} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                    {rule.createdLabel}
                  </td>
                  <td className="px-4 py-3">
                    <DeleteFlagRuleButton flagId={flag.id} ruleId={rule.id} />
                  </td>
                </tr>
              ))}
            </AdminTable>
          )}
        </AdminSection>
      </div>
    </AdminPageShell>
  );
}
