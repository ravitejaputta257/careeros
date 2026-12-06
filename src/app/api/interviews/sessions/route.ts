import type { NextRequest } from "next/server";
import {
  interviewSessionCreateSchema,
  interviewSessionListQuerySchema,
} from "@/features/interview/schemas";
import { created, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  parseResumeQuery,
  readJsonBody,
} from "@/server/resume/resume-route-helpers";
import {
  createInterviewSession,
  getInterviewSessionDetail,
  listInterviewSessions,
} from "@/server/interview/interview-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(interviewSessionListQuerySchema, request);
    const list = await listInterviewSessions(user.id, query, user.timezone ?? "UTC");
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
    const input = parseResumeBody(interviewSessionCreateSchema, await readJsonBody(request));
    const id = await createInterviewSession(
      { id: user.id, name: user.name ?? null, email: user.email },
      input,
    );
    const session = await getInterviewSessionDetail(user.id, id, user.timezone ?? "UTC");
    return created({ id, session }, { requestId });
  });
}
