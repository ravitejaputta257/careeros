import type { NextRequest } from "next/server";
import { impersonationApproveSchema } from "@/features/admin/schemas";
import { ok } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminBody,
  validateAdminId,
} from "@/server/admin/admin-route-helpers";
import { approveImpersonation } from "@/server/admin/impersonation-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  return handleAdminRequest(
    request,
    { roles: ["SUPER_ADMIN"], mutating: true },
    async ({ user, requestId, audit }) => {
      const { id } = await params;
      validateAdminId(id, "Request ID");
      const input = await parseAdminBody(impersonationApproveSchema, request);
      return ok(await approveImpersonation(user, id, input, audit), { requestId });
    },
  );
}
