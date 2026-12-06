import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DeleteApplicationButton } from "@/features/applications/components/delete-application-button";
import { NoteForm } from "@/features/applications/components/note-form";
import { StageControl } from "@/features/applications/components/stage-control";
import { ApplicationTimeline } from "@/features/applications/components/application-timeline";
import { stageBadgeVariant } from "@/features/applications/format";
import { ApplicationDateForm } from "@/features/calendar/components/application-date-form";
import { requireUser } from "@/server/auth/session";
import { getApplicationDetail } from "@/server/applications/application-service";
import { listApplicationDates } from "@/server/calendar/calendar-service";

export const metadata: Metadata = {
  title: "Application detail",
  description: "Application details, stage, notes, and activity.",
};

type ApplicationDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ApplicationDetailPage({ params }: ApplicationDetailPageProps) {
  const { id } = await params;
  const user = await requireUser();
  const timeZone = user.timezone ?? "UTC";
  const application = await getApplicationDetail(user.id, id, timeZone);

  if (!application) notFound();

  const dates = await listApplicationDates(user.id, application.id, timeZone);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Link
        href="/applications"
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to applications
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={stageBadgeVariant(application.stage)}>{application.stageLabel}</Badge>
            {application.archived ? <Badge variant="outline">Archived</Badge> : null}
            {application.priority > 0 ? (
              <Badge variant="warning">Priority {application.priority}</Badge>
            ) : null}
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-semibold tracking-tight">
              {application.title} at {application.companyName}
            </h1>
            <p className="text-muted-foreground">
              Applied {application.appliedLabel} · Source {application.sourceLabel} · Updated{" "}
              {application.updatedLabel}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/applications/${application.id}/edit`}>
              <Pencil aria-hidden="true" className="h-4 w-4" />
              Edit
            </Link>
          </Button>
          <DeleteApplicationButton id={application.id} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
              <CardDescription>Recorded application information.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Location</dt>
                  <dd className="mt-1 text-sm">{application.location ?? "Not specified"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Work mode</dt>
                  <dd className="mt-1 text-sm">{application.workMode ?? "Not specified"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Salary</dt>
                  <dd className="mt-1 text-sm">{application.salaryLabel ?? "Not specified"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Outcome</dt>
                  <dd className="mt-1 text-sm">{application.outcomeLabel}</dd>
                </div>
              </dl>

              {application.sourceUrl ? (
                <a
                  href={application.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  View job posting
                  <ExternalLink aria-hidden="true" className="h-4 w-4" />
                </a>
              ) : null}

              <div className="border-t border-border pt-4">
                <h2 className="text-sm font-medium">Description</h2>
                <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                  {application.description ?? "No description recorded."}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity</CardTitle>
              <CardDescription>Stage changes and notes for this application.</CardDescription>
            </CardHeader>
            <CardContent>
              <ApplicationTimeline events={application.timeline} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick update</CardTitle>
              <CardDescription>Move the application through your pipeline.</CardDescription>
            </CardHeader>
            <CardContent>
              <StageControl id={application.id} stage={application.stage} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Interview and follow-up dates</CardTitle>
              <CardDescription>
                Each date type updates one linked calendar event with an optional reminder.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ApplicationDateForm
                applications={[
                  {
                    id: application.id,
                    label: `${application.companyName} — ${application.title}`,
                  },
                ]}
                dates={dates.items}
                timeZone={timeZone}
                defaultApplicationId={application.id}
                lockApplication
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Add context</CardTitle>
              <CardDescription>Notes become part of the activity timeline.</CardDescription>
            </CardHeader>
            <CardContent>
              <NoteForm id={application.id} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Record</CardTitle>
              <CardDescription>Created {application.createdLabel}.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">Application ID: {application.id}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
