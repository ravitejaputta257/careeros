import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExportPdfButton } from "@/features/resume/components/export-pdf-button";
import { PrintButton } from "@/features/resume/components/print-button";
import { QualityPanel } from "@/features/resume/components/quality-panel";
import { ResumeDocumentView } from "@/features/resume/components/resume-document-view";
import { requireUser } from "@/server/auth/session";
import { getResumeDetail } from "@/server/resume/resume-service";

export const metadata: Metadata = {
  title: "Resume preview",
  description: "Print-safe ATS-conscious resume preview.",
};

type PreviewPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ResumePreviewPage({ params, searchParams }: PreviewPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const requestedVersion = Array.isArray(query.version) ? query.version[0] : query.version;
  const user = await requireUser();
  const resume = await getResumeDetail(user.id, id, user.timezone ?? "UTC", requestedVersion);

  if (!resume || (requestedVersion && resume.selectedVersion.id !== requestedVersion)) notFound();

  const versionId = resume.selectedVersion.id;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <Link
            href={`/resumes/${resume.id}`}
            className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to editor
          </Link>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-semibold tracking-tight">Preview</h1>
              <Badge variant={resume.selectedVersion.statusVariant}>
                {resume.selectedVersion.statusLabel}
              </Badge>
              <Badge variant="outline">{resume.templateName}</Badge>
            </div>
            <p className="text-muted-foreground">
              {resume.name} · {resume.selectedVersion.label}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/resumes/${resume.id}?version=${versionId}`}>
              <Pencil aria-hidden="true" className="h-4 w-4" />
              Edit
            </Link>
          </Button>
          <PrintButton />
          <ExportPdfButton resumeId={resume.id} versionId={versionId} />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-muted/40 p-4 sm:p-8">
        <ResumeDocumentView document={resume.document} />
      </div>

      <div className="max-w-[820px]">
        <QualityPanel findings={resume.quality} />
      </div>
    </div>
  );
}
