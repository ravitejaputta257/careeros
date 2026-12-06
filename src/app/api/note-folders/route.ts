import type { NextRequest } from "next/server";
import { folderCreateSchema } from "@/features/notes/schemas";
import { created, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
} from "@/server/resume/resume-route-helpers";
import { createFolder, listFolders } from "@/server/notes/notes-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const folders = await listFolders(user.id, user.timezone ?? "UTC");
    return ok(folders, { requestId });
  });
}

export async function POST(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const input = parseResumeBody(folderCreateSchema, await readJsonBody(request));
    const folder = await createFolder(user.id, input, user.timezone ?? "UTC");
    return created(folder, { requestId });
  });
}
