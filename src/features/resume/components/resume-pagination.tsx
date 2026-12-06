import Link from "next/link";
import { Button } from "@/components/ui/button";
import { resumeQueryHref } from "@/features/resume/query";
import type { ResumeList } from "@/features/resume/types";

export function ResumePagination({ list }: { list: ResumeList }) {
  if (list.totalPages <= 1) return null;

  const previous = Math.max(1, list.page - 1);
  const next = Math.min(list.totalPages, list.page + 1);

  return (
    <nav aria-label="Resume pagination" className="flex items-center justify-between gap-4">
      <Button asChild variant="outline" size="sm" disabled={list.page <= 1}>
        <Link href={resumeQueryHref(list.query, { page: previous })}>Previous</Link>
      </Button>
      <p className="text-sm text-muted-foreground">
        Page {list.page} of {list.totalPages}
      </p>
      <Button asChild variant="outline" size="sm" disabled={list.page >= list.totalPages}>
        <Link href={resumeQueryHref(list.query, { page: next })}>Next</Link>
      </Button>
    </nav>
  );
}
