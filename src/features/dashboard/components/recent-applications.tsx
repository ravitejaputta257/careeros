import Link from "next/link";
import { Inbox } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardEmptyState } from "@/features/dashboard/components/dashboard-empty-state";
import type { RecentApplication } from "@/features/dashboard/types";

type StageVariant = NonNullable<BadgeProps["variant"]>;

const stageVariants: Record<string, StageVariant> = {
  SAVED: "secondary",
  APPLIED: "default",
  SCREENING: "default",
  ASSESSMENT: "warning",
  INTERVIEW: "warning",
  OFFER: "success",
  REJECTED: "destructive",
  WITHDRAWN: "outline",
  CLOSED: "outline",
};

export function RecentApplications({ applications }: { applications: RecentApplication[] }) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Recent applications</CardTitle>
        <CardDescription>The five applications updated most recently.</CardDescription>
      </CardHeader>
      <CardContent>
        {applications.length === 0 ? (
          <DashboardEmptyState
            icon={Inbox}
            title="No applications yet"
            description="Applications you track will appear here once your workspace has data."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Recently updated job applications</caption>
              <thead className="text-xs uppercase tracking-wide text-muted-foreground">
                <tr className="border-b border-border">
                  <th scope="col" className="pb-3 pr-4 font-medium">
                    Company
                  </th>
                  <th scope="col" className="pb-3 pr-4 font-medium">
                    Role
                  </th>
                  <th scope="col" className="pb-3 pr-4 font-medium">
                    Stage
                  </th>
                  <th scope="col" className="pb-3 pr-4 font-medium">
                    Applied
                  </th>
                  <th scope="col" className="pb-3 font-medium">
                    Updated
                  </th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application.id} className="border-b border-border/70 last:border-0">
                    <td className="py-3 pr-4 font-medium">
                      <Link
                        href={`/applications/${application.id}`}
                        className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {application.company}
                      </Link>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{application.title}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={stageVariants[application.stage] ?? "secondary"}>
                        {application.stageLabel}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground tabular-nums">
                      {application.appliedLabel}
                    </td>
                    <td className="py-3 text-muted-foreground tabular-nums">
                      {application.updatedLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
