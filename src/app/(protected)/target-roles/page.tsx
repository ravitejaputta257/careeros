import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TargetRoleFilters } from "@/features/profile/components/target-role-filters";
import { TargetRolePagination } from "@/features/profile/components/target-role-pagination";
import { TargetRoleTable } from "@/features/profile/components/target-role-table";
import { parseTargetRoleQuery } from "@/features/profile/query";
import { requireUser } from "@/server/auth/session";
import { listTargetRoles } from "@/server/profile/target-role-service";

export const metadata: Metadata = {
  title: "Target roles",
  description: "Define the roles you are targeting and their requirements.",
};

type TargetRolesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function TargetRolesPage({ searchParams }: TargetRolesPageProps) {
  const user = await requireUser();
  const query = parseTargetRoleQuery(await searchParams);
  const list = await listTargetRoles(user.id, query, user.timezone ?? "UTC");

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Target roles</h1>
          <p className="text-muted-foreground">
            The roles you are working toward, with pay, location, and skill expectations.
          </p>
        </div>
        <Button asChild>
          <Link href="/target-roles/new">
            <Plus aria-hidden="true" className="h-4 w-4" />
            New target role
          </Link>
        </Button>
      </header>

      <Card>
        <CardContent className="pt-6">
          <TargetRoleFilters query={query} />
        </CardContent>
      </Card>

      <TargetRoleTable items={list.items} />
      <TargetRolePagination list={list} />
    </div>
  );
}
