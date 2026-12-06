import type { NextRequest } from "next/server";
import { analysisRequestSchema } from "@/features/resume-analysis/schemas";
import { created, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import {
  getResumeAnalysis,
  listResumeAnalyses,
  requestAnalysis,
} from "@/server/resume-analysis/resume-analysis-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Resume ID");

    const versionId = request.nextUrl.searchParams.get("versionId") ?? undefined;
    if (versionId) validateResumeId(versionId, "Version ID");

    const list = await listResumeAnalyses(
      user.id,
      id,
      user.timezone ?? "UTC",
      versionId,
    );
    return ok(list, { requestId });
  });
}

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Resume ID");
    const input = parseResumeBody(analysisRequestSchema, await readJsonBody(request));

    const analysisId = await requestAnalysis(user.id, id, input, user.timezone ?? "UTC");
    const analysis = await getResumeAnalysis(
      user.id,
      id,
      analysisId,
      user.timezone ?? "UTC",
    );
    return created({ id: analysisId, analysis }, { requestId });
  });
}
