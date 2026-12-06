import Link from "next/link";
import { CalendarDays, ListChecks, Mic2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardEmptyState } from "@/features/dashboard/components/dashboard-empty-state";
import type { DashboardAction, DashboardActionKind } from "@/features/dashboard/types";

const actionIcons = {
  interview: Mic2,
  calendar: CalendarDays,
  revision: ListChecks,
} satisfies Record<DashboardActionKind, typeof CalendarDays>;

const actionLabels: Record<DashboardActionKind, string> = {
  interview: "Interview",
  calendar: "Calendar",
  revision: "Revision",
};

export function NextActions({ actions }: { actions: DashboardAction[] }) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Next actions</CardTitle>
        <CardDescription>Upcoming interviews, events, and revisions.</CardDescription>
      </CardHeader>
      <CardContent>
        {actions.length === 0 ? (
          <DashboardEmptyState
            icon={ListChecks}
            title="Nothing scheduled"
            description="Scheduled interviews, calendar events, and revisions will show here."
          />
        ) : (
          <ul className="space-y-3">
            {actions.map((action) => {
              const Icon = actionIcons[action.kind];
              return (
                <li
                  key={action.id}
                  className="flex items-start gap-3 rounded-lg border border-border/70 p-3"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      {action.href ? (
                        <Link
                          href={action.href}
                          className="truncate rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {action.title}
                        </Link>
                      ) : (
                        <p className="truncate text-sm font-medium">{action.title}</p>
                      )}
                      <time
                        dateTime={action.dueAt}
                        className="shrink-0 text-xs text-muted-foreground tabular-nums"
                      >
                        {action.dueLabel}
                      </time>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {actionLabels[action.kind]} · {action.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
