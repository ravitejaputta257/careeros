import type { NextRequest } from "next/server";
import { analyticsQuerySchema } from "@/features/analytics/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeQuery,
} from "@/server/resume/resume-route-helpers";
import { getAnalyticsSnapshot } from "@/server/analytics/analytics-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(analyticsQuerySchema, request);
    const snapshot = await getAnalyticsSnapshot(user.id, query, user.timezone ?? "UTC");
    return ok(snapshot, { requestId });
  });
}
