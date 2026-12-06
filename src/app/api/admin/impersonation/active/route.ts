import type { NextRequest } from "next/server";
import { IMPERSONATION_COOKIE } from "@/features/admin/constants";
import { ok } from "@/lib/http";
import { handleAdminRequest } from "@/server/admin/admin-route-helpers";
import { getActiveImpersonation } from "@/server/admin/impersonation-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleAdminRequest(request, {}, async ({ user, requestId }) => {
    const active = await getActiveImpersonation(
      request.cookies.get(IMPERSONATION_COOKIE)?.value,
      user,
    );
    return ok(active, { requestId });
  });
}
