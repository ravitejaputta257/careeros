import type { NextRequest } from "next/server";
import { noteUpdateSchema } from "@/features/notes/schemas";
import { noContent, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { deleteNote, getNote, updateNote } from "@/server/notes/notes-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Note ID");
    const note = await getNote(user.id, id, user.timezone ?? "UTC");
    return ok(note, { requestId });
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Note ID");
    const input = parseResumeBody(noteUpdateSchema, await readJsonBody(request));
    const note = await updateNote(user.id, id, input, user.timezone ?? "UTC");
    return ok(note, { requestId });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user }) => {
    const { id } = await context.params;
    validateResumeId(id, "Note ID");
    await deleteNote(user.id, id);
    return noContent();
  });
}
