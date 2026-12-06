import type { NextRequest } from "next/server";
import { flagRuleCreateSchema } from "@/features/admin/schemas";
import { created } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminBody,
  validateAdminId,
} from "@/server/admin/admin-route-helpers";
import { createFlagRule } from "@/server/admin/feature-flag-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  return handleAdminRequest(
    request,
    { roles: ["ADMIN", "SUPER_ADMIN"], mutating: true },
    async ({ user, requestId, audit }) => {
      const { id } = await params;
      validateAdminId(id, "Flag ID");
      const input = await parseAdminBody(flagRuleCreateSchema, request);
      return created(await createFlagRule(user, id, input, audit), { requestId });
    },
  );
}
