"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import {
  ANALYSIS_CATEGORY_LABELS,
  ANALYSIS_SEVERITY_LABELS,
  ANALYSIS_SEVERITY_VARIANTS,
} from "@/features/resume-analysis/constants";
import { providerLabel } from "@/features/resume-analysis/format";
import { submitAnalysisFeedbackAction } from "@/features/resume-analysis/resume-analysis-actions";
import { SuggestionCard } from "@/features/resume-analysis/components/suggestion-card";
import type {
  AnalysisFindingView,
  AnalysisSourceView,
  AnalysisUncertaintyView,
  ResumeAnalysisDetail,
} from "@/features/resume-analysis/types";
import type { ResumeSectionItem } from "@/features/resume/types";

type ResumeAnalysisViewProps = {
  resumeId: string;
  analysis: ResumeAnalysisDetail;
  sections: ResumeSectionItem[];
  canEdit: boolean;
};

function SourceLinks({
  sourceIds,
  sources,
}: {
  sourceIds: string[];
  sources: AnalysisSourceView[];
}) {
  const linked = sources.filter((source) => sourceIds.includes(source.id));
  if (linked.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
      <span>Source facts:</span>
      {linked.map((source) => (
        <a
          key={source.id}
          href={`#source-${source.id}`}
          className="rounded-full bg-accent px-2 py-0.5 text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {source.label}
        </a>
      ))}
    </div>
  );
}

function FindingItem({ finding, sources }: { finding: AnalysisFindingView; sources: AnalysisSourceView[] }) {
  return (
    <li className="rounded-md border border-border bg-muted/20 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={ANALYSIS_SEVERITY_VARIANTS[finding.severity]}>
          {ANALYSIS_SEVERITY_LABELS[finding.severity]}
        </Badge>
        <Badge variant="outline">{ANALYSIS_CATEGORY_LABELS[finding.category]}</Badge>
        <span className="font-medium text-foreground">{finding.title}</span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{finding.detail}</p>
      <SourceLinks sourceIds={finding.sourceIds} sources={sources} />
    </li>
  );
}

function UncertaintyItem({
  uncertainty,
  sources,
}: {
  uncertainty: AnalysisUncertaintyView;
  sources: AnalysisSourceView[];
}) {
  return (
    <li className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
      <span>{uncertainty.message}</span>
      <SourceLinks sourceIds={uncertainty.sourceIds} sources={sources} />
    </li>
  );
}

