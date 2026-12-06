import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/features/admin/components/admin-badge";
import {
  AdminKeyValue,
  AdminPageShell,
  AdminSection,
  ADMIN_USER_DIRECTORY_QUERY,
  adminUserOptions,
} from "@/features/admin/components/admin-ui";
import {
  SupportCaseUpdateForm,
  SupportMessageForm,
} from "@/features/admin/components/support-forms";
import { NotFoundError } from "@/lib/errors";
import { requireAdminPage } from "@/server/admin/admin-access";
import { listAdminUsers } from "@/server/admin/admin-service";
import { getSupportCase } from "@/server/admin/support-service";

export const metadata: Metadata = {
  title: "Support case detail",
  description: "Case history, internal notes, assignment, and reply tools.",
};

type SupportCaseDetailPageProps = { params: Promise<{ id: string }> };

export default async function AdminSupportCaseDetailPage({
  params,
}: SupportCaseDetailPageProps) {
  const { id } = await params;
  await requireAdminPage();

  let supportCase;
  try {
    supportCase = await getSupportCase(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  const directory = await listAdminUsers(ADMIN_USER_DIRECTORY_QUERY);
  const assignedAdmins = adminUserOptions(directory.items, ["SUPPORT", "ADMIN", "SUPER_ADMIN"]);
  const assignedAdminId = supportCase.assignedAdminEmail
    ? (directory.items.find((user) => user.email === supportCase.assignedAdminEmail)?.id ?? null)
    : null;

  return (
    <AdminPageShell
      title={supportCase.subject}
      description={`Opened by ${supportCase.userEmail}.`}
      backHref="/admin/support"
      backLabel="Back to support queue"
      badge={
        <>
          <StatusBadge status={supportCase.status} />
          <Badge variant="outline">Priority {supportCase.priority}</Badge>
        </>
      }
    >
      <AdminSection title="Case overview" description="Details recorded when the case was raised.">
        <p className="max-w-3xl whitespace-pre-wrap break-words text-sm text-foreground">
          {supportCase.description}
        </p>
        <AdminKeyValue
          items={[
            { label: "Affected user", value: <span className="break-all">{supportCase.userEmail}</span> },
            {
              label: "Assigned admin",
              value: supportCase.assignedAdminEmail ?? "Unassigned",
            },
            { label: "Created", value: supportCase.createdLabel },
            { label: "Last updated", value: supportCase.updatedLabel },
            {
              label: "Resolved",
              value: supportCase.resolvedLabel ?? "Not resolved",
            },
          ]}
        />
      </AdminSection>

      <div className="grid gap-6 xl:grid-cols-2">
        <AdminSection
          title="Update case"
          description="Status and assignment changes are recorded with a reason."
        >
          <SupportCaseUpdateForm
            caseId={supportCase.id}
            assignedAdmins={assignedAdmins}
            status={supportCase.status}
            assignedAdminId={assignedAdminId}
          />
        </AdminSection>

        <AdminSection title="Add a message" description="Replies reach the user; internal notes stay within staff.">
          <SupportMessageForm caseId={supportCase.id} />
        </AdminSection>
      </div>

      <AdminSection
        title="Conversation"
        description="Messages are shown in the order they were added."
        count={supportCase.messages.length}
      >
        {supportCase.messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No messages yet. Add a reply or internal note to start the conversation.
          </p>
        ) : (
          <ol className="space-y-4">
            {supportCase.messages.map((message) => (
              <li key={message.id} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">
                      {message.authorEmail ?? "System"}
                    </span>
                    {message.isInternal ? (
                      <Badge variant="warning">Internal note</Badge>
                    ) : (
                      <Badge variant="secondary">Reply</Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">{message.createdLabel}</span>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                  {message.body}
                </p>
              </li>
            ))}
          </ol>
        )}
      </AdminSection>
    </AdminPageShell>
  );
}
