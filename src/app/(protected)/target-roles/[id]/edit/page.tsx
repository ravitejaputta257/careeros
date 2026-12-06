import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TargetRoleForm } from "@/features/profile/components/target-role-form";
import { joinList } from "@/features/profile/format";
import type { TargetRoleFormValues } from "@/features/profile/schemas";
import { requireUser } from "@/server/auth/session";
import { getTargetRoleDetail } from "@/server/profile/target-role-service";

export const metadata: Metadata = {
  title: "Edit target role",
  description: "Update a target role in CareerOS.",
};

type EditTargetRolePageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditTargetRolePage({ params }: EditTargetRolePageProps) {
  const { id } = await params;
  const user = await requireUser();
  const role = await getTargetRoleDetail(user.id, id, user.timezone ?? "UTC");

  if (!role) notFound();

  const values: TargetRoleFormValues = {
    title: role.title,
    description: role.description,
    locationPreference: role.locationPreference,
    workMode: role.workMode,
    minSalary: role.salaryMin,
    maxSalary: role.salaryMax,
    currency: role.currency,
    isActive: role.isActive,
    priority: String(role.priority),
    skills: joinList(role.skills.map((skill) => skill.name)),
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href={`/target-roles/${role.id}`}
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to target role
      </Link>

      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Edit target role</h1>
        <p className="text-muted-foreground">
          Update the preferences and skills for this role.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Role details</CardTitle>
          <CardDescription>
            Update preferences and skills. The role title must stay unique while active.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TargetRoleForm mode="edit" targetRoleId={role.id} values={values} />
        </CardContent>
      </Card>
    </div>
  );
}
