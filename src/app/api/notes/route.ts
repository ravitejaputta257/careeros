import type { NextRequest } from "next/server";
import { noteCreateSchema, noteListQuerySchema } from "@/features/notes/schemas";
import { created, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  parseResumeQuery,
  readJsonBody,
} from "@/server/resume/resume-route-helpers";
import { createNote, listNotes } from "@/server/notes/notes-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(noteListQuerySchema, request);
    const notes = await listNotes(user.id, query, user.timezone ?? "UTC");
    return ok(notes, { requestId });
  });
}

export async function POST(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const input = parseResumeBody(noteCreateSchema, await readJsonBody(request));
    const note = await createNote(user.id, input, user.timezone ?? "UTC");
    return created(note, { requestId });
  });
}
