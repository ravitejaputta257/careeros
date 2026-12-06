import type { NextRequest } from "next/server";
import { noContent, ok } from "@/lib/http";
import { resumeSectionUpdateSchema } from "@/features/resume/schemas";
import {
  deleteSection,
  getResumeSection,
  patchSection,
} from "@/server/resume/resume-service";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  requireResumeResource,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; versionId: string; sectionId: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, versionId, sectionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    validateResumeId(sectionId, "Section ID");
    const section = requireResumeResource(
      await getResumeSection(user.id, id, versionId, sectionId, user.timezone ?? "UTC"),
      "Resume section",
    );
    return ok(section, { requestId });
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, versionId, sectionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    validateResumeId(sectionId, "Section ID");
    const input = parseResumeBody(resumeSectionUpdateSchema, await readJsonBody(request));
    await patchSection(user.id, id, versionId, sectionId, input);

    const section = requireResumeResource(
      await getResumeSection(user.id, id, versionId, sectionId, user.timezone ?? "UTC"),
      "Resume section",
    );
    return ok(section, { requestId });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user }) => {
    const { id, versionId, sectionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    validateResumeId(sectionId, "Section ID");
    await deleteSection(user.id, id, versionId, sectionId);
    return noContent();
  });
}
