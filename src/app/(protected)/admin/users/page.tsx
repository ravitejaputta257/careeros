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
} from "@/features/admin/components/admin-ui";
import { adminHref, parseAdminUserQuery } from "@/features/admin/query";
import { adminLabel } from "@/features/admin/format";
import { requireAdminPage } from "@/server/admin/admin-access";
import { listAdminUsers } from "@/server/admin/admin-service";

export const metadata: Metadata = {
  title: "Admin users",
  description: "Search and filter platform accounts and their subscription state.",
};

type UsersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminUsersPage({ searchParams }: UsersPageProps) {
  await requireAdminPage();
  const query = parseAdminUserQuery(await searchParams);
  const result = await listAdminUsers(query);
  const hrefForPage = (page: number) =>
    adminHref("/admin/users", {
      q: result.q,
      status: result.status,
      role: result.role,
      sort: result.sort,
      order: result.order,
      page,
    });

  return (
    <AdminPageShell
      title="Users"
      description="Every platform account with its role, account status, and latest subscription."
      badge={<Badge variant="secondary">Directory</Badge>}
    >
      <AdminNav current="users" />

      <AdminSection title="Filters" description="Filters combine. Changing one starts again at page 1.">
        <AdminFilters action="/admin/users">
          <FormField label="Search" htmlFor="users-q">
            <Input id="users-q" name="q" defaultValue={result.q} />
          </FormField>
          <FormField label="Status" htmlFor="users-status">
            <Select id="users-status" name="status" defaultValue={result.status}>
              <option value="ALL">All statuses</option>
              <option value="PENDING_VERIFICATION">Pending verification</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="DELETED">Deleted</option>
            </Select>
          </FormField>
          <FormField label="Role" htmlFor="users-role">
            <Select id="users-role" name="role" defaultValue={result.role}>
              <option value="ALL">All roles</option>
              <option value="USER">User</option>
              <option value="SUPPORT">Support</option>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super admin</option>
            </Select>
          </FormField>
          <FormField label="Sort by" htmlFor="users-sort">
            <Select id="users-sort" name="sort" defaultValue={result.sort}>
              <option value="created">Created</option>
              <option value="email">Email</option>
              <option value="status">Status</option>
            </Select>
          </FormField>
          <FormField label="Order" htmlFor="users-order">
            <Select id="users-order" name="order" defaultValue={result.order}>
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </Select>
          </FormField>
        </AdminFilters>
      </AdminSection>

      <AdminSection
        title="Accounts"
        description="Open an account to review memberships, subscriptions, and audit history."
        action={
          <AdminCount count={result.total} label={result.total === 1 ? "account found" : "accounts found"} />
        }
      >
        {result.items.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No accounts match these filters.
          </p>
        ) : (
          <AdminTable
            caption="Platform accounts"
            headings={["Account", "Status", "Role", "Plan", "Created", "Last sign-in", "Actions"]}
          >
            {result.items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3">
                  <p className="font-medium">{item.name}</p>
                  <p className="break-all text-xs text-muted-foreground">{item.email}</p>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={item.status} />
                </td>
                <td className="px-4 py-3 text-muted-foreground">{item.roleLabel}</td>
                <td className="px-4 py-3">
                  <div className="space-y-1">
                    <span className="text-sm">{item.planKey ? adminLabel(item.planKey) : "No plan"}</span>
                    {item.subscriptionStatus ? (
                      <StatusBadge status={item.subscriptionStatus} />
                    ) : null}
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{item.createdLabel}</td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{item.lastLoginLabel}</td>
                <td className="px-4 py-3">
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/admin/users/${item.id}`}>View</Link>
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
