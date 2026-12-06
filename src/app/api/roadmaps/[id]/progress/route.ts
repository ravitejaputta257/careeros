import type { NextRequest } from "next/server";
import { roadmapProgressUpdateSchema } from "@/features/roadmap/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { setRoadmapStatus } from "@/server/roadmap/roadmap-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Roadmap ID");
    const input = parseResumeBody(roadmapProgressUpdateSchema, await readJsonBody(request));
    const result = await setRoadmapStatus(user.id, id, input, user.timezone ?? "UTC");
    return ok(result, { requestId });
  });
}
