import { NextResponse, type NextRequest } from "next/server";
import { exportRequestSchema } from "@/features/resume/schemas";
import { requestResumeExport } from "@/server/resume/resume-service";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; versionId: string }> };

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user }) => {
    const { id, versionId } = await context.params;
    validateResumeId(id, "Resume ID");
    validateResumeId(versionId, "Version ID");
    parseResumeBody(exportRequestSchema, await readJsonBody(request));

    const result = await requestResumeExport(user.id, id, versionId, user.timezone ?? "UTC");
    return new NextResponse(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${result.fileName}"`,
        "Cache-Control": "no-store",
        "Content-Length": String(result.buffer.byteLength),
      },
    });
  });
}
