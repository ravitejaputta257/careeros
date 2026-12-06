import type { NextRequest } from "next/server";
import { noContent, ok } from "@/lib/http";
import { versionUpdateSchema } from "@/features/resume/schemas";
import {
  deleteVersion,
  getResumeVersionDetail,
  updateVersion,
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

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, versionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    const detail = requireResumeResource(
      await getResumeVersionDetail(user.id, id, versionId, user.timezone ?? "UTC"),
      "Resume version",
    );
    return ok(detail.selectedVersion, { requestId });
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, versionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    const input = parseResumeBody(versionUpdateSchema, await readJsonBody(request));
    await updateVersion(user.id, id, versionId, input);

    const detail = requireResumeResource(
      await getResumeVersionDetail(user.id, id, versionId, user.timezone ?? "UTC"),
      "Resume version",
    );
    return ok(detail.selectedVersion, { requestId });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user }) => {
    const { id, versionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    await deleteVersion(user.id, id, versionId);
    return noContent();
  });
}
