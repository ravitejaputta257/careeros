import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardEmptyState } from "@/features/dashboard/components/dashboard-empty-state";
import { ListChecks, Target } from "lucide-react";
import { formatPercent } from "@/features/analytics/format";
import type { AnalyticsRoadmapProgress, AnalyticsSkillProgress } from "@/features/analytics/types";

function ProgressBar({
  percent,
  label,
}: {
  percent: number;
  label: string;
}) {
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div
        className="h-full rounded-full bg-primary"
        style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
      />
    </div>
  );
}

export function SkillProgressCard({ progress }: { progress: AnalyticsSkillProgress }) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Skill progress</CardTitle>
        <CardDescription>Target-role skills saved in your profile · {progress.roleLabel}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {progress.total === 0 ? (
          <DashboardEmptyState
            icon={Target}
            title="No role skills recorded yet"
            description="Add skills to a target role and save the same skills in your profile."
          />
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium tabular-nums">
                  {progress.documented} of {progress.total} documented
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {formatPercent(progress.percent)}
                </span>
              </div>
              <ProgressBar
                percent={progress.percent}
                label={`${progress.documented} of ${progress.total} role skills documented in profile`}
              />
            </div>
            <ul className="max-h-64 space-y-2 overflow-y-auto" aria-label="Role skills">
              {progress.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate">{item.name}</span>
                  <Badge variant={item.documented ? "success" : "outline"}>
                    {item.documented ? "Documented" : "Not in profile"}
                  </Badge>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="text-xs text-muted-foreground">{progress.note}</p>
      </CardContent>
    </Card>
  );
}

export function RoadmapProgressCard({ progress }: { progress: AnalyticsRoadmapProgress }) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Roadmap progress</CardTitle>
        <CardDescription>Tasks you explicitly marked complete in started roadmaps.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {progress.items.length === 0 ? (
          <DashboardEmptyState
            icon={ListChecks}
            title="No roadmap started yet"
            description="Start a roadmap and mark tasks complete to see progress here."
          />
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium tabular-nums">
                  {progress.completedTasks} of {progress.totalTasks} tasks complete
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {formatPercent(progress.percent)}
                </span>
              </div>
              <ProgressBar
                percent={progress.percent}
                label={`${progress.completedTasks} of ${progress.totalTasks} roadmap tasks complete`}
              />
            </div>
            <ul className="max-h-64 space-y-3 overflow-y-auto" aria-label="Roadmap progress">
              {progress.items.map((item) => (
                <li key={item.id} className="space-y-2">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{item.label}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {item.completedTasks}/{item.totalTasks} · {formatPercent(item.percent)}
                    </span>
                  </div>
                  <ProgressBar
                    percent={item.percent}
                    label={`${item.completedTasks} of ${item.totalTasks} tasks complete in ${item.label}`}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="text-xs text-muted-foreground">{progress.note}</p>
      </CardContent>
    </Card>
  );
}
