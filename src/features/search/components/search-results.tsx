import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { HighlightedText } from "@/features/search/components/highlighted-text";
import type { SearchTypeValue } from "@/features/search/constants";
import type { GlobalSearchResultList } from "@/features/search/types";

const TYPE_VARIANTS: Record<
  SearchTypeValue,
  "default" | "secondary" | "success" | "outline" | "warning"
> = {
  APPLICATION: "default",
  RESUME: "secondary",
  NOTE: "success",
  ROADMAP: "outline",
  DSA_PROBLEM: "warning",
};

export function SearchResults({ results }: { results: GlobalSearchResultList }) {
  if (results.items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="font-medium">No matching records.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a shorter term, another record type, or check the spelling.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <ul className="space-y-3" aria-label="Search results">
      {results.items.map((result) => (
        <li key={result.id}>
          <Card className="transition-colors hover:bg-muted/20">
            <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={TYPE_VARIANTS[result.type]}>{result.typeLabel}</Badge>
                  <span className="text-xs text-muted-foreground">
                    Updated {result.updatedLabel}
                  </span>
                </div>

                <h2 className="text-base font-semibold tracking-tight">
                  <Link
                    href={result.href}
                    className="underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <HighlightedText text={result.title} query={results.query.q} />
                  </Link>
                </h2>

                <p className="text-sm text-muted-foreground">
                  <HighlightedText text={result.subtitle} query={results.query.q} />
                </p>

                {result.snippet ? (
                  <p className="line-clamp-2 break-words text-sm text-muted-foreground">
                    <HighlightedText text={result.snippet} query={results.query.q} />
                  </p>
                ) : null}
              </div>

              <Button asChild variant="ghost" size="sm" className="shrink-0">
                <Link href={result.href} aria-label={`Open ${result.title}`}>
                  Open
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
