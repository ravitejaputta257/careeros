import type { NextRequest } from "next/server";
import { bookmarkUpdateSchema } from "@/features/roadmap/schemas";
import { noContent, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import {
  deleteRoadmapBookmark,
  updateRoadmapBookmark,
} from "@/server/roadmap/roadmap-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; resourceId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, resourceId } = await context.params;
    validateResumeId(id, "Roadmap ID");
    validateResumeId(resourceId, "Resource ID");
    const input = parseResumeBody(bookmarkUpdateSchema, await readJsonBody(request));
    const resource = await updateRoadmapBookmark(
      user.id,
      id,
      resourceId,
      input,
      user.timezone ?? "UTC",
    );
    return ok(resource, { requestId });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ requestId, user }) => {
    const { id, resourceId } = await context.params;
    validateResumeId(id, "Roadmap ID");
    validateResumeId(resourceId, "Resource ID");
    await deleteRoadmapBookmark(user.id, id, resourceId);
    return noContent();
  });
}
