import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DsaFilters } from "@/features/dsa/components/dsa-filters";
import { DsaProblemPagination, DsaProblemTable } from "@/features/dsa/components/dsa-problem-table";
import { DsaRevisionList } from "@/features/dsa/components/dsa-revision-list";
import { DsaTopicProgress } from "@/features/dsa/components/dsa-topic-progress";
import { parseDsaProblemQuery, parseDsaRevisionQuery } from "@/features/dsa/query";
import { requireUser } from "@/server/auth/session";
import {
  getDsaFilterOptions,
  listDsaProblems,
  listDsaRevisions,
} from "@/server/dsa/dsa-service";

export const metadata: Metadata = {
  title: "DSA tracker",
  description: "Track DSA problems, solve states, topic progress, and scheduled revisions.",
};

type DsaPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DsaPage({ searchParams }: DsaPageProps) {
  const user = await requireUser();
  const raw = await searchParams;
  const query = parseDsaProblemQuery(raw);
  const revisionsQuery = parseDsaRevisionQuery({ view: "DUE" });
  const timeZone = user.timezone ?? "UTC";

  const [list, filterOptions, revisions] = await Promise.all([
    listDsaProblems(user.id, query, timeZone),
    getDsaFilterOptions(),
    listDsaRevisions(user.id, revisionsQuery, timeZone),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">DSA tracker</h1>
          <p className="text-muted-foreground">
            Record problems you actually solved, tag patterns, and review them on your own schedule.
          </p>
        </div>
        <Button asChild>
          <Link href="/dsa/new">
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add problem
          </Link>
        </Button>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <DsaRevisionList initialRevisions={revisions.items} />
        <DsaTopicProgress progress={list.progress} query={query} />
      </div>

      <DsaFilters query={query} topics={filterOptions.topics} />
      <DsaProblemTable items={list.items} />
      <DsaProblemPagination list={list} />
    </div>
  );
}
