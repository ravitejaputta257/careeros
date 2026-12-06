import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import {
  getResumeVersionDetail,
  syncVersionFromProfile,
} from "@/server/resume/resume-service";
import {
  handleResumeRequest,
  requireResumeResource,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; versionId: string }> };

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, versionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    await syncVersionFromProfile(user.id, id, versionId, user.timezone ?? "UTC");

    const detail = requireResumeResource(
      await getResumeVersionDetail(user.id, id, versionId, user.timezone ?? "UTC"),
      "Resume version",
    );
    return ok({ synced: true, version: detail.selectedVersion }, { requestId });
  });
}
