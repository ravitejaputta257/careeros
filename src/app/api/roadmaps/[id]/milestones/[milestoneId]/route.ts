import type { NextRequest } from "next/server";
import { milestoneProgressUpdateSchema } from "@/features/roadmap/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { setMilestoneProgress } from "@/server/roadmap/roadmap-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; milestoneId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, milestoneId } = await context.params;
    validateResumeId(id, "Roadmap ID");
    validateResumeId(milestoneId, "Milestone ID");
    const input = parseResumeBody(milestoneProgressUpdateSchema, await readJsonBody(request));
    const result = await setMilestoneProgress(user.id, id, milestoneId, input);
    return ok(result, { requestId });
  });
}
