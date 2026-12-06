import type { NextRequest } from "next/server";
import { notificationPreferenceUpdateSchema } from "@/features/notifications/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
} from "@/server/resume/resume-route-helpers";
import { updateNotificationPreference } from "@/server/notifications/notification-service";

export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const input = parseResumeBody(
      notificationPreferenceUpdateSchema,
      await readJsonBody(request),
    );
    const preference = await updateNotificationPreference(user.id, input);
    return ok(preference, { requestId });
  });
}
