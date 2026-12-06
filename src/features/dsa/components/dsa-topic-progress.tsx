import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { dsaProblemQueryHref } from "@/features/dsa/query";
import type { DsaProblemListQueryValues } from "@/features/dsa/schemas";
import type { DsaTopicProgress } from "@/features/dsa/types";

export function DsaTopicProgress({
  progress,
  query,
}: {
  progress: DsaTopicProgress[];
  query: DsaProblemListQueryValues;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Topic progress</CardTitle>
        <CardDescription>
          Solved or mastered problems from the states you entered. No solves are inferred.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {progress.length === 0 ? (
          <p className="text-sm text-muted-foreground">No curated topics are available yet.</p>
        ) : (
          <ul className="space-y-4">
            {progress.map((item) => (
              <li key={item.topicKey} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <Link
                    href={dsaProblemQueryHref(query, { topic: item.topicKey, page: 1 })}
                    className="rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.topicName}
                  </Link>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {item.solvedCount}/{item.total} solved · {item.progressPercent}%
                  </span>
                </div>
                <div
                  className="h-2 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-label={`${item.topicName} solved progress`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={item.progressPercent}
                >
                  <div className="h-full rounded-full bg-primary" style={{ width: `${item.progressPercent}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {item.counts.NOT_STARTED} not started · {item.counts.ATTEMPTED} attempted ·{" "}
                  {item.counts.REVISIT} to revisit
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
