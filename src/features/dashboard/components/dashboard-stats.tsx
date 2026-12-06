import { BriefcaseBusiness, CalendarClock, Code2, Layers3, Map as MapIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { DashboardMetric, DashboardMetricId } from "@/features/dashboard/types";
import { cn } from "@/lib/utils";

const metricIcons: Record<DashboardMetricId, typeof BriefcaseBusiness> = {
  totalApplications: BriefcaseBusiness,
  activeApplications: Layers3,
  upcomingInterviews: CalendarClock,
  solvedProblems: Code2,
  completedRoadmapTasks: MapIcon,
};

const metricAccents: Record<DashboardMetricId, string> = {
  totalApplications: "text-primary",
  activeApplications: "text-success",
  upcomingInterviews: "text-warning",
  solvedProblems: "text-accent-foreground",
  completedRoadmapTasks: "text-primary",
};

export function DashboardStats({ metrics }: { metrics: DashboardMetric[] }) {
  return (
    <section aria-labelledby="overview-heading" className="space-y-3">
      <h2 id="overview-heading" className="text-sm font-medium text-muted-foreground">
        Overview
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metricIcons[metric.id];
          return (
            <Card key={metric.id} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">{metric.label}</p>
                  <p className="text-3xl font-semibold tracking-tight tabular-nums">
                    {metric.value.toLocaleString("en-GB")}
                  </p>
                </div>
                <span
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg bg-muted",
                    metricAccents[metric.id],
                  )}
                >
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">{metric.hint}</p>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
