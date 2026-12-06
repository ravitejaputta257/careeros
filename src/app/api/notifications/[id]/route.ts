import type { NextRequest } from "next/server";
import { notificationActionSchema } from "@/features/notifications/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import {
  dismissNotification,
  markNotificationRead,
} from "@/server/notifications/notification-service";
import { getAccessibleWorkspaces } from "@/server/workspaces/workspace-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Notification ID");
    const input = parseResumeBody(notificationActionSchema, await readJsonBody(request));
    const { tenantIds } = await getAccessibleWorkspaces(user.id);
    const item =
      input.action === "read"
        ? await markNotificationRead(user.id, tenantIds, id)
        : await dismissNotification(user.id, tenantIds, id);
    return ok(item, { requestId });
  });
}
