import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ActivityTrend } from "@/features/dashboard/components/activity-trend";
import { DashboardStats } from "@/features/dashboard/components/dashboard-stats";
import { NextActions } from "@/features/dashboard/components/next-actions";
import { PipelineSummary } from "@/features/dashboard/components/pipeline-summary";
import { RecentApplications } from "@/features/dashboard/components/recent-applications";
import { formatDateTime } from "@/features/dashboard/format";
import { requireUser } from "@/server/auth/session";
import { getDashboardSnapshot } from "@/server/dashboard/dashboard-service";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your CareerOS workspace overview.",
};

export default async function DashboardPage() {
  const user = await requireUser();
  const timeZone = user.timezone ?? "UTC";
  const snapshot = await getDashboardSnapshot(user.id, timeZone);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={snapshot.workspace ? "default" : "outline"}>
              {snapshot.workspace?.name ?? "No active workspace"}
            </Badge>
            {snapshot.workspace ? (
              <Badge variant="secondary">{snapshot.workspace.typeLabel}</Badge>
            ) : null}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Welcome back, {user.name || "there"}.
          </h1>
          <p className="text-muted-foreground">
            A live view of your applications, preparation, and scheduled work.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <p className="text-xs text-muted-foreground sm:text-right">
            Updated {formatDateTime(snapshot.generatedAt, timeZone)}
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/analytics">View analytics</Link>
          </Button>
        </div>
      </header>

      <DashboardStats metrics={snapshot.metrics} />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <RecentApplications applications={snapshot.recentApplications} />
        <NextActions actions={snapshot.nextActions} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ActivityTrend points={snapshot.activity} total={snapshot.activityTotal} />
        <PipelineSummary stages={snapshot.pipeline} />
      </div>
    </div>
  );
}
