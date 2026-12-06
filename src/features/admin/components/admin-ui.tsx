import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatusBadge } from "@/features/admin/components/admin-badge";
import type { AdminUserListItem, AuditListItem } from "@/features/admin/types";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { key: "overview", label: "Overview", href: "/admin" },
  { key: "users", label: "Users", href: "/admin/users" },
  { key: "audit", label: "Audit log", href: "/admin/audit" },
  { key: "flags", label: "Feature flags", href: "/admin/flags" },
  { key: "support", label: "Support", href: "/admin/support" },
  { key: "impersonation", label: "Support view", href: "/admin/impersonation" },
] as const;

type SectionKey = (typeof SECTIONS)[number]["key"];

export function AdminNav({ current }: { current?: SectionKey }) {
  return (
    <nav aria-label="Admin sections" className="flex flex-wrap gap-2">
      {SECTIONS.map((section) => (
        <Link
          key={section.key}
          href={section.href}
          aria-current={current === section.key ? "page" : undefined}
          className={cn(
            "inline-flex h-9 items-center rounded-md border border-border px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            current === section.key && "border-primary bg-primary/10 text-primary",
          )}
        >
          {section.label}
        </Link>
      ))}
    </nav>
  );
}

export function AdminPageShell({
  title,
  description,
  badge,
  actions,
  backHref,
  backLabel,
  children,
}: {
  title: string;
  description: string;
  badge?: ReactNode;
  actions?: ReactNode;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {backHref ? (
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href={backHref}>
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            {backLabel ?? "Back"}
          </Link>
        </Button>
      ) : null}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          {badge ? <div className="flex flex-wrap items-center gap-2">{badge}</div> : null}
          <h1 className="break-words text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </header>

      {children}
    </div>
  );
}

export function AdminSection({
  title,
  description,
  count,
  action,
  children,
}: {
  title: string;
  description?: string;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <CardTitle className="break-words text-base">
            {title}
            {count === undefined ? null : (
              <span className="ml-2 text-sm font-normal text-muted-foreground">({count})</span>
            )}
          </CardTitle>
          {description ? <CardDescription className="break-words">{description}</CardDescription> : null}
        </div>
        {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

export function AdminStats({
  items,
}: {
  items: Array<{ label: string; value: string | number; hint?: string }>;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="space-y-1 p-5">
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <p className="text-2xl font-semibold" aria-live="polite">
              {item.value}
            </p>
            {item.hint ? <p className="text-xs text-muted-foreground">{item.hint}</p> : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function AdminCount({ count, label }: { count: number; label: string }) {
  return (
    <p className="text-sm text-muted-foreground" aria-live="polite">
      <span className="font-semibold text-foreground">{count}</span> {label}
    </p>
  );
}

export function AdminFilters({ action, children }: { action: string; children: ReactNode }) {
  return (
    <form
      method="get"
      action={action}
      className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
    >
      {children}
      <Button type="submit" className="w-full sm:w-auto">
        Apply filters
      </Button>
    </form>
  );
}

export function AdminTable({
  caption,
  headings,
  children,
  minWidth = "min-w-[720px]",
}: {
  caption: string;
  headings: ReactNode[];
  children: ReactNode;
  minWidth?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className={cn("w-full border-collapse text-left text-sm", minWidth)}>
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            {headings.map((heading, index) => (
              <th key={index} scope="col" className="px-4 py-3 font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function AdminEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}

export function AdminKeyValue({
  items,
}: {
  items: Array<{ label: string; value: ReactNode }>;
}) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="min-w-0 space-y-1">
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">{item.label}</dt>
          <dd className="break-words text-sm text-foreground">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function AdminAuditTable({
  items,
  emptyMessage = "No audit events match this view.",
}: {
  items: AuditListItem[];
  emptyMessage?: string;
}) {
  if (items.length === 0) return <AdminEmpty message={emptyMessage} />;

  return (
    <AdminTable
      caption="Audit events"
      headings={["Action", "Actor", "Target", "Context", "When"]}
    >
      {items.map((item) => (
        <tr key={item.id}>
          <td className="px-4 py-3 font-medium">{item.actionLabel}</td>
          <td className="px-4 py-3 text-muted-foreground">{item.actorLabel}</td>
          <td className="px-4 py-3 text-muted-foreground">{item.targetType}</td>
          <td className="max-w-xs px-4 py-3 text-muted-foreground">
            <span className="line-clamp-2 break-words">{item.contextSummary}</span>
          </td>
          <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{item.occurredLabel}</td>
        </tr>
      ))}
    </AdminTable>
  );
}

export function AdminBooleanBadge({ value }: { value: boolean }) {
  return (
    <StatusBadge status={value ? "ACTIVE" : "INACTIVE"} />
  );
}

export function adminUserOptions(
  users: AdminUserListItem[],
  roles?: readonly string[],
): Array<{ id: string; label: string }> {
  return users
    .filter((user) => !roles || roles.includes(user.platformRole))
    .map((user) => ({
      id: user.id,
      label: user.name.trim() ? `${user.name} · ${user.email}` : user.email,
    }));
}

export const ADMIN_USER_DIRECTORY_QUERY = {
  q: "",
  status: "ALL",
  role: "ALL",
  sort: "email",
  order: "asc",
  page: 1,
  pageSize: 100,
} as const;
