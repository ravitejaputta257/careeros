import type { NextRequest } from "next/server";
import { folderUpdateSchema } from "@/features/notes/schemas";
import { noContent, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { deleteFolder, renameFolder } from "@/server/notes/notes-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Folder ID");
    const input = parseResumeBody(folderUpdateSchema, await readJsonBody(request));
    const folder = await renameFolder(user.id, id, input, user.timezone ?? "UTC");
    return ok(folder, { requestId });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user }) => {
    const { id } = await context.params;
    validateResumeId(id, "Folder ID");
    await deleteFolder(user.id, id);
    return noContent();
  });
}
