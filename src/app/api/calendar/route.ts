import type { NextRequest } from "next/server";
import { calendarListQuerySchema } from "@/features/calendar/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeQuery,
} from "@/server/resume/resume-route-helpers";
import { listCalendar } from "@/server/calendar/calendar-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(calendarListQuerySchema, request);
    const snapshot = await listCalendar(user.id, query, user.timezone ?? "UTC");
    return ok(snapshot, { requestId });
  });
}
