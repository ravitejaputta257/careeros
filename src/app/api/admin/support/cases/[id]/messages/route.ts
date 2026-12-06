import type { NextRequest } from "next/server";
import { supportMessageSchema } from "@/features/admin/schemas";
import { created } from "@/lib/http";
import {
  handleAdminRequest,
  parseAdminBody,
  validateAdminId,
} from "@/server/admin/admin-route-helpers";
import { addSupportMessage } from "@/server/admin/support-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  return handleAdminRequest(
    request,
    { mutating: true },
    async ({ user, requestId, audit }) => {
      const { id } = await params;
      validateAdminId(id, "Case ID");
      const input = await parseAdminBody(supportMessageSchema, request);
      return created(await addSupportMessage(user, id, input, audit), { requestId });
    },
  );
}
