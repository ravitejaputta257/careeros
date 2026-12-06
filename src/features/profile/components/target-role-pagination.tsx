import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { targetRoleHref } from "@/features/profile/query";
import type { TargetRoleList } from "@/features/profile/types";

export function TargetRolePagination({ list }: { list: TargetRoleList }) {
  const { page, totalPages, total, query } = list;
  const start = total === 0 ? 0 : (page - 1) * list.pageSize + 1;
  const end = Math.min(page * list.pageSize, total);

  return (
    <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
      <p className="text-sm text-muted-foreground">
        Showing <span className="font-medium text-foreground tabular-nums">{start}</span>–
        <span className="font-medium text-foreground tabular-nums">{end}</span> of{" "}
        <span className="font-medium text-foreground tabular-nums">{total}</span>
      </p>
      <nav aria-label="Target role pages" className="flex items-center gap-2">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={targetRoleHref(query, { page: page - 1 })} aria-label="Previous page">
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              Previous
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled aria-label="Previous page">
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            Previous
          </Button>
        )}

        <span className="px-2 text-sm text-muted-foreground tabular-nums">
          Page {page} of {totalPages}
        </span>

        {page < totalPages ? (
          <Button asChild variant="outline" size="sm">
            <Link href={targetRoleHref(query, { page: page + 1 })} aria-label="Next page">
              Next
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled aria-label="Next page">
            Next
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </Button>
        )}
      </nav>
    </div>
  );
}
