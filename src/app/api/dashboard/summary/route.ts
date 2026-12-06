import { getDashboardSnapshot } from "@/server/dashboard/dashboard-service";
import { getAuthSession } from "@/server/auth/session";
import { errorResponse, ok } from "@/lib/http";
import { UnauthorizedError } from "@/lib/errors";
import { createRequestId } from "@/lib/request-id";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();

  try {
    const session = await getAuthSession();

    if (!session?.user) {
      throw new UnauthorizedError();
    }

    const snapshot = await getDashboardSnapshot(
      session.user.id,
      session.user.timezone ?? "UTC",
    );

    return ok(snapshot, { requestId, tenantId: snapshot.workspace?.id });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}
