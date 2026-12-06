import type { NextRequest } from "next/server";
import { created } from "@/lib/http";
import { versionDuplicateSchema } from "@/features/resume/schemas";
import {
  duplicateVersion,
  getResumeVersionDetail,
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

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, versionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    const input = parseResumeBody(versionDuplicateSchema, await readJsonBody(request));
    const copyId = await duplicateVersion(user.id, id, versionId, input.label);

    const detail = requireResumeResource(
      await getResumeVersionDetail(user.id, id, copyId, user.timezone ?? "UTC"),
      "Resume version",
    );
    return created(detail.selectedVersion, { requestId });
  });
}
