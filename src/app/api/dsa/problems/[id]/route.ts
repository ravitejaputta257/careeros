import type { NextRequest } from "next/server";
import { dsaProblemCreateSchema } from "@/features/dsa/schemas";
import { noContent, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import {
  deleteDsaProblem,
  getDsaProblemDetail,
  updateDsaProblem,
} from "@/server/dsa/dsa-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "DSA problem ID");
    const problem = await getDsaProblemDetail(user.id, id, user.timezone ?? "UTC");
    return ok(problem, { requestId });
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "DSA problem ID");
    const input = parseResumeBody(dsaProblemCreateSchema, await readJsonBody(request));
    const problem = await updateDsaProblem(user.id, id, input, user.timezone ?? "UTC");
    return ok(problem, { requestId });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user }) => {
    const { id } = await context.params;
    validateResumeId(id, "DSA problem ID");
    await deleteDsaProblem(user.id, id);
    return noContent();
  });
}
