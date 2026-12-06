import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import { handleResumeRequest, validateResumeId } from "@/server/resume/resume-route-helpers";
import { setInterviewSessionStatus } from "@/server/interview/interview-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Interview session ID");
    const detail = await setInterviewSessionStatus(
      user.id,
      id,
      { status: "COMPLETED" },
      user.timezone ?? "UTC",
    );
    return ok(detail, { requestId });
  });
}
