import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { sessionQueryHref } from "@/features/interview/query";
import type { InterviewSessionList } from "@/features/interview/types";

export function SessionTable({ items }: { items: InterviewSessionList["items"] }) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="font-medium">No practice sessions match this view.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Start a session from a curated question set or a custom prompt.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <table className="w-full text-sm">
        <caption className="sr-only">Your interview practice sessions</caption>
        <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Session</th>
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
            <th scope="col" className="px-4 py-3 font-medium">Mode</th>
            <th scope="col" className="px-4 py-3 font-medium">Answers</th>
            <th scope="col" className="px-4 py-3 font-medium">Updated</th>
            <th scope="col" className="px-4 py-3 text-right font-medium">Open</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-muted/30">
              <td className="px-4 py-3">
                <Link
                  href={`/interviews/sessions/${item.id}`}
                  className="font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.title}
                </Link>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.applicationTitle ?? item.questionSetName ?? "Custom practice"}
                </p>
              </td>
              <td className="px-4 py-3">
                <Badge variant={item.statusVariant}>{item.statusLabel}</Badge>
              </td>
              <td className="px-4 py-3 text-muted-foreground">{item.modeLabel}</td>
              <td className="px-4 py-3 text-muted-foreground">
                {item.answeredCount}/{item.questionCount} saved · {item.assessedCount} assessed
              </td>
              <td className="px-4 py-3 text-muted-foreground">{item.updatedLabel}</td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/interviews/sessions/${item.id}`}
                  aria-label={`Open ${item.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SessionPagination({ list }: { list: InterviewSessionList }) {
  if (list.totalPages <= 1) return null;
  return (
    <nav className="flex items-center justify-between gap-3" aria-label="Practice session pages">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={list.page <= 1}
        asChild={list.page > 1}
      >
        {list.page > 1 ? (
          <Link href={sessionQueryHref(list.query, { page: list.page - 1 })}>Previous</Link>
        ) : (
          <span>Previous</span>
        )}
      </Button>
      <span className="text-xs text-muted-foreground">
        Page {list.page} of {list.totalPages} · {list.total} sessions
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={list.page >= list.totalPages}
        asChild={list.page < list.totalPages}
      >
        {list.page < list.totalPages ? (
          <Link href={sessionQueryHref(list.query, { page: list.page + 1 })}>Next</Link>
        ) : (
          <span>Next</span>
        )}
      </Button>
    </nav>
  );
}
