import type { NextRequest } from "next/server";
import { taskProgressUpdateSchema } from "@/features/roadmap/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { setTaskProgress } from "@/server/roadmap/roadmap-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; taskId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, taskId } = await context.params;
    validateResumeId(id, "Roadmap ID");
    validateResumeId(taskId, "Task ID");
    const input = parseResumeBody(taskProgressUpdateSchema, await readJsonBody(request));
    const result = await setTaskProgress(user.id, id, taskId, input);
    return ok(result, { requestId });
  });
}
