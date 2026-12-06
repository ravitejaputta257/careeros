import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApplicationFilters } from "@/features/applications/components/application-filters";
import { ApplicationPagination } from "@/features/applications/components/application-pagination";
import { ApplicationTable } from "@/features/applications/components/application-table";
import { parseApplicationQuery } from "@/features/applications/query";
import { requireUser } from "@/server/auth/session";
import { listApplications } from "@/server/applications/application-service";

export const metadata: Metadata = {
  title: "Applications",
  description: "Track and manage your job applications.",
};

type ApplicationsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ApplicationsPage({ searchParams }: ApplicationsPageProps) {
  const user = await requireUser();
  const query = parseApplicationQuery(await searchParams);
  const list = await listApplications(user.id, query);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Applications</h1>
          <p className="text-muted-foreground">
            Every role you are tracking, with stage and follow-up context.
          </p>
        </div>
        <Button asChild>
          <Link href="/applications/new">
            <Plus aria-hidden="true" className="h-4 w-4" />
            New application
          </Link>
        </Button>
      </header>

      <Card>
        <CardContent className="pt-6">
          <ApplicationFilters query={query} />
        </CardContent>
      </Card>

      <ApplicationTable applications={list.items} />
      <ApplicationPagination list={list} />
    </div>
  );
}
