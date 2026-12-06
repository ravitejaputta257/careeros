import type { NextRequest } from "next/server";
import { impersonationStartSchema } from "@/features/admin/schemas";
import { ok } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminBody,
  validateAdminId,
} from "@/server/admin/admin-route-helpers";
import { attachImpersonationCookie } from "@/server/admin/impersonation-session";
import { startImpersonation } from "@/server/admin/impersonation-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  return handleAdminRequest(
    request,
    { roles: ["ADMIN", "SUPER_ADMIN"], mutating: true },
    async ({ user, requestId, audit }) => {
      const { id } = await params;
      validateAdminId(id, "Request ID");
      await parseAdminBody(impersonationStartSchema, request);
      const { token, view } = await startImpersonation(user, id, audit);
      const response = ok(view, { requestId });
      attachImpersonationCookie(response, token);
      return response;
    },
  );
}
