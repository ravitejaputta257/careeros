import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookmarkForm } from "@/features/roadmap/components/bookmark-form";
import { ProgressForm } from "@/features/roadmap/components/progress-form";
import { RoadmapResourceList } from "@/features/roadmap/components/roadmap-resource-list";
import type { RoadmapDetail } from "@/features/roadmap/types";

export function RoadmapMilestones({ roadmap }: { roadmap: RoadmapDetail }) {
  return (
    <div className="space-y-6">
      {roadmap.milestones.map((milestone, index) => (
        <Card key={milestone.id}>
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">Stage {index + 1}</Badge>
              <Badge variant={milestone.statusVariant}>{milestone.statusLabel}</Badge>
              {milestone.estimatedDays ? (
                <Badge variant="secondary">~{milestone.estimatedDays} days</Badge>
              ) : null}
            </div>
            <div>
              <CardTitle>{milestone.title}</CardTitle>
              <CardDescription>{milestone.description}</CardDescription>
            </div>
            <p className="text-xs text-muted-foreground">
              {milestone.taskCounts.completedTasks} of {milestone.taskCounts.totalTasks} tasks marked complete
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-md border border-border bg-muted/30 p-4">
              <h3 className="mb-3 text-sm font-medium">Milestone status</h3>
              <ProgressForm
                roadmapId={roadmap.id}
                targetId={milestone.id}
                kind="milestone"
                status={milestone.status}
                notes={milestone.notes}
              />
            </div>

            <ol className="space-y-5">
              {milestone.tasks.map((task) => (
                <li key={task.id} className="rounded-lg border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{task.typeLabel}</Badge>
                        <Badge variant={task.statusVariant}>{task.statusLabel}</Badge>
                        {task.isRequired ? (
                          <Badge variant="secondary">Required</Badge>
                        ) : (
                          <Badge variant="outline">Optional</Badge>
                        )}
                        {task.estimatedMinutes ? (
                          <span className="text-xs text-muted-foreground">
                            ~{task.estimatedMinutes} min
                          </span>
                        ) : null}
                      </div>
                      <h4 className="font-medium">{task.title}</h4>
                      {task.description ? (
                        <p className="text-sm text-muted-foreground">{task.description}</p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4">
                    <ProgressForm
                      roadmapId={roadmap.id}
                      targetId={task.id}
                      kind="task"
                      status={task.status}
                      notes={task.notes}
                    />
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <h5 className="text-sm font-medium">Resources and bookmarks</h5>
                      <span className="text-xs text-muted-foreground">
                        {task.resources.length} saved or curated
                      </span>
                    </div>
                    <RoadmapResourceList roadmapId={roadmap.id} resources={task.resources} />
                    <details className="rounded-md border border-dashed border-border p-3">
                      <summary className="cursor-pointer text-sm font-medium">
                        Add a private bookmark
                      </summary>
                      <div className="pt-4">
                        <p className="mb-3 text-xs text-muted-foreground">
                          Save the title, URL, type, and your own 1–5 rating. Bookmarks are private to you.
                        </p>
                        <BookmarkForm roadmapId={roadmap.id} taskId={task.id} />
                      </div>
                    </details>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
