import type { NextRequest } from "next/server";
import { dsaRevisionListQuerySchema } from "@/features/dsa/schemas";
import { ok } from "@/lib/http";
import { handleResumeRequest, parseResumeQuery } from "@/server/resume/resume-route-helpers";
import { listDsaRevisions } from "@/server/dsa/dsa-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(dsaRevisionListQuerySchema, request);
    const list = await listDsaRevisions(user.id, query, user.timezone ?? "UTC");
    return ok(list, {
      requestId,
      page: list.page,
      pageSize: list.pageSize,
      total: list.total,
      totalPages: list.totalPages,
    });
  });
}
