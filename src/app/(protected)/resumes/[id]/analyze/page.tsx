import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AnalysisRunForm } from "@/features/resume-analysis/components/analysis-run-form";
import { ResumeAnalysisView } from "@/features/resume-analysis/components/resume-analysis-view";
import { NotFoundError } from "@/lib/errors";
import { isUuid } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import { listTargetRoleOptions } from "@/server/profile/target-role-service";
import {
  getResumeAnalysis,
  listResumeAnalyses,
} from "@/server/resume-analysis/resume-analysis-service";
import { getResumeDetail, getResumeVersionDetail } from "@/server/resume/resume-service";

export const metadata: Metadata = {
  title: "Resume analysis",
  description: "Evidence-first resume feedback with cited source facts.",
};

type AnalyzePageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ResumeAnalyzePage({ params, searchParams }: AnalyzePageProps) {
  const { id } = await params;
  const query = await searchParams;
  const versionParam = firstValue(query.version);
  const analysisParam = firstValue(query.analysis);
  const user = await requireUser();
  const timeZone = user.timezone ?? "UTC";

  const resume = await getResumeDetail(user.id, id, timeZone, versionParam);
  if (!resume) notFound();

  const versionFilter = versionParam && isUuid(versionParam) ? versionParam : undefined;
  const [targetRoles, analyses] = await Promise.all([
    listTargetRoleOptions(user.id),
    listResumeAnalyses(user.id, resume.id, timeZone, versionFilter),
  ]);

  let selected = null;
  if (analysisParam && isUuid(analysisParam)) {
    try {
      selected = await getResumeAnalysis(user.id, resume.id, analysisParam, timeZone);
    } catch (error) {
      if (!(error instanceof NotFoundError)) throw error;
    }
  }
  const latest = analyses.items.at(0);
  if (!selected && latest) {
    selected = await getResumeAnalysis(user.id, resume.id, latest.id, timeZone);
  }

  const analyzedVersion = selected
    ? await getResumeVersionDetail(user.id, resume.id, selected.versionId, timeZone)
    : null;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Link
        href={`/resumes/${resume.id}?version=${resume.selectedVersion.id}`}
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to resume
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{resume.templateName}</Badge>
          <Badge variant="secondary">Evidence-first analysis</Badge>
          {!analyzedVersion?.canEdit && selected ? (
            <Badge variant="warning">Analyzed version is locked</Badge>
          ) : null}
        </div>
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Analyze {resume.name}</h1>
          <p className="text-muted-foreground">
            Compare a resume version with a target role or job description. Findings and suggestions stay separate.
          </p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(280px,360px)_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Run an analysis</CardTitle>
              <CardDescription>
                Deterministic analysis is the default. No suggestion is applied automatically.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AnalysisRunForm
                resumeId={resume.id}
                versions={resume.versions}
                targetRoles={targetRoles}
                selectedVersionId={resume.selectedVersion.id}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Previous analyses</CardTitle>
              <CardDescription>{analyses.total} saved result{analyses.total === 1 ? "" : "s"}.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {analyses.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">No analyses have been run yet.</p>
              ) : (
                analyses.items.map((item) => {
                  const active = selected?.id === item.id;
                  const href = `/resumes/${resume.id}/analyze?version=${item.versionId}&analysis=${item.id}`;
                  return (
                    <Link
                      key={item.id}
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`block rounded-md border p-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        active ? "border-primary bg-accent" : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{item.headline}</span>
                        <Badge variant="outline">{item.statusLabel}</Badge>
                      </div>
                      <p
                        className={`mt-1 text-xs ${active ? "text-foreground" : "text-muted-foreground"}`}
                      >
                        {item.providerLabel} · {item.findingCount} findings · {item.suggestionCount} suggestions
                      </p>
                      <p
                        className={`mt-1 text-xs ${active ? "text-foreground" : "text-muted-foreground"}`}
                      >
                        {item.createdLabel}
                      </p>
                    </Link>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          {selected ? (
            <ResumeAnalysisView
              resumeId={resume.id}
              analysis={selected}
              sections={analyzedVersion?.sections ?? resume.sections}
              canEdit={analyzedVersion?.canEdit ?? false}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>No analysis selected</CardTitle>
                <CardDescription>Run an analysis to see structured, cited feedback.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  The analyzer will show findings, suggestions, and uncertainties separately. It will not fabricate experience, metrics, skills, dates, employers, or qualifications.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
