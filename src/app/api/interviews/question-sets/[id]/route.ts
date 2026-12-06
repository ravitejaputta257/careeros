import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  requireResumeResource,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { getQuestionSetDetail } from "@/server/interview/interview-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Question set ID");
    const set = await getQuestionSetDetail(id, user.timezone ?? "UTC");
    return ok(requireResumeResource(set, "Question set"), { requestId });
  });
}
