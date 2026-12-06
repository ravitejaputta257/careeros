import type { NextRequest } from "next/server";
import {
  importDraftCreateSchema,
  importDraftListQuerySchema,
} from "@/features/imports/schemas";
import { created, ok } from "@/lib/http";
import {
  handleResumeRequest,
  parseResumeBody,
  parseResumeQuery,
  readJsonBody,
} from "@/server/resume/resume-route-helpers";
import { createImport, listImports } from "@/server/imports/import-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const query = parseResumeQuery(importDraftListQuerySchema, request);
    const drafts = await listImports(user.id, query, user.timezone ?? "UTC");
    return ok(drafts, { requestId });
  });
}

export async function POST(request: NextRequest) {
  return handleResumeRequest(request, async ({ user, requestId }) => {
    const input = parseResumeBody(importDraftCreateSchema, await readJsonBody(request));
    const draft = await createImport(user, input, user.timezone ?? "UTC");
    return created(draft, { requestId });
  });
}
