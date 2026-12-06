import type { NextRequest } from "next/server";
import { coverLetterVersionSaveSchema } from "@/features/cover-letter/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  requireResumeResource,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import {
  getCoverLetterDetail,
  saveCoverLetterVersion,
} from "@/server/cover-letter/cover-letter-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Cover letter ID");
    const detail = await getCoverLetterDetail(user.id, id, user.timezone ?? "UTC");
    return ok(requireResumeResource(detail, "Cover letter").versions, { requestId });
  });
}

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Cover letter ID");
    const input = parseResumeBody(coverLetterVersionSaveSchema, await readJsonBody(request));
    const detail = await saveCoverLetterVersion(user.id, id, input, user.timezone ?? "UTC");
    return ok(detail, { requestId });
  });
}
