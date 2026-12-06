import type { NextRequest } from "next/server";
import { supportCaseUpdateSchema } from "@/features/admin/schemas";
import { ok } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminBody,
  validateAdminId,
} from "@/server/admin/admin-route-helpers";
import { getSupportCase, updateSupportCase } from "@/server/admin/support-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Context) {
  return handleAdminRequest(request, {}, async ({ requestId }) => {
    const { id } = await params;
    validateAdminId(id, "Case ID");
    return ok(await getSupportCase(id), { requestId });
  });
}

export async function PATCH(request: NextRequest, { params }: Context) {
  return handleAdminRequest(
    request,
    { roles: ["ADMIN", "SUPER_ADMIN"], mutating: true },
    async ({ user, requestId, audit }) => {
      const { id } = await params;
      validateAdminId(id, "Case ID");
      const input = await parseAdminBody(supportCaseUpdateSchema, request);
      return ok(await updateSupportCase(user, id, input, audit), { requestId });
    },
  );
}
