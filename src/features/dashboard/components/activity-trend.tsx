import { Activity } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardEmptyState } from "@/features/dashboard/components/dashboard-empty-state";
import type { ActivityPoint } from "@/features/dashboard/types";

export function ActivityTrend({
  points,
  total,
}: {
  points: ActivityPoint[];
  total: number;
}) {
  const max = Math.max(...points.map((point) => point.count), 0);
  const average = points.length === 0 ? 0 : Math.round((total / points.length) * 10) / 10;

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle>Activity trend</CardTitle>
          <CardDescription>Recorded activity across the last 14 days.</CardDescription>
        </div>
        <div className="text-right">
          <p className="text-2xl font-semibold tabular-nums">{total}</p>
          <p className="text-xs text-muted-foreground">{average}/day average</p>
        </div>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <DashboardEmptyState
            icon={Activity}
            title="No activity recorded"
            description="Daily activity will appear here as workspace modules are used."
          />
        ) : (
          <div className="space-y-3">
            <div className="flex h-36 items-end gap-1.5" aria-hidden="true">
              {points.map((point) => (
                <div
                  key={point.date}
                  className="group relative flex h-full flex-1 items-end"
                  title={`${point.label}: ${point.count}`}
                >
                  <div
                    className="w-full rounded-t bg-primary/80 transition-colors group-hover:bg-primary"
                    style={{ height: `${Math.max(point.count === 0 ? 2 : 8, (point.count / max) * 100)}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{points[0]?.label}</span>
              <span>{points[points.length - 1]?.label}</span>
            </div>
            <table className="sr-only">
              <caption>Daily activity over the last 14 days</caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Activity count</th>
                </tr>
              </thead>
              <tbody>
                {points.map((point) => (
                  <tr key={point.date}>
                    <th scope="row">{point.label}</th>
                    <td>{point.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
