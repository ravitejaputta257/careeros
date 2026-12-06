import type { NextRequest } from "next/server";
import { impersonationRequestSchema } from "@/features/admin/schemas";
import { created, ok } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminBody,
} from "@/server/admin/admin-route-helpers";
import {
  listImpersonationRequests,
  requestImpersonation,
} from "@/server/admin/impersonation-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleAdminRequest(request, {}, async ({ requestId }) => {
    return ok(await listImpersonationRequests(), { requestId });
  });
}

export async function POST(request: NextRequest) {
  return handleAdminRequest(
    request,
    { roles: ["ADMIN", "SUPER_ADMIN"], mutating: true },
    async ({ user, requestId, audit }) => {
      const input = await parseAdminBody(impersonationRequestSchema, request);
      return created(await requestImpersonation(user, input, audit), { requestId });
    },
  );
}
