import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoverLetterFilters } from "@/features/cover-letter/components/cover-letter-filters";
import { CoverLetterPagination, CoverLetterTable } from "@/features/cover-letter/components/cover-letter-list";
import { parseCoverLetterQuery } from "@/features/cover-letter/query";
import { requireUser } from "@/server/auth/session";
import { listCoverLetters } from "@/server/cover-letter/cover-letter-service";

export const metadata: Metadata = {
  title: "Cover letters",
  description: "Grounded, editable cover letter drafts with claim traceability.",
};

type CoverLettersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CoverLettersPage({ searchParams }: CoverLettersPageProps) {
  const user = await requireUser();
  const query = parseCoverLetterQuery(await searchParams);
  const list = await listCoverLetters(user.id, query, user.timezone ?? "UTC");

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Cover letters</h1>
          <p className="text-muted-foreground">
            Draft from your saved resume and role facts. Review every claim before copying or exporting.
          </p>
        </div>
        <Button asChild>
          <Link href="/cover-letters/new">
            <Plus aria-hidden="true" className="h-4 w-4" />
            New draft
          </Link>
        </Button>
      </header>

      <CoverLetterFilters query={query} />
      <CoverLetterTable items={list.items} />
      <CoverLetterPagination list={list} />
    </div>
  );
}
