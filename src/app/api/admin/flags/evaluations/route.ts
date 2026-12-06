import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import { handleAdminRequest } from "@/server/admin/admin-route-helpers";
import {
  getAdminFlagContext,
  listFlagEvaluations,
} from "@/server/admin/feature-flag-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleAdminRequest(request, {}, async ({ user, requestId }) => {
    const context = await getAdminFlagContext(user.id);
    return ok(await listFlagEvaluations(context), { requestId });
  });
}
