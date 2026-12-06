import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { searchQueryHref } from "@/features/search/query";
import type { GlobalSearchResultList } from "@/features/search/types";

export function SearchPagination({ results }: { results: GlobalSearchResultList }) {
  const { page, totalPages, total, pageSize, query } = results;
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
      <p className="text-sm text-muted-foreground">
        Showing <span className="font-medium text-foreground tabular-nums">{start}</span>–
        <span className="font-medium text-foreground tabular-nums">{end}</span> of{" "}
        <span className="font-medium text-foreground tabular-nums">{total}</span>
      </p>

      <nav aria-label="Search result pages" className="flex items-center gap-2">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link
              href={searchQueryHref(query, { page: page - 1 })}
              aria-label="Previous search results page"
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              Previous
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled aria-label="Previous search results page">
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            Previous
          </Button>
        )}

        <span className="px-2 text-sm text-muted-foreground tabular-nums">
          Page {page} of {totalPages}
        </span>

        {page < totalPages ? (
          <Button asChild variant="outline" size="sm">
            <Link
              href={searchQueryHref(query, { page: page + 1 })}
              aria-label="Next search results page"
            >
              Next
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled aria-label="Next search results page">
            Next
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </Button>
        )}
      </nav>
    </div>
  );
}
