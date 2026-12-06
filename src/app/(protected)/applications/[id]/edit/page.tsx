import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApplicationForm } from "@/features/applications/components/application-form";
import type {
  ApplicationOutcomeValue,
  ApplicationSourceValue,
  ApplicationStageValue,
} from "@/features/applications/constants";
import type { ApplicationFormValues } from "@/features/applications/schemas";
import { requireUser } from "@/server/auth/session";
import { getApplicationDetail } from "@/server/applications/application-service";

export const metadata: Metadata = {
  title: "Edit application",
  description: "Update an application in your CareerOS workspace.",
};

type EditApplicationPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditApplicationPage({ params }: EditApplicationPageProps) {
  const { id } = await params;
  const user = await requireUser();
  const application = await getApplicationDetail(user.id, id, user.timezone ?? "UTC");

  if (!application) notFound();

  const values: ApplicationFormValues = {
    companyName: application.companyName,
    title: application.title,
    stage: application.stage as ApplicationStageValue,
    source: application.source as ApplicationSourceValue,
    appliedAt: application.appliedAt ?? "",
    location: application.location ?? "",
    workMode: application.workMode ?? "",
    salaryMin: application.salaryMin ?? "",
    salaryMax: application.salaryMax ?? "",
    currency: application.currency,
    sourceUrl: application.sourceUrl ?? "",
    description: application.description ?? "",
    outcome: application.outcome as ApplicationOutcomeValue,
    priority: String(application.priority),
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href={`/applications/${application.id}`}
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to application
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Edit application</CardTitle>
          <CardDescription>
            Update the role details, stage, salary, source, and priority.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ApplicationForm mode="edit" applicationId={application.id} values={values} />
        </CardContent>
      </Card>
    </div>
  );
}
