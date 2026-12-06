import type { NextRequest } from "next/server";
import { calendarEventCreateSchema } from "@/features/calendar/schemas";
import { created } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
} from "@/server/resume/resume-route-helpers";
import { createCalendarEvent } from "@/server/calendar/calendar-service";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const input = parseResumeBody(calendarEventCreateSchema, await readJsonBody(request));
    const event = await createCalendarEvent(user.id, input, user.timezone ?? "UTC");
    return created(event, { requestId });
  });
}
