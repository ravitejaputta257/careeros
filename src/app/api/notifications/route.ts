import type { NextRequest } from "next/server";
import { notificationQuerySchema } from "@/features/notifications/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeQuery,
} from "@/server/resume/resume-route-helpers";
import { getNotificationSnapshot } from "@/server/notifications/notification-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(notificationQuerySchema, request);
    const snapshot = await getNotificationSnapshot(user.id, query, user.timezone ?? "UTC");
    return ok(snapshot, { requestId });
  });
}
