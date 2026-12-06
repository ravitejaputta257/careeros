import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { questionSetQueryHref } from "@/features/interview/query";
import type { QuestionSetList } from "@/features/interview/types";

export function QuestionSetTable({ items }: { items: QuestionSetList["items"] }) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="font-medium">No question sets match this view.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different role, topic, or difficulty, or start a session from a custom prompt.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <table className="w-full text-sm">
        <caption className="sr-only">Curated interview question sets</caption>
        <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Question set</th>
            <th scope="col" className="px-4 py-3 font-medium">Role</th>
            <th scope="col" className="px-4 py-3 font-medium">Focus</th>
            <th scope="col" className="px-4 py-3 font-medium">Difficulty mix</th>
            <th scope="col" className="px-4 py-3 font-medium">Updated</th>
            <th scope="col" className="px-4 py-3 text-right font-medium">Open</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-muted/30">
              <td className="px-4 py-3">
                <Link
                  href={`/interviews/sets/${item.id}`}
                  className="font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.name}
                </Link>
                <p className="mt-1 text-xs text-muted-foreground">{item.questionCount} questions</p>
              </td>
              <td className="px-4 py-3">
                <Badge variant="outline">{item.roleLabel}</Badge>
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {item.topics.length > 0 ? item.topics.slice(0, 2).join(" · ") : item.category}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  <Badge variant="success">{item.easyCount} easy</Badge>
                  <Badge variant="warning">{item.mediumCount} medium</Badge>
                  <Badge variant="destructive">{item.hardCount} hard</Badge>
                </div>
              </td>
              <td className="px-4 py-3 text-muted-foreground">{item.updatedLabel}</td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/interviews/sets/${item.id}`}
                  aria-label={`Open ${item.name}`}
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

export function QuestionSetPagination({ list }: { list: QuestionSetList }) {
  if (list.totalPages <= 1) return null;
  return (
    <nav className="flex items-center justify-between gap-3" aria-label="Question set pages">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={list.page <= 1}
        asChild={list.page > 1}
      >
        {list.page > 1 ? (
          <Link href={questionSetQueryHref(list.query, { page: list.page - 1 })}>Previous</Link>
        ) : (
          <span>Previous</span>
        )}
      </Button>
      <span className="text-xs text-muted-foreground">
        Page {list.page} of {list.totalPages} · {list.total} sets
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={list.page >= list.totalPages}
        asChild={list.page < list.totalPages}
      >
        {list.page < list.totalPages ? (
          <Link href={questionSetQueryHref(list.query, { page: list.page + 1 })}>Next</Link>
        ) : (
          <span>Next</span>
        )}
      </Button>
    </nav>
  );
}
