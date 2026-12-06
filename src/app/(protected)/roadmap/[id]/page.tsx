import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RoadmapMilestones } from "@/features/roadmap/components/roadmap-milestones";
import { RoadmapStatusForm } from "@/features/roadmap/components/roadmap-status-form";
import {
  ROADMAP_PROGRESS_NOTICE,
  ROADMAP_READINESS_NOTICE,
} from "@/features/roadmap/constants";
import { NotFoundError } from "@/lib/errors";
import { requireUser } from "@/server/auth/session";
import { getRoadmapDetail } from "@/server/roadmap/roadmap-service";

export const metadata: Metadata = {
  title: "Roadmap detail",
  description: "Work through staged milestones, tasks, and private resource bookmarks.",
};

type RoadmapDetailPageProps = { params: Promise<{ id: string }> };

export default async function RoadmapDetailPage({ params }: RoadmapDetailPageProps) {
  const { id } = await params;
  const user = await requireUser();

  let roadmap;
  try {
    roadmap = await getRoadmapDetail(user.id, id, user.timezone ?? "UTC");
  } catch (error) {
    if (!(error instanceof NotFoundError)) throw error;
  }
  if (!roadmap) notFound();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/roadmap">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to learning roadmap
          </Link>
        </Button>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{roadmap.roleLabel}</Badge>
            <Badge variant={roadmap.statusVariant}>{roadmap.statusLabel}</Badge>
            <Badge variant="secondary">Curated</Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {roadmap.roleLabel} roadmap
          </h1>
          <p className="text-muted-foreground">{roadmap.description}</p>
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>
              {roadmap.progress.completedTasks} of {roadmap.progress.totalTasks} tasks complete
            </span>
            <span aria-hidden="true">·</span>
            <span>{roadmap.progress.progressPercent}% readiness progress</span>
            {roadmap.startedLabel ? <span>Started {roadmap.startedLabel}</span> : null}
            {roadmap.completedLabel ? <span>Completed {roadmap.completedLabel}</span> : null}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Roadmap status</CardTitle>
          </CardHeader>
          <CardContent>
            <RoadmapStatusForm roadmapId={roadmap.id} status={roadmap.status} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3 p-6 text-sm text-muted-foreground" role="note">
            <p>{ROADMAP_READINESS_NOTICE}</p>
            <p>{ROADMAP_PROGRESS_NOTICE}</p>
          </CardContent>
        </Card>
      </div>

      <RoadmapMilestones roadmap={roadmap} />
    </div>
  );
}
