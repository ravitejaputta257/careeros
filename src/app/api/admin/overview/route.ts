import type { NextRequest } from "next/server";
import { ok } from "@/lib/http";
import { handleAdminRequest } from "@/server/admin/admin-route-helpers";
import { getAdminOverview } from "@/server/admin/admin-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleAdminRequest(request, {}, async ({ requestId }) => {
    return ok(await getAdminOverview(), { requestId });
  });
}
