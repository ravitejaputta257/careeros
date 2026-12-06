import type { NextRequest } from "next/server";
import { userActionSchema } from "@/features/admin/schemas";
import { ok } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminBody,
  validateAdminId,
} from "@/server/admin/admin-route-helpers";
import { applyUserAction } from "@/server/admin/admin-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  return handleAdminRequest(
    request,
    { roles: ["ADMIN", "SUPER_ADMIN"], mutating: true },
    async ({ user, requestId, audit }) => {
      const { id } = await params;
      validateAdminId(id, "User ID");
      const input = await parseAdminBody(userActionSchema, request);
      return ok(await applyUserAction(user, id, input, audit), { requestId });
    },
  );
}
