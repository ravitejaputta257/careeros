import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { getRoadmapDetail } from "@/server/roadmap/roadmap-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Roadmap ID");
    const detail = await getRoadmapDetail(user.id, id, user.timezone ?? "UTC");
    return ok(detail, { requestId });
  });
}
