import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { dsaProblemQueryHref } from "@/features/dsa/query";
import type { DsaProblemListWithProgress } from "@/features/dsa/types";

export function DsaProblemTable({ items }: { items: DsaProblemListWithProgress["items"] }) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="font-medium">No DSA problems match this view.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add a problem or clear the filters to see your full practice list.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <caption className="sr-only">Your tracked DSA problems</caption>
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Problem</th>
              <th scope="col" className="px-4 py-3 font-medium">Platform</th>
              <th scope="col" className="px-4 py-3 font-medium">Difficulty</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">Topics</th>
              <th scope="col" className="px-4 py-3 font-medium">Next review</th>
              <th scope="col" className="px-4 py-3 font-medium">Updated</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Open</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-muted/30">
                <td className="px-4 py-3">
                  <Link
                    href={`/dsa/${item.id}`}
                    className="font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.externalId ? `ID ${item.externalId}` : item.pattern || "No pattern set"}
                  </p>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{item.platformLabel}</td>
                <td className="px-4 py-3">
                  <Badge variant={item.difficultyVariant}>{item.difficultyLabel}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={item.statusVariant}>{item.statusLabel}</Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {item.topics.length > 0 ? item.topics.map((topic) => topic.name).join(", ") : "—"}
                </td>
                <td className="px-4 py-3 text-muted-foreground tabular-nums">
                  {item.nextReviewLabel ?? "—"}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{item.updatedLabel}</td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/dsa/${item.id}`}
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
    </div>
  );
}

export function DsaProblemPagination({ list }: { list: DsaProblemListWithProgress }) {
  if (list.totalPages <= 1) return null;
  return (
    <nav className="flex items-center justify-between gap-3" aria-label="DSA problem pages">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={list.page <= 1}
        asChild={list.page > 1}
      >
        {list.page > 1 ? (
          <Link href={dsaProblemQueryHref(list.query, { page: list.page - 1 })}>Previous</Link>
        ) : (
          <span>Previous</span>
        )}
      </Button>
      <span className="text-xs text-muted-foreground">
        Page {list.page} of {list.totalPages} · {list.total} problems
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={list.page >= list.totalPages}
        asChild={list.page < list.totalPages}
      >
        {list.page < list.totalPages ? (
          <Link href={dsaProblemQueryHref(list.query, { page: list.page + 1 })}>Next</Link>
        ) : (
          <span>Next</span>
        )}
      </Button>
    </nav>
  );
}
