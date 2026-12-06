import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TargetRoleForm } from "@/features/profile/components/target-role-form";

export const metadata: Metadata = {
  title: "New target role",
  description: "Add a role you are targeting in CareerOS.",
};

export default function NewTargetRolePage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/target-roles"
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to target roles
      </Link>

      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">New target role</h1>
        <p className="text-muted-foreground">
          Add a role you are targeting in CareerOS.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Role details</CardTitle>
          <CardDescription>
            Record the title, preferences, salary range, and skills you are aiming for.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TargetRoleForm mode="create" />
        </CardContent>
      </Card>
    </div>
  );
}
