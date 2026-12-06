import type { NextRequest } from "next/server";
import { importDraftStatusUpdateSchema } from "@/features/imports/schemas";
import { ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { getImport, setImportStatus } from "@/server/imports/import-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Import draft ID");
    const draft = await getImport(user.id, id, user.timezone ?? "UTC");
    return ok(draft, { requestId });
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Import draft ID");
    const input = parseResumeBody(importDraftStatusUpdateSchema, await readJsonBody(request));
    const draft = await setImportStatus(user.id, id, input, user.timezone ?? "UTC");
    return ok(draft, { requestId });
  });
}
