import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import { handleResumeRequest } from "@/server/resume/resume-route-helpers";
import { listTags } from "@/server/notes/notes-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const tags = await listTags(user.id);
    return ok(tags, { requestId });
  });
}
