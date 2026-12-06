import type { NextRequest } from "next/server";
import { created, ok } from "@/lib/http";
import {
  createResumeSchema,
  resumeListQuerySchema,
} from "@/features/resume/schemas";
import { toResumeQuery } from "@/features/resume/query";
import {
  createResume,
  getResumeDetail,
  listResumes,
} from "@/server/resume/resume-service";
import {
  handleResumeRequest,
  parseResumeBody,
  parseResumeQuery,
  readJsonBody,
  requireResumeResource,
} from "@/server/resume/resume-route-helpers";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const queryInput = parseResumeQuery(resumeListQuerySchema, request);
    const list = await listResumes(user.id, toResumeQuery(queryInput), user.timezone ?? "UTC");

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
    const input = parseResumeBody(createResumeSchema, await readJsonBody(request));
    const id = await createResume(
      { id: user.id, name: user.name ?? null, email: user.email },
      input,
    );
    const detail = requireResumeResource(
      await getResumeDetail(user.id, id, user.timezone ?? "UTC"),
      "Resume",
    );

    return created(detail, { requestId });
  });
}
