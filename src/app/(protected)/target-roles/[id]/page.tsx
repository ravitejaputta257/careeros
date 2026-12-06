import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TargetRoleDeleteButton } from "@/features/profile/components/target-role-delete-button";
import { TargetRoleToggle } from "@/features/profile/components/target-role-toggle";
import { requireUser } from "@/server/auth/session";
import { getTargetRoleDetail } from "@/server/profile/target-role-service";

export const metadata: Metadata = {
  title: "Target role detail",
  description: "Target role preferences and required skills.",
};

type TargetRoleDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function TargetRoleDetailPage({ params }: TargetRoleDetailPageProps) {
  const { id } = await params;
  const user = await requireUser();
  const role = await getTargetRoleDetail(user.id, id, user.timezone ?? "UTC");

  if (!role) notFound();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/target-roles"
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to target roles
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={role.isActive ? "success" : "outline"}>
              {role.isActive ? "Active" : "Inactive"}
            </Badge>
            {role.priority !== 0 ? <Badge variant="warning">Priority {role.priority}</Badge> : null}
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-semibold tracking-tight">{role.title}</h1>
            <p className="text-muted-foreground">Updated {role.updatedLabel}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/target-roles/${role.id}/edit`}>
              <Pencil aria-hidden="true" className="h-4 w-4" />
              Edit
            </Link>
          </Button>
          <TargetRoleDeleteButton id={role.id} title={role.title} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>How this role fits into your search.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Location</dt>
                  <dd className="mt-1 text-sm">{role.locationPreference || "Not specified"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Work mode</dt>
                  <dd className="mt-1 text-sm">{role.workMode || "Not specified"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Salary</dt>
                  <dd className="mt-1 text-sm">{role.salaryLabel ?? "Not specified"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Currency</dt>
                  <dd className="mt-1 text-sm">{role.currency}</dd>
                </div>
              </dl>

              <div className="border-t border-border pt-4">
                <h2 className="text-sm font-medium">Description</h2>
                <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                  {role.description || "No description recorded."}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Key skills</CardTitle>
              <CardDescription>{role.skills.length} skills attached to this role.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {role.skills.length === 0 ? (
                <p className="text-sm text-muted-foreground">No skills recorded.</p>
              ) : (
                role.skills.map((skill) => (
                  <span
                    key={skill.skillId}
                    className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium"
                  >
                    {skill.name}
                  </span>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status</CardTitle>
              <CardDescription>Pause a role without deleting its history.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <TargetRoleToggle id={role.id} isActive={role.isActive} />
              <p className="text-xs text-muted-foreground">Created {role.createdLabel}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
