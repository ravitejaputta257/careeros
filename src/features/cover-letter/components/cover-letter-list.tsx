import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { coverLetterQueryHref } from "@/features/cover-letter/query";
import type { CoverLetterList } from "@/features/cover-letter/types";

export function CoverLetterTable({ items }: { items: CoverLetterList["items"] }) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="font-medium">No cover letters match this view.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate a grounded draft from a resume version, then review it before copying or exporting.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <table className="w-full text-sm">
        <caption className="sr-only">Your cover letters</caption>
        <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Draft</th>
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
            <th scope="col" className="px-4 py-3 font-medium">Versions</th>
            <th scope="col" className="px-4 py-3 font-medium">To complete</th>
            <th scope="col" className="px-4 py-3 font-medium">Updated</th>
            <th scope="col" className="px-4 py-3 text-right font-medium">Open</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-muted/30">
              <td className="px-4 py-3">
                <Link
                  href={`/cover-letters/${item.id}`}
                  className="font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.title}
                </Link>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.companyName || item.applicationTitle || item.jobTitle || item.toneLabel}
                </p>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  <Badge variant={item.statusVariant}>{item.statusLabel}</Badge>
                  <Badge variant="outline">{item.lengthLabel}</Badge>
                </div>
              </td>
              <td className="px-4 py-3 text-muted-foreground">{item.versionCount}</td>
              <td className="px-4 py-3 text-muted-foreground">{item.placeholderCount}</td>
              <td className="px-4 py-3 text-muted-foreground">{item.updatedLabel}</td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/cover-letters/${item.id}`}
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

export function CoverLetterPagination({ list }: { list: CoverLetterList }) {
  if (list.totalPages <= 1) return null;
  return (
    <nav className="flex items-center justify-between gap-3" aria-label="Cover letter pages">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={list.page <= 1}
        asChild={list.page > 1}
      >
        {list.page > 1 ? (
          <Link href={coverLetterQueryHref(list.query, { page: list.page - 1 })}>Previous</Link>
        ) : (
          <span>Previous</span>
        )}
      </Button>
      <span className="text-xs text-muted-foreground">
        Page {list.page} of {list.totalPages} · {list.total} drafts
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={list.page >= list.totalPages}
        asChild={list.page < list.totalPages}
      >
        {list.page < list.totalPages ? (
          <Link href={coverLetterQueryHref(list.query, { page: list.page + 1 })}>Next</Link>
        ) : (
          <span>Next</span>
        )}
      </Button>
    </nav>
  );
}
