import type { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { NotFoundError, UnauthorizedError, ValidationError } from "@/lib/errors";
import { errorResponse } from "@/lib/http";
import { createRequestId } from "@/lib/request-id";
import { isUuid, zodFieldErrors } from "@/lib/validation";
import type { AuthUser } from "@/server/auth/session";
import { getAuthSession } from "@/server/auth/session";

export type ResumeRequestContext = {
  user: AuthUser;
  requestId: string;
};

export async function handleResumeRequest(
  request: NextRequest,
  handler: (context: ResumeRequestContext) => Promise<NextResponse>,
): Promise<NextResponse> {
  const requestId = createRequestId();

  try {
    const session = await getAuthSession();
    if (!session?.user) throw new UnauthorizedError();
    return await handler({ user: session.user, requestId });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}

export async function readJsonBody(request: NextRequest): Promise<unknown> {
  return request.json().catch(() => undefined);
}

export function parseResumeBody<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  body: unknown,
): z.infer<TSchema> {
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));
  return parsed.data;
}

export function parseResumeQuery<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  request: NextRequest,
): z.infer<TSchema> {
  return parseResumeBody(schema, Object.fromEntries(request.nextUrl.searchParams.entries()));
}

export function validateResumeId(value: string, label: string): void {
  if (!isUuid(value)) {
    throw new ValidationError([{ field: "id", message: `${label} must be a UUID.` }]);
  }
}

export function requireResumeResource<T>(value: T | null | undefined, label: string): T {
  if (!value) throw new NotFoundError(`${label} not found.`);
  return value;
}
