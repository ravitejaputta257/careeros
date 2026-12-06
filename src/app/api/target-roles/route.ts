import type { NextRequest } from "next/server";
import { NotFoundError, UnauthorizedError, ValidationError } from "@/lib/errors";
import { created, errorResponse, ok } from "@/lib/http";
import { createRequestId } from "@/lib/request-id";
import { zodFieldErrors } from "@/lib/validation";
import { toTargetRoleQuery } from "@/features/profile/query";
import {
  targetRoleFormSchema,
  targetRoleListQuerySchema,
} from "@/features/profile/schemas";
import { getAuthSession } from "@/server/auth/session";
import { revalidateProfilePaths } from "@/server/profile/profile-revalidation";
import {
  createTargetRole,
  getTargetRoleDetail,
  listTargetRoles,
} from "@/server/profile/target-role-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const session = await getAuthSession();
    if (!session?.user) throw new UnauthorizedError();

    const parsed = targetRoleListQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );
    if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));

    const list = await listTargetRoles(
      session.user.id,
      toTargetRoleQuery(parsed.data),
      session.user.timezone ?? "UTC",
    );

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
    const parsed = targetRoleFormSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));

    const id = await createTargetRole(session.user.id, parsed.data);
    revalidateProfilePaths();

    const detail = await getTargetRoleDetail(
      session.user.id,
      id,
      session.user.timezone ?? "UTC",
    );
    if (!detail) throw new NotFoundError("Target role not found after creation.");

    return created(detail, { requestId });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}
