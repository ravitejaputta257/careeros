import type { NextRequest } from "next/server";
import {
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";
import { errorResponse, noContent, ok } from "@/lib/http";
import { createRequestId } from "@/lib/request-id";
import { zodFieldErrors } from "@/lib/validation";
import {
  applicationIdSchema,
  applicationUpdateSchema,
} from "@/features/applications/schemas";
import {
  getApplicationDetail,
  softDeleteApplication,
  updateApplication,
} from "@/server/applications/application-service";
import { getAuthSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function validateId(id: string): void {
  const parsed = applicationIdSchema.safeParse(id);
  if (!parsed.success) {
    throw new ValidationError([{ field: "id", message: "Application ID must be a UUID." }]);
  }
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const requestId = createRequestId();

  try {
    const session = await getAuthSession();
    if (!session?.user) throw new UnauthorizedError();

    const { id } = await context.params;
    validateId(id);

    const detail = await getApplicationDetail(
      session.user.id,
      id,
      session.user.timezone ?? "UTC",
    );
    if (!detail) throw new NotFoundError("Application not found.");

    return ok(detail, { requestId });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const requestId = createRequestId();

  try {
    const session = await getAuthSession();
    if (!session?.user) throw new UnauthorizedError();

    const { id } = await context.params;
    validateId(id);

    const body: unknown = await request.json().catch(() => null);
    const parsed = applicationUpdateSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));
    if (Object.keys(parsed.data).length === 0) {
      throw new ValidationError([{ field: "body", message: "No fields were provided to update." }]);
    }

    await updateApplication(
      { id: session.user.id, name: session.user.name ?? null, email: session.user.email },
      id,
      parsed.data,
    );

    const detail = await getApplicationDetail(
      session.user.id,
      id,
      session.user.timezone ?? "UTC",
    );
    if (!detail) throw new NotFoundError("Application not found.");

    return ok(detail, { requestId });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const requestId = createRequestId();

  try {
    const session = await getAuthSession();
    if (!session?.user) throw new UnauthorizedError();

    const { id } = await context.params;
    validateId(id);

    await softDeleteApplication(
      { id: session.user.id, name: session.user.name ?? null, email: session.user.email },
      id,
    );

    return noContent();
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}
