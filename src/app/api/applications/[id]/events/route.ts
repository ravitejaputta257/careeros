import type { NextRequest } from "next/server";
import { UnauthorizedError, ValidationError } from "@/lib/errors";
import { created, errorResponse } from "@/lib/http";
import { createRequestId } from "@/lib/request-id";
import { zodFieldErrors } from "@/lib/validation";
import {
  applicationIdSchema,
  applicationNoteSchema,
} from "@/features/applications/schemas";
import { addApplicationNote } from "@/server/applications/application-service";
import { getAuthSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const requestId = createRequestId();

  try {
    const session = await getAuthSession();
    if (!session?.user) throw new UnauthorizedError();

    const { id } = await context.params;
    const idResult = applicationIdSchema.safeParse(id);
    if (!idResult.success) {
      throw new ValidationError([{ field: "id", message: "Application ID must be a UUID." }]);
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = applicationNoteSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));

    const eventId = await addApplicationNote(
      { id: session.user.id, name: session.user.name ?? null, email: session.user.email },
      id,
      parsed.data.note,
    );

    return created({ id: eventId }, { requestId });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}
