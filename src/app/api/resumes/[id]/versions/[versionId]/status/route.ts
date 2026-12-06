import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import { versionStatusSchema } from "@/features/resume/schemas";
import {
  getResumeVersionDetail,
  setVersionStatus,
} from "@/server/resume/resume-service";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  requireResumeResource,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; versionId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, versionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    const input = parseResumeBody(versionStatusSchema, await readJsonBody(request));
    await setVersionStatus(user.id, id, versionId, input);

    const detail = requireResumeResource(
      await getResumeVersionDetail(user.id, id, versionId, user.timezone ?? "UTC"),
      "Resume version",
    );
    return ok(detail.selectedVersion, { requestId });
  });
}
