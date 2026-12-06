import type { NextRequest } from "next/server";
import { flagRuleDeleteSchema } from "@/features/admin/schemas";
import { ok } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminBody,
  validateAdminId,
} from "@/server/admin/admin-route-helpers";
import { deleteFlagRule } from "@/server/admin/feature-flag-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; ruleId: string }> };

export async function DELETE(request: NextRequest, { params }: Context) {
  return handleAdminRequest(
    request,
    { roles: ["ADMIN", "SUPER_ADMIN"], mutating: true },
    async ({ user, requestId, audit }) => {
      const { id, ruleId } = await params;
      validateAdminId(id, "Flag ID");
      validateAdminId(ruleId, "Rule ID");
      const parsed = await parseAdminBody(flagRuleDeleteSchema, request);
      return ok(await deleteFlagRule(user, id, ruleId, parsed.reason, audit), {
        requestId,
      });
    },
  );
}
