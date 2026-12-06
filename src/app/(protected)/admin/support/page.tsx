import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/features/admin/components/admin-badge";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import {
  AdminCount,
  AdminFilters,
  AdminNav,
  AdminPageShell,
  AdminSection,
  AdminTable,
  ADMIN_USER_DIRECTORY_QUERY,
  adminUserOptions,
} from "@/features/admin/components/admin-ui";
import { CreateSupportCaseForm } from "@/features/admin/components/support-forms";
import { adminHref, parseAdminSupportQuery } from "@/features/admin/query";
import { requireAdminPage } from "@/server/admin/admin-access";
import { listAdminUsers } from "@/server/admin/admin-service";
import { listSupportCases } from "@/server/admin/support-service";

export const metadata: Metadata = {
  title: "Admin support",
  description: "Support case queue, case creation, and assignment overview.",
};

type SupportPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminSupportPage({ searchParams }: SupportPageProps) {
  await requireAdminPage();
  const query = parseAdminSupportQuery(await searchParams);
  const [result, directory] = await Promise.all([
    listSupportCases(query),
    listAdminUsers(ADMIN_USER_DIRECTORY_QUERY),
  ]);
  const users = adminUserOptions(directory.items);
  const hrefForPage = (page: number) =>
    adminHref("/admin/support", { q: result.q, status: result.status, page });

  return (
    <AdminPageShell
      title="Support cases"
      description="Every case raised by a user, with priority, assignment, and reply counts."
      badge={<Badge variant="secondary">Queue</Badge>}
    >
      <AdminNav current="support" />

      <AdminSection title="Create a case" description="Cases open immediately with the details you provide.">
        {users.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No active accounts are available to attach to a case.
          </p>
        ) : (
          <CreateSupportCaseForm users={users} />
        )}
      </AdminSection>

      <AdminSection title="Filters" description="Search by subject or the email of the affected user.">
        <AdminFilters action="/admin/support">
          <FormField label="Search" htmlFor="support-q">
            <Input id="support-q" name="q" defaultValue={result.q} />
          </FormField>
          <FormField label="Status" htmlFor="support-status">
            <Select id="support-status" name="status" defaultValue={result.status}>
              <option value="ALL">All statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="WAITING">Waiting</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </Select>
          </FormField>
        </AdminFilters>
      </AdminSection>

      <AdminSection
        title="Case queue"
        description="Open a case to reply, add an internal note, or update its assignment."
        action={
          <AdminCount count={result.total} label={result.total === 1 ? "case found" : "cases found"} />
        }
      >
        {result.items.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No support cases match these filters.
          </p>
        ) : (
          <AdminTable
            caption="Support cases"
            headings={["Case", "Status", "Priority", "User", "Assignee", "Messages", "Updated", "Actions"]}
          >
            {result.items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3">
                  <p className="font-medium">{item.subject}</p>
                  <p className="text-xs text-muted-foreground">Opened {item.createdLabel}</p>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={item.status} />
                </td>
                <td className="px-4 py-3" aria-live="polite">
                  {item.priority}
                </td>
                <td className="max-w-[14rem] break-all px-4 py-3 text-muted-foreground">
                  {item.userEmail}
                </td>
                <td className="max-w-[14rem] break-all px-4 py-3 text-muted-foreground">
                  {item.assignedAdminEmail ?? "Unassigned"}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{item.messageCount}</td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{item.updatedLabel}</td>
                <td className="px-4 py-3">
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/admin/support/${item.id}`}>Open</Link>
                  </Button>
                </td>
              </tr>
            ))}
          </AdminTable>
        )}
        <AdminPagination page={result.page} totalPages={result.totalPages} hrefForPage={hrefForPage} />
      </AdminSection>
    </AdminPageShell>
  );
}
