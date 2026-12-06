import type { NextRequest } from "next/server";
import { interviewQuestionSetListQuerySchema } from "@/features/interview/schemas";
import { ok } from "@/lib/http";
import { handleResumeRequest, parseResumeQuery } from "@/server/resume/resume-route-helpers";
import { listQuestionSets } from "@/server/interview/interview-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(interviewQuestionSetListQuerySchema, request);
    const list = await listQuestionSets(query, user.timezone ?? "UTC");
    return ok(list, {
      requestId,
      page: list.page,
      pageSize: list.pageSize,
      total: list.total,
      totalPages: list.totalPages,
    });
  });
}
