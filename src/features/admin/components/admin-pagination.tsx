import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type AdminPaginationProps = {
  page: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
};

const LINK_CLASS =
  "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-md border border-border px-2 text-sm text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const MUTED_CLASS =
  "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-md border border-border px-2 text-sm text-muted-foreground opacity-50";

export function AdminPagination({ page, totalPages, hrefForPage }: AdminPaginationProps) {
  if (totalPages <= 1) return null;

  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  const pages: number[] = [];
  for (let current = start; current <= end; current += 1) pages.push(current);

  return (
    <nav aria-label="Admin pagination" className="flex flex-wrap items-center justify-center gap-1">
      {page > 1 ? (
        <Link href={hrefForPage(page - 1)} className={LINK_CLASS} aria-label="Go to previous page">
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          <span className="hidden sm:inline">Previous</span>
        </Link>
      ) : (
        <span className={MUTED_CLASS} aria-disabled="true">
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          <span className="hidden sm:inline">Previous</span>
        </span>
      )}

      {start > 1 ? (
        <span className="px-1 text-sm text-muted-foreground" aria-hidden="true">
          …
        </span>
      ) : null}

      {pages.map((current) => (
        <Link
          key={current}
          href={hrefForPage(current)}
          className={cn(LINK_CLASS, current === page && "border-primary bg-primary/10 text-primary")}
          aria-label={`Go to page ${current}`}
          aria-current={current === page ? "page" : undefined}
        >
          {current}
        </Link>
      ))}

      {end < totalPages ? (
        <span className="px-1 text-sm text-muted-foreground" aria-hidden="true">
          …
        </span>
      ) : null}

      {page < totalPages ? (
        <Link href={hrefForPage(page + 1)} className={LINK_CLASS} aria-label="Go to next page">
          <span className="hidden sm:inline">Next</span>
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      ) : (
        <span className={MUTED_CLASS} aria-disabled="true">
          <span className="hidden sm:inline">Next</span>
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}
