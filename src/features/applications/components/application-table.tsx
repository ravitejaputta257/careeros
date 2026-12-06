import Link from "next/link";
import { Inbox } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  stageBadgeVariant,
} from "@/features/applications/format";
import type { ApplicationListItem } from "@/features/applications/types";

export function ApplicationTable({ applications }: { applications: ApplicationListItem[] }) {
  if (applications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border px-6 py-12 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Inbox aria-hidden="true" className="h-5 w-5" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-medium">No applications found</p>
          <p className="text-sm text-muted-foreground">
            Adjust the filters or create your first application.
          </p>
        </div>
      </div>
    );
  }

  return (
    <Card className="min-w-0">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <caption className="sr-only">Tracked job applications</caption>
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Company</th>
                <th scope="col" className="px-5 py-3 font-medium">Role</th>
                <th scope="col" className="px-5 py-3 font-medium">Stage</th>
                <th scope="col" className="px-5 py-3 font-medium">Source</th>
                <th scope="col" className="px-5 py-3 font-medium">Applied</th>
                <th scope="col" className="px-5 py-3 font-medium">Salary</th>
                <th scope="col" className="px-5 py-3 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr
                  key={application.id}
                  className="border-b border-border/70 last:border-0 hover:bg-muted/30"
                >
                  <td className="px-5 py-4 font-medium">
                    <Link
                      href={`/applications/${application.id}`}
                      className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {application.company}
                    </Link>
                    {application.archived ? (
                      <span className="ml-2 text-xs text-muted-foreground">(archived)</span>
                    ) : null}
                  </td>
                  <td className="px-5 py-4">
                    <Link
                      href={`/applications/${application.id}`}
                      className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {application.title}
                    </Link>
                    {application.location ? (
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {application.location}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-4">
                    <Badge variant={stageBadgeVariant(application.stage)}>
                      {application.stageLabel}
                    </Badge>
                  </td>
                  <td className="px-5 py-4 text-muted-foreground">{application.sourceLabel}</td>
                  <td className="px-5 py-4 text-muted-foreground tabular-nums">
                    {application.appliedLabel}
                  </td>
                  <td className="px-5 py-4 text-muted-foreground tabular-nums">
                    {application.salaryLabel ?? "—"}
                  </td>
                  <td className="px-5 py-4 text-muted-foreground tabular-nums">
                    {application.updatedLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
