import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROADMAP_PROGRESS_NOTICE } from "@/features/roadmap/constants";
import type { RoadmapView } from "@/features/roadmap/types";

export function RoadmapProgressOverview({ roadmaps }: { roadmaps: RoadmapView[] }) {
  const active = roadmaps.filter((roadmap) => roadmap.status === "ACTIVE").length;
  const completed = roadmaps.filter((roadmap) => roadmap.status === "COMPLETED").length;
  const doneTasks = roadmaps.reduce((sum, roadmap) => sum + roadmap.progress.completedTasks, 0);
  const allTasks = roadmaps.reduce((sum, roadmap) => sum + roadmap.progress.totalTasks, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your roadmap progress</CardTitle>
        <CardDescription>
          A summary of the curated roadmaps available for your target roles.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md border border-border p-4">
            <p className="text-2xl font-semibold tabular-nums">{roadmaps.length}</p>
            <p className="text-xs text-muted-foreground">Curated roadmaps shown</p>
          </div>
          <div className="rounded-md border border-border p-4">
            <p className="text-2xl font-semibold tabular-nums">{active}</p>
            <p className="text-xs text-muted-foreground">Marked active</p>
          </div>
          <div className="rounded-md border border-border p-4">
            <p className="text-2xl font-semibold tabular-nums">{completed}</p>
            <p className="text-xs text-muted-foreground">Marked complete</p>
          </div>
          <div className="rounded-md border border-border p-4">
            <p className="text-2xl font-semibold tabular-nums">
              {doneTasks}/{allTasks}
            </p>
            <p className="text-xs text-muted-foreground">Tasks explicitly completed</p>
          </div>
        </div>
        <p className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground" role="note">
          {ROADMAP_PROGRESS_NOTICE}
        </p>
      </CardContent>
    </Card>
  );
}
