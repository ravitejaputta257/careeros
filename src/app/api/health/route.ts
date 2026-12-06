import { ok } from "@/lib/http";
import { healthService } from "@/server/health/health-service";

export async function GET() {
  const report = await healthService.getLiveness();
  return ok(report);
}
