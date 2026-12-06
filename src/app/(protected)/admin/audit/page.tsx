import type { Metadata } from "next";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import {
  AdminAuditTable,
  AdminCount,
  AdminFilters,
  AdminNav,
  AdminPageShell,
  AdminSection,
} from "@/features/admin/components/admin-ui";
import { adminHref, parseAdminAuditQuery } from "@/features/admin/query";
import { adminLabel } from "@/features/admin/format";
import { requireAdminPage } from "@/server/admin/admin-access";
import { listAuditLogs } from "@/server/admin/admin-service";

export const metadata: Metadata = {
  title: "Admin audit log",
  description: "Search recorded platform events by action, actor, target, and date.",
};

const ACTIONS = [
  "ALL",
  "CREATE",
  "UPDATE",
  "DELETE",
  "READ",
  "EXPORT",
  "LOGIN",
  "LOGOUT",
  "MFA_ENABLED",
  "MFA_DISABLED",
  "PERMISSION_CHANGE",
  "BILLING_CHANGE",
  "ADMIN_IMPERSONATION",
  "DATA_DELETION",
] as const;

type AuditPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminAuditPage({ searchParams }: AuditPageProps) {
  await requireAdminPage();
  const query = parseAdminAuditQuery(await searchParams);
  const result = await listAuditLogs(query);
  const hrefForPage = (page: number) =>
    adminHref("/admin/audit", {
      action: result.action,
      actorId: result.actorId,
      targetType: result.targetType,
      from: result.from,
      to: result.to,
      page,
    });

  return (
    <AdminPageShell
      title="Audit log"
      description="A chronological record of privileged and account activity across the platform."
    >
      <AdminNav current="audit" />

      <AdminSection title="Filters" description="Dates use UTC and include the whole selected day.">
        <AdminFilters action="/admin/audit">
          <FormField label="Action" htmlFor="audit-action">
            <Select id="audit-action" name="action" defaultValue={result.action}>
              {ACTIONS.map((action) => (
                <option key={action} value={action}>
                  {action === "ALL" ? "All actions" : adminLabel(action)}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Actor ID" htmlFor="audit-actor">
            <Input id="audit-actor" name="actorId" defaultValue={result.actorId ?? ""} />
          </FormField>
          <FormField label="Target type" htmlFor="audit-target">
            <Input id="audit-target" name="targetType" defaultValue={result.targetType ?? ""} />
          </FormField>
          <FormField label="From" htmlFor="audit-from">
            <Input id="audit-from" name="from" type="date" defaultValue={result.from ?? ""} />
          </FormField>
          <FormField label="To" htmlFor="audit-to">
            <Input id="audit-to" name="to" type="date" defaultValue={result.to ?? ""} />
          </FormField>
        </AdminFilters>
      </AdminSection>

      <AdminSection
        title="Events"
        description="Newest events first. Context shows the fields recorded with each event."
        action={
          <AdminCount count={result.total} label={result.total === 1 ? "event found" : "events found"} />
        }
      >
        <AdminAuditTable items={result.items} />
        <AdminPagination page={result.page} totalPages={result.totalPages} hrefForPage={hrefForPage} />
      </AdminSection>
    </AdminPageShell>
  );
}
