import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import {
  handleAdminRequest,
  validateAdminId,
} from "@/server/admin/admin-route-helpers";
import { getAdminUserDetail } from "@/server/admin/admin-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Context) {
  return handleAdminRequest(request, {}, async ({ requestId }) => {
    const { id } = await params;
    validateAdminId(id, "User ID");
    return ok(await getAdminUserDetail(id), { requestId });
  });
}
