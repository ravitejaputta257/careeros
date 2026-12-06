import type { NextRequest } from "next/server";
import { coverLetterStatusUpdateSchema } from "@/features/cover-letter/schemas";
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
  setCoverLetterStatus,
} from "@/server/cover-letter/cover-letter-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Cover letter ID");
    const input = parseResumeBody(coverLetterStatusUpdateSchema, await readJsonBody(request));
    await setCoverLetterStatus(user.id, id, input, user.timezone ?? "UTC");
    const detail = await getCoverLetterDetail(user.id, id, user.timezone ?? "UTC");
    return ok(requireResumeResource(detail, "Cover letter"), { requestId });
  });
}
