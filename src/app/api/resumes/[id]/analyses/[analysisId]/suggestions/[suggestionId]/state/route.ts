import type { NextRequest } from "next/server";
import {
  suggestionIdSchema,
  suggestionStateUpdateSchema,
} from "@/features/resume-analysis/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { setSuggestionState } from "@/server/resume-analysis/resume-analysis-service";

export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{ id: string; analysisId: string; suggestionId: string }>;
};

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, analysisId, suggestionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(analysisId, "Analysis ID");
    const parsedSuggestionId = parseResumeBody(suggestionIdSchema, suggestionId);

    const input = parseResumeBody(suggestionStateUpdateSchema, await readJsonBody(request));
    const analysis = await setSuggestionState(
      user.id,
      id,
      analysisId,
      parsedSuggestionId,
      input,
      user.timezone ?? "UTC",
    );
    return ok({ analysis }, { requestId });
  });
}
