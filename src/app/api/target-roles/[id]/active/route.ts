import type { NextRequest } from "next/server";
import {
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";
import { errorResponse, ok } from "@/lib/http";
import { createRequestId } from "@/lib/request-id";
import { zodFieldErrors } from "@/lib/validation";
import {
  targetRoleActiveSchema,
  uuidSchema,
} from "@/features/profile/schemas";
import { getAuthSession } from "@/server/auth/session";
import { revalidateProfilePaths } from "@/server/profile/profile-revalidation";
import {
  getTargetRoleDetail,
  setTargetRoleActive,
} from "@/server/profile/target-role-service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  const requestId = createRequestId();

  try {
    const session = await getAuthSession();
    if (!session?.user) throw new UnauthorizedError();

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new ValidationError([{ field: "id", message: "Target role ID must be a UUID." }]);
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = targetRoleActiveSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));

    await setTargetRoleActive(session.user.id, id, parsed.data.isActive);
    revalidateProfilePaths();

    const detail = await getTargetRoleDetail(
      session.user.id,
      id,
      session.user.timezone ?? "UTC",
    );
    if (!detail) throw new NotFoundError("Target role not found after update.");

    return ok(detail, { requestId });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}
