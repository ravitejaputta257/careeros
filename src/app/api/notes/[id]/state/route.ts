import type { NextRequest } from "next/server";
import { noteStateUpdateSchema } from "@/features/notes/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { setNoteState } from "@/server/notes/notes-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Note ID");
    const input = parseResumeBody(noteStateUpdateSchema, await readJsonBody(request));
    const note = await setNoteState(user.id, id, input, user.timezone ?? "UTC");
    return ok(note, { requestId });
  });
}
