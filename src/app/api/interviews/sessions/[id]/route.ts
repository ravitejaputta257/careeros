import type { NextRequest } from "next/server";
import { interviewSessionStatusSchema } from "@/features/interview/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import {
  getInterviewSessionDetail,
  setInterviewSessionStatus,
} from "@/server/interview/interview-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Interview session ID");
    const detail = await getInterviewSessionDetail(user.id, id, user.timezone ?? "UTC");
    return ok(detail, { requestId });
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Interview session ID");
    const input = parseResumeBody(interviewSessionStatusSchema, await readJsonBody(request));
    await setInterviewSessionStatus(user.id, id, input, user.timezone ?? "UTC");
    const detail = await getInterviewSessionDetail(user.id, id, user.timezone ?? "UTC");
    return ok(detail, { requestId });
  });
}
