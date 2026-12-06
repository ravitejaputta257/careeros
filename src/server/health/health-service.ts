import { getServerEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import type { HealthReport } from "@/types/api";

export interface HealthService {
  getLiveness(): Promise<HealthReport>;
  getReadiness(): Promise<HealthReport>;
}

class CareerOsHealthService implements HealthService {
  async getLiveness(): Promise<HealthReport> {
    return {
      status: "ok",
      checks: [
        {
          name: "process",
          status: "ok",
          detail: "Process is running.",
        },
      ],
      checkedAt: new Date().toISOString(),
    };
  }

  async getReadiness(): Promise<HealthReport> {
    const checks: HealthReport["checks"] = [];
    let status: HealthReport["status"] = "ok";

    try {
      getServerEnv();
      checks.push({
        name: "environment",
        status: "ok",
        detail: "Required server environment variables are configured.",
      });
    } catch {
      status = "error";
      checks.push({
        name: "environment",
        status: "error",
        detail: "Required server environment variables are missing or invalid.",
      });
    }

    try {
      await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
      checks.push({
        name: "database",
        status: "ok",
        detail: "PostgreSQL connection is available.",
      });
    } catch {
      status = "error";
      checks.push({
        name: "database",
        status: "error",
        detail: "PostgreSQL connection is unavailable.",
      });
    }

    return {
      status,
      checks,
      checkedAt: new Date().toISOString(),
    };
  }
}

export const healthService: HealthService = new CareerOsHealthService();
