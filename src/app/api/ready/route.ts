import { NextResponse } from "next/server";
import { createRequestId } from "@/lib/request-id";
import { healthService } from "@/server/health/health-service";

export async function GET() {
  const report = await healthService.getReadiness();

  return NextResponse.json(
    {
      data: report,
      meta: {
        requestId: createRequestId(),
      },
    },
    {
      status: report.status === "ok" ? 200 : 503,
    },
  );
}
