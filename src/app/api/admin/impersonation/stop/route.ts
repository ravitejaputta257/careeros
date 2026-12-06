import type { NextRequest } from "next/server";
import { IMPERSONATION_COOKIE } from "@/features/admin/constants";
import { ok } from "@/lib/http";
import { handleAdminRequest } from "@/server/admin/admin-route-helpers";
import { stopImpersonation } from "@/server/admin/impersonation-service";
import { clearImpersonationCookie } from "@/server/admin/impersonation-session";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return handleAdminRequest(
    request,
    { mutating: true, allowDuringImpersonation: true },
    async ({ user, requestId, audit }) => {
      await stopImpersonation(user, request.cookies.get(IMPERSONATION_COOKIE)?.value, audit);
      const response = ok({ stopped: true }, { requestId });
      clearImpersonationCookie(response);
      return response;
    },
  );
}
