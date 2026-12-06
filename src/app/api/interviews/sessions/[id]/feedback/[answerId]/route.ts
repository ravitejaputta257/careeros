import type { NextRequest } from "next/server";
import { interviewSelfAssessmentSchema } from "@/features/interview/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { saveInterviewSelfAssessment } from "@/server/interview/interview-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; answerId: string }> };

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, answerId } = await context.params;
    validateResumeId(id, "Interview session ID");
    validateResumeId(answerId, "Interview answer ID");
    const input = parseResumeBody(interviewSelfAssessmentSchema, await readJsonBody(request));
    const detail = await saveInterviewSelfAssessment(
      user.id,
      id,
      answerId,
      input,
      user.timezone ?? "UTC",
    );
    return ok(detail, { requestId });
  });
}
