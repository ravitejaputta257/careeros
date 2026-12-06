import type { NextRequest } from "next/server";
import { flagUpdateSchema } from "@/features/admin/schemas";
import { ok } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminBody,
  validateAdminId,
} from "@/server/admin/admin-route-helpers";
import { getFlagDetail, updateFlag } from "@/server/admin/feature-flag-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Context) {
  return handleAdminRequest(request, {}, async ({ requestId }) => {
    const { id } = await params;
    validateAdminId(id, "Flag ID");
    return ok(await getFlagDetail(id), { requestId });
  });
}

export async function PATCH(request: NextRequest, { params }: Context) {
  return handleAdminRequest(
    request,
    { roles: ["ADMIN", "SUPER_ADMIN"], mutating: true },
    async ({ user, requestId, audit }) => {
      const { id } = await params;
      validateAdminId(id, "Flag ID");
      const input = await parseAdminBody(flagUpdateSchema, request);
      return ok(await updateFlag(user, id, input, audit), { requestId });
    },
  );
}
