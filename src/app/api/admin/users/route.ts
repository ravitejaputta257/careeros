import type { NextRequest } from "next/server";
import { adminUserListQuerySchema } from "@/features/admin/schemas";
import { ok } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminQuery,
} from "@/server/admin/admin-route-helpers";
import { listAdminUsers } from "@/server/admin/admin-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleAdminRequest(request, {}, async ({ requestId }) => {
    const query = parseAdminQuery(adminUserListQuerySchema, request);
    const list = await listAdminUsers(query);
    return ok(list, {
      requestId,
      page: list.page,
      pageSize: list.pageSize,
      total: list.total,
      totalPages: list.totalPages,
    });
  });
}
