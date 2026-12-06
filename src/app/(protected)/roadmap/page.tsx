import type { Metadata } from "next";
import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { parseRoadmapQuery } from "@/features/roadmap/query";
import {
  ROADMAP_READINESS_NOTICE,
  ROADMAP_ROLE_LABELS,
} from "@/features/roadmap/constants";
import { RoadmapCard } from "@/features/roadmap/components/roadmap-card";
import { RoadmapFilters } from "@/features/roadmap/components/roadmap-filters";
import { RoadmapProgressOverview } from "@/features/roadmap/components/roadmap-progress-overview";
import { requireUser } from "@/server/auth/session";
import { listRoadmaps } from "@/server/roadmap/roadmap-service";

export const metadata: Metadata = {
  title: "Learning roadmap",
  description: "Choose a target role and follow a staged, explicit learning roadmap.",
};

type RoadmapPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function RoadmapPage({ searchParams }: RoadmapPageProps) {
  const user = await requireUser();
  const query = parseRoadmapQuery(await searchParams);
  const list = await listRoadmaps(user.id, query, user.timezone ?? "UTC");

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Learning roadmap</h1>
          <p className="text-muted-foreground">
            Select a target role and work through staged milestones. You decide what is in progress, blocked, skipped, or complete.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/target-roles">
            <Compass aria-hidden="true" className="h-4 w-4" />
            Review target roles
          </Link>
        </Button>
      </header>

      <Card>
        <CardContent className="p-4 text-sm text-muted-foreground" role="note">
          {ROADMAP_READINESS_NOTICE}
        </CardContent>
      </Card>

      <RoadmapFilters role={list.role} />
      <RoadmapProgressOverview roadmaps={list.items} />

      {list.items.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No curated roadmap is available for {ROADMAP_ROLE_LABELS[list.role === "ALL" ? "frontend-engineer" : list.role]}. Choose another role or clear the filter.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {list.items.map((roadmap) => (
            <RoadmapCard key={roadmap.id} roadmap={roadmap} />
          ))}
        </div>
      )}
    </div>
  );
}
