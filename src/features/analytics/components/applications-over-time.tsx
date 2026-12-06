import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardEmptyState } from "@/features/dashboard/components/dashboard-empty-state";
import { Activity } from "lucide-react";
import type { AnalyticsPoint } from "@/features/analytics/types";

export function ApplicationsOverTime({
  points,
  windowLabel,
  bucket,
}: {
  points: AnalyticsPoint[];
  windowLabel: string;
  bucket: "day" | "week" | "month";
}) {
  const total = points.reduce((sum, point) => sum + point.count, 0);
  const max = Math.max(...points.map((point) => point.count), 0);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Applications over time</CardTitle>
        <CardDescription>
          {windowLabel} · grouped by {bucket}. Uses applied date when present, otherwise creation date.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <DashboardEmptyState
            icon={Activity}
            title="No applications in this selection"
            description="Save an application with this role and date range to see the trend."
          />
        ) : (
          <ol className="max-h-80 space-y-3 overflow-y-auto pr-1" aria-label="Application trend">
            {points.map((point) => (
              <li key={point.date} className="flex items-center gap-3 text-sm">
                <span className="w-28 shrink-0 truncate text-muted-foreground" title={point.label}>
                  {point.label}
                </span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${max === 0 ? 0 : Math.round((point.count / max) * 100)}%` }}
                  />
                </span>
                <span className="w-8 shrink-0 text-right font-medium tabular-nums">{point.count}</span>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
