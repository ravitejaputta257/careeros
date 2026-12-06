import type { NextRequest } from "next/server";
import { bookmarkCreateSchema } from "@/features/roadmap/schemas";
import { created, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import {
  createRoadmapBookmark,
  listRoadmapResources,
} from "@/server/roadmap/roadmap-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; taskId: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, taskId } = await context.params;
    validateResumeId(id, "Roadmap ID");
    validateResumeId(taskId, "Task ID");
    const resources = await listRoadmapResources(
      user.id,
      id,
      taskId,
      user.timezone ?? "UTC",
    );
    return ok(resources, { requestId });
  });
}

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, taskId } = await context.params;
    validateResumeId(id, "Roadmap ID");
    validateResumeId(taskId, "Task ID");
    const input = parseResumeBody(bookmarkCreateSchema, await readJsonBody(request));
    const resource = await createRoadmapBookmark(
      user.id,
      id,
      taskId,
      input,
      user.timezone ?? "UTC",
    );
    return created(resource, { requestId });
  });
}
