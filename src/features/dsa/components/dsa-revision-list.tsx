"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, SkipForward } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { setDsaRevisionStatusAction } from "@/features/dsa/dsa-actions";
import type { DsaRevisionView } from "@/features/dsa/types";

export function DsaRevisionList({ initialRevisions }: { initialRevisions: DsaRevisionView[] }) {
  const router = useRouter();
  const [revisions, setRevisions] = useState(initialRevisions);
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function update(id: string, status: "COMPLETED" | "SKIPPED") {
    setPendingId(id);
    const result = await setDsaRevisionStatusAction(id, { status });
    setPendingId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setRevisions((current) => current.filter((revision) => revision.id !== id));
    toast.success(status === "COMPLETED" ? "Revision completed." : "Revision skipped.");
    router.refresh();
  }

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Due revisions</CardTitle>
        <CardDescription>Scheduled DSA reviews that are due now or overdue.</CardDescription>
      </CardHeader>
      <CardContent>
        {revisions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No DSA revisions are due. Add a next review date on a problem to schedule one.
          </p>
        ) : (
          <ul className="space-y-3">
            {revisions.map((revision) => (
              <li
                key={revision.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border/70 p-3"
              >
                <div className="min-w-0 space-y-1">
                  <Link
                    href={`/dsa/${revision.problemId}`}
                    className="rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {revision.title}
                  </Link>
                  <div className="flex flex-wrap items-center gap-2">
                    <time dateTime={revision.dueAtIso} className="text-xs text-muted-foreground tabular-nums">
                      Due {revision.dueLabel}
                    </time>
                    {revision.overdue ? <Badge variant="destructive">Overdue</Badge> : null}
                  </div>
                </div>
                <div className="flex gap-2" role="group" aria-label={`Actions for ${revision.title}`}>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={pendingId === revision.id}
                    onClick={() => update(revision.id, "COMPLETED")}
                  >
                    <Check aria-hidden="true" className="h-4 w-4" />
                    Done
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={pendingId === revision.id}
                    onClick={() => update(revision.id, "SKIPPED")}
                  >
                    <SkipForward aria-hidden="true" className="h-4 w-4" />
                    Skip
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
