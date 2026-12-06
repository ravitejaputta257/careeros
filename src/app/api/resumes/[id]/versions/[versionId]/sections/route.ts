import type { NextRequest } from "next/server";
import { created, ok } from "@/lib/http";
import { resumeSectionCreateSchema } from "@/features/resume/schemas";
import {
  createSection,
  getResumeSection,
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

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, versionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    const detail = requireResumeResource(
      await getResumeVersionDetail(user.id, id, versionId, user.timezone ?? "UTC"),
      "Resume version",
    );
    return ok({ items: detail.sections }, { requestId });
  });
}

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id, versionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    const input = parseResumeBody(resumeSectionCreateSchema, await readJsonBody(request));
    const sectionId = await createSection(
      user.id,
      id,
      versionId,
      input.type,
      input.title,
      input.content,
      input.visible,
      input.sortOrder,
    );
    const section = requireResumeResource(
      await getResumeSection(user.id, id, versionId, sectionId, user.timezone ?? "UTC"),
      "Resume section",
    );

    return created(section, { requestId });
  });
}
