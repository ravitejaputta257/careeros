import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  requireResumeResource,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { getResumeAnalysis } from "@/server/resume-analysis/resume-analysis-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; analysisId: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, analysisId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(analysisId, "Analysis ID");

    const analysis = await getResumeAnalysis(user.id, id, analysisId, user.timezone ?? "UTC");
    return ok(requireResumeResource(analysis, "Analysis"), { requestId });
  });
}
