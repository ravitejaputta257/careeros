import type { NextRequest } from "next/server";
import { noteLinkTargetQuerySchema } from "@/features/notes/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeQuery,
} from "@/server/resume/resume-route-helpers";
import { listLinkTargets } from "@/server/notes/notes-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(noteLinkTargetQuerySchema, request);
    const targets = await listLinkTargets(user.id, query.type);
    return ok(targets, { requestId });
  });
}
