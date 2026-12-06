import type { NextRequest } from "next/server";
import {
  supportCaseCreateSchema,
  supportCaseListQuerySchema,
} from "@/features/admin/schemas";
import { created, ok } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminBody,
  parseAdminQuery,
} from "@/server/admin/admin-route-helpers";
import { createSupportCase, listSupportCases } from "@/server/admin/support-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleAdminRequest(request, {}, async ({ requestId }) => {
    const query = parseAdminQuery(supportCaseListQuerySchema, request);
    const list = await listSupportCases(query);
    return ok(list, {
      requestId,
      page: list.page,
      pageSize: list.pageSize,
      total: list.total,
      totalPages: list.totalPages,
    });
  });
}

export async function POST(request: NextRequest) {
  return handleAdminRequest(
    request,
    { roles: ["ADMIN", "SUPER_ADMIN"], mutating: true },
    async ({ user, requestId, audit }) => {
      const input = await parseAdminBody(supportCaseCreateSchema, request);
      return created(await createSupportCase(user, input, audit), { requestId });
    },
  );
}
