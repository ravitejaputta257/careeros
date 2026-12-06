import type { NextRequest } from "next/server";
import { flagCreateSchema } from "@/features/admin/schemas";
import { created, ok } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminBody,
} from "@/server/admin/admin-route-helpers";
import { createFlag, listFlags } from "@/server/admin/feature-flag-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleAdminRequest(request, {}, async ({ requestId }) => {
    return ok(await listFlags(), { requestId });
  });
}

export async function POST(request: NextRequest) {
  return handleAdminRequest(
    request,
    { roles: ["ADMIN", "SUPER_ADMIN"], mutating: true },
    async ({ user, requestId, audit }) => {
      const input = await parseAdminBody(flagCreateSchema, request);
      return created(await createFlag(user, input, audit), { requestId });
    },
  );
}
