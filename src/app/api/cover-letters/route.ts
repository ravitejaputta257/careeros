import type { NextRequest } from "next/server";
import {
  coverLetterGenerationSchema,
  coverLetterListQuerySchema,
} from "@/features/cover-letter/schemas";
import { created, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  parseResumeQuery,
  readJsonBody,
} from "@/server/resume/resume-route-helpers";
import {
  generateCoverLetterForUser,
  getCoverLetterDetail,
  listCoverLetters,
} from "@/server/cover-letter/cover-letter-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(coverLetterListQuerySchema, request);
    const list = await listCoverLetters(user.id, query, user.timezone ?? "UTC");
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
    const input = parseResumeBody(coverLetterGenerationSchema, await readJsonBody(request));
    const id = await generateCoverLetterForUser(user.id, input, user.timezone ?? "UTC");
    const coverLetter = await getCoverLetterDetail(user.id, id, user.timezone ?? "UTC");
    return created({ id, coverLetter }, { requestId });
  });
}
