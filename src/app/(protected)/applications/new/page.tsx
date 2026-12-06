import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApplicationForm } from "@/features/applications/components/application-form";

export const metadata: Metadata = {
  title: "New application",
  description: "Add a job application to your CareerOS workspace.",
};

export default function NewApplicationPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/applications"
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to applications
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>New application</CardTitle>
          <CardDescription>
            Record the role, company, source, and current stage. You can refine the details later.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ApplicationForm mode="create" />
        </CardContent>
      </Card>
    </div>
  );
}
