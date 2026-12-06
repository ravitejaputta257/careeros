import type { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import type { AdminRole } from "@/features/admin/constants";
import { IMPERSONATION_COOKIE } from "@/features/admin/constants";
import { UnauthorizedError } from "@/lib/errors";
import { errorResponse } from "@/lib/http";
import { createRequestId } from "@/lib/request-id";
import {
  parseResumeBody,
  parseResumeQuery,
  readJsonBody,
  validateResumeId,
} from "@/server/resume/resume-route-helpers";
import {
  assertAdminAccess,
  assertWritableAdminRequest,
} from "@/server/admin/admin-access";
import { readRequestAuditContext } from "@/server/admin/audit-writer";
import type { AdminRequestContext } from "@/server/admin/admin-service";
import { getAuthSession, type AuthUser } from "@/server/auth/session";

export type AdminRouteContext = {
  user: AuthUser;
  requestId: string;
  audit: AdminRequestContext;
};

type AdminRequestOptions = {
  roles?: readonly AdminRole[];
  mutating?: boolean;
  allowDuringImpersonation?: boolean;
};

export async function handleAdminRequest(
  request: NextRequest,
  options: AdminRequestOptions,
  handler: (context: AdminRouteContext) => Promise<NextResponse>,
): Promise<NextResponse> {
  const requestId = createRequestId();

  try {
    const session = await getAuthSession();
    if (!session?.user) throw new UnauthorizedError();
    assertAdminAccess(session.user, options.roles);
    if (options.mutating && !options.allowDuringImpersonation) {
      await assertWritableAdminRequest(
        session.user,
        request.cookies.get(IMPERSONATION_COOKIE)?.value,
      );
    }

    return await handler({
      user: session.user,
      requestId,
      audit: readRequestAuditContext(request.headers),
    });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}

export async function parseAdminBody<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  request: NextRequest,
): Promise<z.infer<TSchema>> {
  return parseResumeBody(schema, await readJsonBody(request));
}

export function parseAdminQuery<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  request: NextRequest,
): z.infer<TSchema> {
  return parseResumeQuery(schema, request);
}

export function validateAdminId(value: string, label: string): void {
  validateResumeId(value, label);
}
