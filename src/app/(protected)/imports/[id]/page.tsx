import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApplicationFromImportForm } from "@/features/imports/components/application-from-import-form";
import { ImportStatusActions } from "@/features/imports/components/import-status-actions";
import {
  IMPORT_UNTRUSTED_TEXT_NOTICE,
} from "@/features/imports/constants";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requireUser } from "@/server/auth/session";
import { getImport } from "@/server/imports/import-service";

export const metadata: Metadata = {
  title: "Import detail",
  description: "Review a saved job-description draft before using it.",
};

type ImportDetailPageProps = { params: Promise<{ id: string }> };

export default async function ImportDetailPage({ params }: ImportDetailPageProps) {
  const { id } = await params;
  const user = await requireUser();
  const timeZone = user.timezone ?? "UTC";

  let draft;
  try {
    draft = await getImport(user.id, id, timeZone);
  } catch (error) {
    if (!(error instanceof NotFoundError) && !(error instanceof ValidationError)) throw error;
  }
  if (!draft) notFound();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/imports">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to imports
        </Link>
      </Button>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{draft.statusLabel}</Badge>
          <Badge variant="outline">{draft.sourceTypeLabel}</Badge>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">{draft.title}</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{draft.charCount} characters</span>
          <span>Created {draft.createdLabel}</span>
          <span>Updated {draft.updatedLabel}</span>
          {draft.sourceUrl ? (
            <a
              href={draft.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Open source URL
              <ExternalLink aria-hidden="true" className="h-3 w-3" />
            </a>
          ) : null}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pasted text</CardTitle>
          <CardDescription>{IMPORT_UNTRUSTED_TEXT_NOTICE}</CardDescription>
        </CardHeader>
        <CardContent>
          <pre
            className="max-h-[32rem] overflow-auto whitespace-pre-wrap break-words rounded-md border border-border/70 bg-muted/30 p-4 text-sm leading-relaxed"
            aria-label="Pasted job description"
          >
            {draft.text}
          </pre>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          {draft.applicationId ? (
            <Card>
              <CardHeader>
                <CardTitle>Application created</CardTitle>
                <CardDescription>
                  This draft has already been used. Creating another application is blocked.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild>
                  <Link href={`/applications/${draft.applicationId}`}>
                    <FileText aria-hidden="true" className="h-4 w-4" />
                    View linked application
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : draft.status === "REVIEW_CONFIRMED" ? (
            <Card>
              <CardHeader>
                <CardTitle>Create an application</CardTitle>
                <CardDescription>
                  Enter the details yourself. The full pasted text remains in this draft.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ApplicationFromImportForm
                  importId={draft.id}
                  defaults={{
                    companyHint: draft.companyHint,
                    titleHint: draft.titleHint,
                    sourceUrl: draft.sourceUrl,
                  }}
                />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-6 text-sm text-muted-foreground">
                Confirm this draft to unlock application creation. Rejected drafts stay saved for
                your review.
              </CardContent>
            </Card>
          )}
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Review</CardTitle>
            <CardDescription>Your explicit decision controls downstream use.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ImportStatusActions id={draft.id} status={draft.status} />
            <p className="text-xs text-muted-foreground">
              Nothing here applies, emails, submits, or changes a job posting.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
