import type { NextRequest } from "next/server";
import { calendarEventUpdateSchema } from "@/features/calendar/schemas";
import { noContent, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import {
  deleteCalendarEvent,
  getCalendarEvent,
  updateCalendarEvent,
} from "@/server/calendar/calendar-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Calendar event ID");
    const event = await getCalendarEvent(user.id, id, user.timezone ?? "UTC");
    return ok(event, { requestId });
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Calendar event ID");
    const input = parseResumeBody(calendarEventUpdateSchema, await readJsonBody(request));
    const event = await updateCalendarEvent(user.id, id, input, user.timezone ?? "UTC");
    return ok(event, { requestId });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user }) => {
    const { id } = await context.params;
    validateResumeId(id, "Calendar event ID");
    await deleteCalendarEvent(user.id, id);
    return noContent();
  });
}
