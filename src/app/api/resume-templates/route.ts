import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import { listResumeTemplates } from "@/server/resume/resume-service";
import { handleResumeRequest } from "@/server/resume/resume-route-helpers";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ requestId }) => {
    const items = await listResumeTemplates();
    return ok({ items }, { requestId });
  });
}
