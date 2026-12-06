import type { NextRequest } from "next/server";
import {
  applicationDateDeleteSchema,
  applicationDateSchema,
} from "@/features/calendar/schemas";
import { noContent, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
} from "@/server/resume/resume-route-helpers";
import {
  deleteApplicationDate,
  setApplicationDate,
} from "@/server/calendar/calendar-service";

export const dynamic = "force-dynamic";

export async function PUT(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const input = parseResumeBody(applicationDateSchema, await readJsonBody(request));
    const date = await setApplicationDate(user.id, input, user.timezone ?? "UTC");
    return ok(date, { requestId });
  });
}

export async function DELETE(request: NextRequest) {
  return handleResumeRequest(request, async ({ user }) => {
    const input = parseResumeBody(applicationDateDeleteSchema, await readJsonBody(request));
    await deleteApplicationDate(user.id, input);
    return noContent();
  });
}