export function ResumeAnalysisView({
  resumeId,
  analysis,
  sections,
  canEdit,
}: ResumeAnalysisViewProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"summary" | "details">("summary");
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [feedbackPending, setFeedbackPending] = useState(false);
  const { content } = analysis;

  async function submitFeedback() {
    if (!rating) {
      toast.error("Choose a rating first.");
      return;
    }
    setFeedbackPending(true);
    const result = await submitAnalysisFeedbackAction(resumeId, analysis.id, { rating, comment });
    setFeedbackPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setComment("");
    toast.success("Thanks. Your feedback was saved.");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{analysis.statusLabel}</Badge>
              <Badge variant="secondary">{providerLabel(content)}</Badge>
            </div>
            <CardTitle>{analysis.title}</CardTitle>
            <CardDescription>
              Created {analysis.createdLabel} · Updated {analysis.updatedLabel}
            </CardDescription>
          </div>
          <div className="flex gap-2" role="group" aria-label="Analysis view">
            <Button
              type="button"
              size="sm"
              variant={tab === "summary" ? "default" : "outline"}
              aria-pressed={tab === "summary"}
              onClick={() => setTab("summary")}
            >
              Summary
            </Button>
            <Button
              type="button"
              size="sm"
              variant={tab === "details" ? "default" : "outline"}
              aria-pressed={tab === "details"}
              onClick={() => setTab("details")}
            >
              Details
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {content.provider.fallbackReason ? (
          <p className="rounded-md border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
            {content.provider.fallbackReason}
          </p>
        ) : null}

        <p className="text-xs text-muted-foreground">
          Findings describe what was found. Suggestions are recommendations only. Nothing changes on the resume until you save a suggestion explicitly.
        </p>

        {tab === "summary" ? (
          <div className="space-y-6" aria-label="Analysis summary">
            <div className="space-y-2">
              <h3 className="text-xl font-semibold tracking-tight">{content.summary.headline}</h3>
              <p className="text-sm text-muted-foreground">{content.summary.overview}</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <h4 className="text-sm font-semibold">Strengths</h4>
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {content.summary.strengths.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="text-sm font-semibold">Priority actions</h4>
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {content.summary.priorityActions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold">Category review</h4>
              <div className="grid gap-3 sm:grid-cols-2">
                {content.scores.map((score) => (
                  <div key={score.id} className="rounded-md border border-border p-3">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium">{score.label}</span>
                      <span className="text-muted-foreground">{score.score}/100</span>
                    </div>
                    <div
                      role="meter"
                      aria-label={`${score.label} score`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={score.score}
                      className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${score.score}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">{score.rationale}</p>
                    <SourceLinks sourceIds={score.sourceIds} sources={analysis.sources} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8" aria-label="Analysis details">
            <section className="space-y-3">
              <h3 className="text-lg font-semibold">Findings</h3>
              <p className="text-xs text-muted-foreground">
                Observations from the selected version and the supplied reference text.
              </p>
              {content.findings.length > 0 ? (
                <ul className="space-y-3">
                  {content.findings.map((finding) => (
                    <FindingItem key={finding.id} finding={finding} sources={analysis.sources} />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No findings were generated.</p>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="text-lg font-semibold">Suggestions</h3>
              <p className="text-xs text-muted-foreground">
                Review, edit, ignore, or explicitly save each one. No automatic edits are made.
              </p>
              {content.suggestions.length > 0 ? (
                <ul className="space-y-4">
                  {content.suggestions.map((suggestion) => (
                    <SuggestionCard
                      key={suggestion.id}
                      resumeId={resumeId}
                      analysisId={analysis.id}
                      suggestion={{
                        ...suggestion,
                        state: content.suggestionStates[suggestion.id]?.status ?? "PENDING",
                        editedText: content.suggestionStates[suggestion.id]?.editedText,
                        note: content.suggestionStates[suggestion.id]?.note,
                      }}
                      sources={analysis.sources}
                      sections={sections}
                      canEdit={canEdit}
                    />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No suggestions were generated.</p>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="text-lg font-semibold">Uncertainties</h3>
              <ul className="space-y-2">
                {content.uncertainties.map((uncertainty) => (
                  <UncertaintyItem
                    key={uncertainty.id}
                    uncertainty={uncertainty}
                    sources={analysis.sources}
                  />
                ))}
              </ul>
            </section>

            <section className="space-y-3">
              <h3 className="text-lg font-semibold">Cited source facts</h3>
              <p className="text-xs text-muted-foreground">
                Citations point to the resume version, target-role items, or submitted description used for this result.
              </p>
              <ul className="space-y-2">
                {analysis.sources.map((source) => (
                  <li
                    key={source.id}
                    id={`source-${source.id}`}
                    className="rounded-md border border-border bg-muted/20 p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{source.sourceType.replaceAll("_", " ").toLowerCase()}</Badge>
                      <span className="font-medium">{source.label}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{source.excerpt}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        <section className="space-y-3 border-t border-border pt-5">
          <div>
            <h3 className="text-sm font-semibold">Feedback on this analysis</h3>
            <p className="text-xs text-muted-foreground">Optional. Helps you record which results were useful.</p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={rating === value ? "default" : "outline"}
                aria-pressed={rating === value}
                onClick={() => setRating(value)}
              >
                {value}
              </Button>
            ))}
          </div>
          <FormField label="Comment" htmlFor="analysis-feedback-comment">
            <Textarea
              id="analysis-feedback-comment"
              rows={2}
              maxLength={2000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="What was useful or missing?"
            />
          </FormField>
          <Button type="button" size="sm" disabled={feedbackPending} onClick={submitFeedback}>
            {feedbackPending ? "Saving…" : "Save feedback"}
          </Button>
          {analysis.feedback.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              {analysis.feedback.length} feedback item{analysis.feedback.length === 1 ? "" : "s"} recorded.
            </p>
          ) : null}
        </section>
      </CardContent>
    </Card>
  );
}
