import type { NextRequest } from "next/server";
import { dsaRevisionUpdateSchema } from "@/features/dsa/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { setDsaRevisionStatus } from "@/server/dsa/dsa-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "DSA revision ID");
    const input = parseResumeBody(dsaRevisionUpdateSchema, await readJsonBody(request));
    const revision = await setDsaRevisionStatus(user.id, id, input, user.timezone ?? "UTC");
    return ok(revision, { requestId });
  });
}
