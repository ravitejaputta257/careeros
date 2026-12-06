import type { NextRequest } from "next/server";
import { toGlobalSearchQuery } from "@/features/search/query";
import { globalSearchQuerySchema } from "@/features/search/schemas";
import { AppError } from "@/lib/errors";
import { errorResponse, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeQuery,
} from "@/server/resume/resume-route-helpers";
import { globalSearch } from "@/server/search/search-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = toGlobalSearchQuery(parseResumeQuery(globalSearchQuerySchema, request));
    const results = await globalSearch(user.id, query, user.timezone ?? "UTC");

    return ok(results, {
      requestId,
      page: results.page,
      pageSize: results.pageSize,
      total: results.total,
      totalPages: results.totalPages,
    });
  });
}

export async function POST() {
  return errorResponse(
    new AppError({
      code: "METHOD_NOT_ALLOWED",
      message: "Use GET to search workspace records.",
      status: 405,
    }),
  );
}
