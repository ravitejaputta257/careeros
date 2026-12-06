import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/features/admin/components/admin-badge";
import {
  AdminKeyValue,
  AdminPageShell,
  AdminSection,
  AdminTable,
  ADMIN_USER_DIRECTORY_QUERY,
  adminUserOptions,
} from "@/features/admin/components/admin-ui";
import {
  ApproveImpersonationForm,
  ImpersonationRequestForm,
  StartSupportViewButton,
  StopSupportViewButton,
} from "@/features/admin/components/impersonation-forms";
import { canApproveImpersonation } from "@/features/admin/constants";
import { requireAdminPage, adminRoleOf, getActiveImpersonationForUser } from "@/server/admin/admin-access";
import { listAdminUsers } from "@/server/admin/admin-service";
import { listImpersonationRequests } from "@/server/admin/impersonation-service";

export const metadata: Metadata = {
  title: "Support view",
  description: "Request, approve, and control time-limited read-only support sessions.",
};

export default async function AdminImpersonationPage() {
  const user = await requireAdminPage();
  const role = adminRoleOf(user);
  const [requests, active, directory] = await Promise.all([
    listImpersonationRequests(),
    getActiveImpersonationForUser(user),
    listAdminUsers(ADMIN_USER_DIRECTORY_QUERY),
  ]);
  const targets = adminUserOptions(
    directory.items.filter((candidate) => candidate.id !== user.id),
  );
  const mayApprove = canApproveImpersonation(role);

  return (
    <AdminPageShell
      title="Support view"
      description="Time-limited, read-only access used to inspect an account while resolving a case."
      badge={
        <Badge variant={active ? "warning" : "secondary"}>
          {active ? "Read-only view active" : "No active view"}
        </Badge>
      }
      actions={<StopSupportViewButton />}
    >
      <AdminSection
        title="How support view works"
        description="Access is deliberate, approved, and automatically expiring."
      >
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>An admin requests a named user account and a scope, with a recorded reason.</li>
          <li>A super admin approves the request before it can be started.</li>
          <li>Only the requester can start the session, which expires at the selected duration.</li>
          <li>Admin write actions are blocked while a read-only support view is active.</li>
        </ul>
      </AdminSection>

      {active ? (
        <AdminSection title="Current read-only session" description="Write actions are disabled until this session ends.">
          <AdminKeyValue
            items={[
              { label: "Request", value: <span className="break-all">{active.requestId}</span> },
              { label: "Target user", value: active.targetEmail },
              { label: "Scope", value: active.scopeLabel },
              { label: "Expires", value: active.expiresLabel },
            ]}
          />
        </AdminSection>
      ) : null}

      <AdminSection
        title="Request support view"
        description="Choose a user other than your own account and explain why access is needed."
      >
        {targets.length === 0 ? (
          <p className="text-sm text-muted-foreground">No other active accounts are available to view.</p>
        ) : (
          <ImpersonationRequestForm users={targets} />
        )}
      </AdminSection>

      <AdminSection
        title="Requests"
        description="Approvals are limited to super admins. Only the requester can start an approved session."
        count={requests.length}
      >
        {requests.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No support view requests have been recorded yet.
          </p>
        ) : (
          <AdminTable
            caption="Support view requests"
            headings={[
              "Status",
              "Scope",
              "Requester",
              "Target",
              "Reason",
              "Requested",
              "Decision",
              "Actions",
            ]}
          >
            {requests.map((request) => {
              const canStart =
                request.status === "APPROVED" && request.requesterId === user.id;
              const startDisabledReason =
                active && active.requestId !== request.id
                  ? "End the current support view before starting another."
                  : undefined;
              const canApprove =
                mayApprove && request.status === "PENDING" && request.requesterId !== user.id;

              return (
                <tr key={request.id}>
                  <td className="px-4 py-3">
                    <div className="space-y-1">
                      <StatusBadge status={request.status} />
                      <p className="text-xs text-muted-foreground">{request.durationMinutes} min</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{request.scopeLabel}</td>
                  <td className="px-4 py-3">
                    <span className="break-words">{request.requesterLabel}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="break-words">{request.targetLabel}</span>
                  </td>
                  <td className="max-w-xs px-4 py-3">
                    <span className="line-clamp-2 break-words text-muted-foreground">
                      {request.reason}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                    {request.requestedLabel}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-muted-foreground">
                      {request.approvedByLabel ? `Approved by ${request.approvedByLabel}` : "Awaiting approval"}
                    </p>
                    {request.expiresLabel ? (
                      <p className="text-xs text-muted-foreground">Expires {request.expiresLabel}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    {canApprove ? (
                      <ApproveImpersonationForm requestId={request.id} />
                    ) : canStart ? (
                      <StartSupportViewButton
                        requestId={request.id}
                        disabledReason={startDisabledReason}
                      />
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </AdminTable>
        )}
      </AdminSection>
    </AdminPageShell>
  );
}
