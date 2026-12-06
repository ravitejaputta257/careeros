import type { NextRequest } from "next/server";
import { dsaStatusUpdateSchema } from "@/features/dsa/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { setDsaProblemStatus } from "@/server/dsa/dsa-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "DSA problem ID");
    const input = parseResumeBody(dsaStatusUpdateSchema, await readJsonBody(request));
    const problem = await setDsaProblemStatus(user.id, id, input, user.timezone ?? "UTC");
    return ok(problem, { requestId });
  });
}
