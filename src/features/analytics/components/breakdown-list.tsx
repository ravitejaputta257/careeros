import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardEmptyState } from "@/features/dashboard/components/dashboard-empty-state";
import { BriefcaseBusiness, Info } from "lucide-react";
import { formatPercent } from "@/features/analytics/format";
import type { AnalyticsBucket } from "@/features/analytics/types";

export function BreakdownList({
  title,
  description,
  items,
  detailLabel,
  emptyMessage,
}: {
  title: string;
  description: string;
  items: AnalyticsBucket[];
  detailLabel?: string;
  emptyMessage: string;
}) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(...items.map((item) => item.count), 0);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <DashboardEmptyState
            icon={detailLabel ? Info : BriefcaseBusiness}
            title="Nothing to break down yet"
            description={emptyMessage}
          />
        ) : (
          <ol className="space-y-4" aria-label={title}>
            {items.map((item) => (
              <li key={item.id} className="space-y-2">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium">{item.label}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {item.count} · {formatPercent(item.percent)}
                    {detailLabel && item.rate !== undefined
                      ? ` · ${detailLabel} ${formatPercent(item.rate)}`
                      : ""}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${max === 0 ? 0 : Math.round((item.count / max) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
