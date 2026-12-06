import type { NextRequest } from "next/server";
import { noContent, ok } from "@/lib/http";
import { updateResumeSchema } from "@/features/resume/schemas";
import {
  getResumeDetail,
  getResumeVersionDetail,
  softDeleteResume,
  updateResume,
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
    const requestedVersion = request.nextUrl.searchParams.get("version") ?? undefined;

    const detail = requireResumeResource(
      requestedVersion
        ? await getResumeVersionDetail(
            user.id,
            id,
            requestedVersion,
            user.timezone ?? "UTC",
          )
        : await getResumeDetail(user.id, id, user.timezone ?? "UTC"),
      "Resume",
    );

    return ok(detail, { requestId });
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Resume ID");
    const input = parseResumeBody(updateResumeSchema, await readJsonBody(request));
    await updateResume(user.id, id, input);

    const detail = requireResumeResource(
      await getResumeDetail(user.id, id, user.timezone ?? "UTC"),
      "Resume",
    );
    return ok(detail, { requestId });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user }) => {
    const { id } = await context.params;
    validateResumeId(id, "Resume ID");
    await softDeleteResume(user.id, id);
    return noContent();
  });
}
