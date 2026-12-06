import { ANALYTICS_RANGE_LABELS } from "@/features/analytics/constants";
import type { AnalyticsRange } from "@/features/analytics/types";

const monthFormatter = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded}%`;
}

export function formatAnalyticsRange(range: AnalyticsRange): string {
  return ANALYTICS_RANGE_LABELS[range];
}

export function formatMonthKey(key: string): string {
  const parts = key.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return key;
  return monthFormatter.format(new Date(Date.UTC(year, month - 1, 1)));
}
