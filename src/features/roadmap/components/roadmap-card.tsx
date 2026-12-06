import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { RoadmapView } from "@/features/roadmap/types";

export function RoadmapCard({ roadmap }: { roadmap: RoadmapView }) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{roadmap.roleLabel}</Badge>
          <Badge variant={roadmap.statusVariant}>{roadmap.statusLabel}</Badge>
        </div>
        <CardTitle>{roadmap.roleLabel} roadmap</CardTitle>
        <CardDescription>{roadmap.description}</CardDescription>
      </CardHeader>
      <CardContent className="mt-auto space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {roadmap.progress.completedTasks} of {roadmap.progress.totalTasks} tasks complete
            </span>
            <span className="tabular-nums">{roadmap.progress.progressPercent}%</span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label={`${roadmap.roleLabel} roadmap progress`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={roadmap.progress.progressPercent}
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${roadmap.progress.progressPercent}%` }}
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-md border border-border p-2">
            <p className="font-semibold tabular-nums">{roadmap.progress.inProgressTasks}</p>
            <p className="text-muted-foreground">In progress</p>
          </div>
          <div className="rounded-md border border-border p-2">
            <p className="font-semibold tabular-nums">{roadmap.progress.blockedTasks}</p>
            <p className="text-muted-foreground">Blocked</p>
          </div>
          <div className="rounded-md border border-border p-2">
            <p className="font-semibold tabular-nums">{roadmap.progress.skippedTasks}</p>
            <p className="text-muted-foreground">Skipped</p>
          </div>
        </div>
        <Button asChild className="w-full">
          <Link href={`/roadmap/${roadmap.id}`}>
            {roadmap.status === "NOT_STARTED" ? "View roadmap" : "Continue roadmap"}
            <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
