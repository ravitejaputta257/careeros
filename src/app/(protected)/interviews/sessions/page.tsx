import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SessionFilters } from "@/features/interview/components/session-filters";
import {
  SessionPagination,
  SessionTable,
} from "@/features/interview/components/session-table";
import { parseSessionQuery } from "@/features/interview/query";
import { requireUser } from "@/server/auth/session";
import { listInterviewSessions } from "@/server/interview/interview-service";

export const metadata: Metadata = {
  title: "Interview sessions",
  description: "Saved interview practice sessions and self-assessments.",
};

type SessionsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SessionsPage({ searchParams }: SessionsPageProps) {
  const user = await requireUser();
  const query = parseSessionQuery(await searchParams);
  const list = await listInterviewSessions(user.id, query, user.timezone ?? "UTC");

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Practice sessions</h1>
          <p className="text-muted-foreground">
            Continue timed or untimed practice, review saved STAR answers, and track self-assessments.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/interviews">Question sets</Link>
          </Button>
          <Button asChild>
            <Link href="/interviews/sessions/new">
              <Plus aria-hidden="true" className="h-4 w-4" />
              New session
            </Link>
          </Button>
        </div>
      </header>

      <SessionFilters query={query} />
      <SessionTable items={list.items} />
      <SessionPagination list={list} />
    </div>
  );
}
