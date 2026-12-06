import type { NextRequest } from "next/server";
import { noContent } from "@/lib/http";
import {
  handleResumeRequest,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { deleteNoteLink } from "@/server/notes/notes-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; linkId: string }> };

export async function DELETE(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user }) => {
    const { id, linkId } = await context.params;
    validateResumeId(id, "Note ID");
    validateResumeId(linkId, "Link ID");
    await deleteNoteLink(user.id, id, linkId);
    return noContent();
  });
}
