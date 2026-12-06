import { analyticsQuerySchema } from "@/features/analytics/schemas";
import type { AnalyticsQueryValues } from "@/features/analytics/types";

type RawQuery = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseAnalyticsQuery(query: RawQuery): AnalyticsQueryValues {
  return analyticsQuerySchema.parse({
    range: first(query.range) || "30d",
    roleId: first(query.roleId) || "all",
  });
}

export function analyticsQueryHref(values: AnalyticsQueryValues): string {
  const params = new URLSearchParams();
  if (values.range !== "30d") params.set("range", values.range);
  if (values.roleId !== "all") params.set("roleId", values.roleId);
  const search = params.toString();
  return search ? `/analytics?${search}` : "/analytics";
}
