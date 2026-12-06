import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ExportPdfButton } from "@/features/resume/components/export-pdf-button";
import { QualityPanel } from "@/features/resume/components/quality-panel";
import { ResumeDeleteButton } from "@/features/resume/components/resume-delete-button";
import { SectionEditor } from "@/features/resume/components/section-editor";
import { VersionToolbar } from "@/features/resume/components/version-toolbar";
import { requireUser } from "@/server/auth/session";
import { getResumeDetail } from "@/server/resume/resume-service";

export const metadata: Metadata = {
  title: "Resume editor",
  description: "Edit resume sections and manage versions.",
};

type ResumeDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ResumeDetailPage({ params, searchParams }: ResumeDetailPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const requestedVersion = Array.isArray(query.version) ? query.version[0] : query.version;
  const user = await requireUser();
  const resume = await getResumeDetail(
    user.id,
    id,
    user.timezone ?? "UTC",
    requestedVersion,
  );

  if (!resume) notFound();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Link
        href="/resumes"
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to resumes
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{resume.templateName}</Badge>
            {resume.isDefault ? <Badge variant="default">Default</Badge> : null}
            {!resume.canEdit ? <Badge variant="warning">This version is locked</Badge> : null}
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-semibold tracking-tight">{resume.name}</h1>
            <p className="text-muted-foreground">Updated {resume.updatedLabel}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/resumes/${resume.id}/preview?version=${resume.selectedVersion.id}`}>
              <Eye aria-hidden="true" className="h-4 w-4" />
              Preview
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link href={`/resumes/${resume.id}/analyze?version=${resume.selectedVersion.id}`}>
              <Sparkles aria-hidden="true" className="h-4 w-4" />
              Analyze
            </Link>
          </Button>
          <ExportPdfButton resumeId={resume.id} versionId={resume.selectedVersion.id} />
          <ResumeDeleteButton id={resume.id} name={resume.name} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Selected version</CardTitle>
              <CardDescription>
                Submitted versions are locked. Duplicate one to make a new editable draft.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <VersionToolbar
                key={resume.selectedVersion.id}
                resumeId={resume.id}
                version={resume.selectedVersion}
                canEdit={resume.canEdit}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sections</CardTitle>
              <CardDescription>
                Profile-sourced sections can be refreshed; manual edits stay version-specific.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SectionEditor
                key={resume.selectedVersion.id}
                resumeId={resume.id}
                versionId={resume.selectedVersion.id}
                sections={resume.sections}
                canEdit={resume.canEdit}
              />
            </CardContent>
          </Card>

          <QualityPanel findings={resume.quality} />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Versions</CardTitle>
              <CardDescription>{resume.versions.length} saved versions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {resume.versions.map((version) => {
                const selected = version.id === resume.selectedVersion.id;
                return (
                  <Link
                    key={version.id}
                    href={`/resumes/${resume.id}?version=${version.id}`}
                    aria-current={selected ? "page" : undefined}
                    className={`block rounded-md border p-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      selected ? "border-primary bg-accent" : "border-border hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{version.label}</span>
                      <Badge variant={version.statusVariant}>{version.statusLabel}</Badge>
                    </div>
                    <p
                      className={`mt-1 text-xs ${
                        selected ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {version.sectionCount} sections · Updated {version.updatedLabel}
                    </p>
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Export</CardTitle>
              <CardDescription>
                Print-safe preview and PDF export use the same normalized document.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ExportPdfButton
                resumeId={resume.id}
                versionId={resume.selectedVersion.id}
                label="Download PDF"
              />
              <p className="text-xs text-muted-foreground">
                PDF uses selectable text and standard fonts. Links remain clickable where supported.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
