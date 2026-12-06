import { NextResponse, type NextRequest } from "next/server";
import { coverLetterExportSchema } from "@/features/cover-letter/schemas";
import { NotFoundError } from "@/lib/errors";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { getCoverLetterDetail } from "@/server/cover-letter/cover-letter-service";
import { renderCoverLetterPdf } from "@/server/cover-letter/cover-letter-pdf";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user }) => {
    const { id } = await context.params;
    validateResumeId(id, "Cover letter ID");
    const body = parseResumeBody(coverLetterExportSchema, await readJsonBody(request));

    const detail = await getCoverLetterDetail(user.id, id, user.timezone ?? "UTC");
    if (!detail) throw new NotFoundError("Cover letter not found.");
    const version = body.versionId
      ? detail.versions.find((item) => item.id === body.versionId)
      : detail.versions.at(0);
    if (!version) throw new NotFoundError("Cover letter version not found.");

    const buffer = await renderCoverLetterPdf({
      title: detail.title,
      subject: version.subject ?? detail.content.subject,
      body: version.body,
    });
    const fileName = `cover-letter-${version.versionNumber}.pdf`;
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
        "Content-Length": String(buffer.byteLength),
      },
    });
  });
}
