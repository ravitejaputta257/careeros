import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuestionSetFilters } from "@/features/interview/components/question-set-filters";
import {
  QuestionSetPagination,
  QuestionSetTable,
} from "@/features/interview/components/question-set-table";
import { parseQuestionSetQuery } from "@/features/interview/query";
import { requireUser } from "@/server/auth/session";
import {
  listInterviewFilterOptions,
  listQuestionSets,
} from "@/server/interview/interview-service";

export const metadata: Metadata = {
  title: "Interview prep",
  description: "Browse curated interview question sets and practise with structured STAR answers.",
};

type InterviewsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function InterviewsPage({ searchParams }: InterviewsPageProps) {
  const user = await requireUser();
  const query = parseQuestionSetQuery(await searchParams);
  const timeZone = user.timezone ?? "UTC";
  const [list, options] = await Promise.all([
    listQuestionSets(query, timeZone),
    listInterviewFilterOptions(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Interview prep</h1>
          <p className="text-muted-foreground">
            Practise curated questions by role, topic, and difficulty, then assess your own answer.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/interviews/sessions">My sessions</Link>
          </Button>
          <Button asChild>
            <Link href="/interviews/sessions/new">
              <Plus aria-hidden="true" className="h-4 w-4" />
              New session
            </Link>
          </Button>
        </div>
      </header>

      <QuestionSetFilters query={query} options={options} />
      <QuestionSetTable items={list.items} />
      <QuestionSetPagination list={list} />
    </div>
  );
}
