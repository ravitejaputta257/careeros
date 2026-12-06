import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import { handleResumeRequest } from "@/server/resume/resume-route-helpers";
import { listDsaTopics } from "@/server/dsa/dsa-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ requestId }) => {
    const items = await listDsaTopics();
    return ok({ items }, { requestId });
  });
}
