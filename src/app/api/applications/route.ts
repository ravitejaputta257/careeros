import type { NextRequest } from "next/server";
import { NotFoundError, UnauthorizedError, ValidationError } from "@/lib/errors";
import { created, errorResponse, ok } from "@/lib/http";
import { createRequestId } from "@/lib/request-id";
import { zodFieldErrors } from "@/lib/validation";
import {
  applicationFormSchema,
  applicationListQuerySchema,
} from "@/features/applications/schemas";
import { toApplicationQuery } from "@/features/applications/query";
import {
  createApplication,
  getApplicationDetail,
  listApplications,
} from "@/server/applications/application-service";
import { getAuthSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const session = await getAuthSession();
    if (!session?.user) throw new UnauthorizedError();

    const parsed = applicationListQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );
    if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));

    const list = await listApplications(session.user.id, toApplicationQuery(parsed.data));

    return ok(list, {
      requestId,
      page: list.page,
      pageSize: list.pageSize,
      total: list.total,
      totalPages: list.totalPages,
    });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const session = await getAuthSession();
    if (!session?.user) throw new UnauthorizedError();

    const body: unknown = await request.json().catch(() => null);
    const parsed = applicationFormSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));

    const id = await createApplication(
      { id: session.user.id, name: session.user.name ?? null, email: session.user.email },
      parsed.data,
    );
    const detail = await getApplicationDetail(session.user.id, id, session.user.timezone ?? "UTC");
    if (!detail) throw new NotFoundError("Application not found after creation.");

    return created(detail, { requestId });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}
