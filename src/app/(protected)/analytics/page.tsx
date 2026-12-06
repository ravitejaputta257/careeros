import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AnalyticsFilters } from "@/features/analytics/components/analytics-filters";
import { AnalyticsSummary } from "@/features/analytics/components/analytics-summary";
import { ApplicationsOverTime } from "@/features/analytics/components/applications-over-time";
import { BreakdownList } from "@/features/analytics/components/breakdown-list";
import { RoadmapProgressCard, SkillProgressCard } from "@/features/analytics/components/progress-cards";
import { ResponseRateCard } from "@/features/analytics/components/response-rate-card";
import { ANALYTICS_NOTICE } from "@/features/analytics/constants";
import { parseAnalyticsQuery } from "@/features/analytics/query";
import { NextActions } from "@/features/dashboard/components/next-actions";
import { formatDateTime } from "@/lib/date";
import { requireUser } from "@/server/auth/session";
import { getAnalyticsSnapshot } from "@/server/analytics/analytics-service";

export const metadata: Metadata = {
  title: "Analytics",
  description: "Live, honest metrics from your tracked job-search work.",
};

type AnalyticsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AnalyticsPage({ searchParams }: AnalyticsPageProps) {
  const user = await requireUser();
  const timeZone = user.timezone ?? "UTC";
  const query = parseAnalyticsQuery(await searchParams);
  const snapshot = await getAnalyticsSnapshot(user.id, query, timeZone);
  const selectionLabel = `${snapshot.filters.rangeLabel} · ${snapshot.filters.roleLabel}`;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={snapshot.workspace ? "default" : "outline"}>
              {snapshot.workspace?.name ?? "No active workspace"}
            </Badge>
            <Badge variant="secondary">{selectionLabel}</Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Analytics</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            A transparent view of applications, responses, skills, roadmap work, and upcoming actions.
          </p>
        </div>
        <p className="text-xs text-muted-foreground sm:text-right">
          Updated {formatDateTime(snapshot.generatedAt, timeZone)}
        </p>
      </header>

      <p className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        {ANALYTICS_NOTICE}
      </p>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filters</CardTitle>
          <CardDescription>
            Date range applies to application metrics. The role filter also applies to role skills and linked actions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AnalyticsFilters values={query} roles={snapshot.roles} />
        </CardContent>
      </Card>

      <AnalyticsSummary snapshot={snapshot} />

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <ApplicationsOverTime
          points={snapshot.applicationsOverTime}
          windowLabel={snapshot.filters.rangeLabel}
          bucket={snapshot.window.bucket}
        />
        <ResponseRateCard response={snapshot.response} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <BreakdownList
          title="Stage distribution"
          description={`Current application stages in this selection · ${snapshot.summary.applications} applications`}
          items={snapshot.stageDistribution}
          emptyMessage="Save an application in this role and date range to see stage counts."
        />
        <BreakdownList
          title="Source effectiveness"
          description="Application counts and response rate by source in this selection."
          items={snapshot.sourceEffectiveness}
          detailLabel="response"
          emptyMessage="Save an application in this role and date range to compare sources."
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SkillProgressCard progress={snapshot.skillProgress} />
        <RoadmapProgressCard progress={snapshot.roadmapProgress} />
      </div>

      <div className="space-y-3">
        <NextActions actions={snapshot.upcomingActions} />
        <p className="text-xs text-muted-foreground">
          Upcoming actions show current scheduled work. The historical date range does not filter them;
          a specific role filter keeps only actions linked to that target role.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">How these numbers are calculated</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            {snapshot.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
