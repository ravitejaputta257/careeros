import type { NextRequest } from "next/server";
import { analysisFeedbackSchema } from "@/features/resume-analysis/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { submitAnalysisFeedback } from "@/server/resume-analysis/resume-analysis-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; analysisId: string }> };

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, analysisId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(analysisId, "Analysis ID");

    const input = parseResumeBody(analysisFeedbackSchema, await readJsonBody(request));
    const analysis = await submitAnalysisFeedback(
      user.id,
      id,
      analysisId,
      input,
      user.timezone ?? "UTC",
    );
    return ok({ analysis }, { requestId });
  });
}
