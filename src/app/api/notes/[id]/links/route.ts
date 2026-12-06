import type { NextRequest } from "next/server";
import { noteLinkCreateSchema } from "@/features/notes/schemas";
import { created } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { createNoteLink } from "@/server/notes/notes-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Note ID");
    const input = parseResumeBody(noteLinkCreateSchema, await readJsonBody(request));
    const link = await createNoteLink(user.id, id, input, user.timezone ?? "UTC");
    return created(link, { requestId });
  });
}
