import type { NextRequest } from "next/server";
import { roadmapListQuerySchema } from "@/features/roadmap/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeQuery,
} from "@/server/resume/resume-route-helpers";
import { listRoadmaps } from "@/server/roadmap/roadmap-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(roadmapListQuerySchema, request);
    const list = await listRoadmaps(user.id, query, user.timezone ?? "UTC");
    return ok(list, { requestId });
  });
}
