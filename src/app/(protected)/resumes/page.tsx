import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ResumeFilters } from "@/features/resume/components/resume-filters";
import { ResumePagination } from "@/features/resume/components/resume-pagination";
import { ResumeTable } from "@/features/resume/components/resume-table";
import { parseResumeQuery } from "@/features/resume/query";
import { requireUser } from "@/server/auth/session";
import { listResumes } from "@/server/resume/resume-service";

export const metadata: Metadata = {
  title: "Resumes",
  description: "Create and manage ATS-conscious resume versions.",
};

type ResumesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ResumesPage({ searchParams }: ResumesPageProps) {
  const user = await requireUser();
  const query = parseResumeQuery(await searchParams);
  const list = await listResumes(user.id, query, user.timezone ?? "UTC");

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Resumes</h1>
          <p className="text-muted-foreground">
            Build ATS-conscious resumes from your profile and keep every submitted version intact.
          </p>
        </div>
        <Button asChild>
          <Link href="/resumes/new">
            <Plus aria-hidden="true" className="h-4 w-4" />
            New resume
          </Link>
        </Button>
      </header>

      <Card>
        <CardContent className="pt-6">
          <ResumeFilters query={query} />
        </CardContent>
      </Card>

      <ResumeTable items={list.items} />
      <ResumePagination list={list} />
    </div>
  );
}
