import type { NextRequest } from "next/server";
import { dsaProblemCreateSchema, dsaProblemListQuerySchema } from "@/features/dsa/schemas";
import { created, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  parseResumeQuery,
  readJsonBody,
} from "@/server/resume/resume-route-helpers";
import {
  createDsaProblem,
  getDsaProblemDetail,
  listDsaProblems,
} from "@/server/dsa/dsa-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(dsaProblemListQuerySchema, request);
    const list = await listDsaProblems(user.id, query, user.timezone ?? "UTC");
    return ok(list, {
      requestId,
      page: list.page,
      pageSize: list.pageSize,
      total: list.total,
      totalPages: list.totalPages,
    });
  });
}

export async function POST(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const input = parseResumeBody(dsaProblemCreateSchema, await readJsonBody(request));
    const id = await createDsaProblem(
      { id: user.id, name: user.name ?? null, email: user.email },
      input,
    );
    const problem = await getDsaProblemDetail(user.id, id, user.timezone ?? "UTC");
    return created({ id, problem }, { requestId });
  });
}
