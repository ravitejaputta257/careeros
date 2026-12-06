import { GitBranch } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardEmptyState } from "@/features/dashboard/components/dashboard-empty-state";
import type { DashboardStage } from "@/features/dashboard/types";

export function PipelineSummary({ stages }: { stages: DashboardStage[] }) {
  const populated = stages.filter((stage) => stage.count > 0);
  const max = Math.max(...populated.map((stage) => stage.count), 1);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Pipeline</CardTitle>
        <CardDescription>Active applications by stage.</CardDescription>
      </CardHeader>
      <CardContent>
        {populated.length === 0 ? (
          <DashboardEmptyState
            icon={GitBranch}
            title="Pipeline is empty"
            description="Stage breakdown appears once applications move beyond saved."
          />
        ) : (
          <ul className="space-y-3">
            {populated.map((stage) => (
              <li key={stage.stage} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium">{stage.label}</span>
                  <span className="text-muted-foreground tabular-nums">{stage.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(stage.count / max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
