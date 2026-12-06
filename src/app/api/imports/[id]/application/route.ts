import type { NextRequest } from "next/server";
import { applicationFromImportSchema } from "@/features/imports/schemas";
import { created } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import { createApplicationFromImport } from "@/server/imports/import-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: Context) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const { id } = await context.params;
    validateResumeId(id, "Import draft ID");
    const input = parseResumeBody(applicationFromImportSchema, await readJsonBody(request));
    const applicationId = await createApplicationFromImport(user, id, input);
    return created({ id: applicationId }, { requestId });
  });
}
