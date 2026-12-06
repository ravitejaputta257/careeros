import Link from "next/link";
import { Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TargetRoleDeleteButton } from "@/features/profile/components/target-role-delete-button";
import { TargetRoleToggle } from "@/features/profile/components/target-role-toggle";
import type { TargetRoleListItem } from "@/features/profile/types";

export function TargetRoleTable({ items }: { items: TargetRoleListItem[] }) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <p className="font-medium">No target roles match this view.</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Add a role you are aiming for so future resume and planning features can reuse it.
          </p>
          <Button asChild size="sm">
            <Link href="/target-roles/new">Add target role</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="overflow-x-auto p-0">
        <table className="w-full min-w-[900px] text-left text-sm">
          <caption className="sr-only">Target roles</caption>
          <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">
                Role
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Location
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Salary
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Priority
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Skills
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Updated
              </th>
              <th scope="col" className="px-5 py-3 text-right font-medium">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((role) => (
              <tr key={role.id} className="align-middle transition-colors hover:bg-muted/30">
                <td className="px-5 py-4">
                  <Link
                    href={`/target-roles/${role.id}`}
                    className="font-medium hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {role.title}
                  </Link>
                  {role.workMode ? (
                    <p className="mt-1 text-xs text-muted-foreground">{role.workMode}</p>
                  ) : null}
                </td>
                <td className="px-5 py-4 text-muted-foreground">
                  {role.locationPreference ?? "Not specified"}
                </td>
                <td className="px-5 py-4 text-muted-foreground">
                  {role.salaryLabel ?? "Not specified"}
                </td>
                <td className="px-5 py-4 tabular-nums">{role.priority}</td>
                <td className="px-5 py-4">
                  <div className="space-y-2">
                    <Badge variant={role.isActive ? "success" : "outline"}>
                      {role.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <TargetRoleToggle id={role.id} isActive={role.isActive} />
                  </div>
                </td>
                <td className="px-5 py-4 tabular-nums">{role.skillCount}</td>
                <td className="px-5 py-4 text-muted-foreground">{role.updatedLabel}</td>
                <td className="px-5 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/target-roles/${role.id}/edit`} aria-label={`Edit ${role.title}`}>
                        <Pencil aria-hidden="true" className="h-4 w-4" />
                        Edit
                      </Link>
                    </Button>
                    <TargetRoleDeleteButton id={role.id} title={role.title} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
