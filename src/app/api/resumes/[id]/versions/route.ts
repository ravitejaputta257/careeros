import type { NextRequest } from "next/server";
import { created, ok } from "@/lib/http";
import { versionCreateSchema } from "@/features/resume/schemas";
import {
  createVersion,
  getResumeDetail,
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

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Resume ID");
    const detail = requireResumeResource(
      await getResumeDetail(user.id, id, user.timezone ?? "UTC"),
      "Resume",
    );
    return ok({ items: detail.versions }, { requestId });
  });
}

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Resume ID");
    const input = parseResumeBody(versionCreateSchema, await readJsonBody(request));
    const versionId = await createVersion(user.id, id, input);
    const detail = requireResumeResource(
      await getResumeVersionDetail(user.id, id, versionId, user.timezone ?? "UTC"),
      "Resume version",
    );

    return created(detail.selectedVersion, { requestId });
  });
}
