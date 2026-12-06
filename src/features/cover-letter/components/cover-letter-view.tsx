"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  COVER_LETTER_CLAIM_LABELS,
  COVER_LETTER_SOURCE_TYPE_LABELS,
} from "@/features/cover-letter/constants";
import {
  setCoverLetterStatusAction,
  submitCoverLetterFeedbackAction,
  updateCoverLetterTitleAction,
} from "@/features/cover-letter/cover-letter-actions";
import { CopyExportActions } from "@/features/cover-letter/components/copy-export-actions";
import { saveCoverLetterVersionAction } from "@/features/cover-letter/cover-letter-actions";
import type {
  CoverLetterClaimView,
  CoverLetterSourceView,
  CoverLetterUncertaintyView,
} from "@/features/cover-letter/types";
import type { CoverLetterDetail } from "@/features/cover-letter/types";

type Tab = "draft" | "evidence" | "versions";

function SourceLinks({
  sourceIds,
  sources,
}: {
  sourceIds: string[];
  sources: CoverLetterSourceView[];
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

function ClaimItem({ claim, sources }: { claim: CoverLetterClaimView; sources: CoverLetterSourceView[] }) {
  return (
    <li className="rounded-md border border-border bg-muted/20 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={claim.kind === "grounded" ? "success" : "warning"}>
          {COVER_LETTER_CLAIM_LABELS[claim.kind]}
        </Badge>
        <span className="text-sm font-medium">{claim.label}</span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{claim.text}</p>
      <SourceLinks sourceIds={claim.sourceIds} sources={sources} />
    </li>
  );
}

function UncertaintyItem({
  uncertainty,
  sources,
}: {
  uncertainty: CoverLetterUncertaintyView;
  sources: CoverLetterSourceView[];
}) {
  return (
    <li className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
      <span>{uncertainty.message}</span>
      <SourceLinks sourceIds={uncertainty.sourceIds} sources={sources} />
    </li>
  );
}

export function CoverLetterView({ letter }: { letter: CoverLetterDetail }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("draft");
  const latest = letter.versions.at(0) ?? null;
  const [subject, setSubject] = useState(latest?.subject ?? letter.content.subject);
  const [body, setBody] = useState(latest?.body ?? letter.content.body);
  const [saveVerified, setSaveVerified] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusPending, setStatusPending] = useState(false);
  const [title, setTitle] = useState(letter.title);
  const [titlePending, setTitlePending] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [feedbackPending, setFeedbackPending] = useState(false);

  const dirty =
    subject !== (latest?.subject ?? letter.content.subject) ||
    body !== (latest?.body ?? letter.content.body);

  async function saveVersion() {
    if (!saveVerified) {
      toast.error("Confirm that you verified the claims before saving.");
      return;
    }
    setSaving(true);
    const result = await saveCoverLetterVersionAction(letter.id, { subject, body, verified: true });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setSaveVerified(false);
    toast.success(`Version ${result.data.versionCount} saved as reviewed.`);
    router.refresh();
  }

  async function changeStatus(status: "REVIEWED" | "FINAL" | "ARCHIVED") {
    if (status === "FINAL" && !window.confirm("Mark this letter final? Only you can do this.")) return;
    setStatusPending(true);
    const result = await setCoverLetterStatusAction(letter.id, { status });
    setStatusPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(`Letter marked ${status.toLowerCase()}.`);
    router.refresh();
  }

  async function saveTitle() {
    setTitlePending(true);
    const result = await updateCoverLetterTitleAction(letter.id, { title });
    setTitlePending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Title updated.");
    router.refresh();
  }

  async function saveFeedback() {
    if (!rating) {
      toast.error("Choose a rating first.");
      return;
    }
    setFeedbackPending(true);
    const result = await submitCoverLetterFeedbackAction(letter.id, { rating, comment });
    setFeedbackPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setComment("");
    toast.success("Feedback saved.");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={letter.statusVariant}>{letter.statusLabel}</Badge>
              <Badge variant="outline">{letter.toneLabel}</Badge>
              <Badge variant="secondary">{letter.lengthLabel}</Badge>
              <Badge variant="secondary">{letter.providerLabel}</Badge>
            </div>
            <CardTitle>{letter.title}</CardTitle>
            <CardDescription>
              {letter.companyName ? `${letter.companyName} · ` : ""}
              {letter.jobTitle || letter.targetRoleTitle || "No role selected"} · Updated{" "}
              {letter.updatedLabel}
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Letter view">
            {([
              ["draft", "Draft"],
              ["evidence", "Evidence"],
              ["versions", "Versions"],
            ] as const).map(([value, label]) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={tab === value ? "default" : "outline"}
                aria-pressed={tab === value}
                onClick={() => setTab(value)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <p
          className="rounded-md border border-warning/30 bg-warning/10 p-3 text-sm text-warning-ink"
          role="note"
        >
          {letter.safetyReminder}
        </p>
        {letter.content.provider.fallbackReason ? (
          <p className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
            {letter.content.provider.fallbackReason}
          </p>
        ) : null}

        {tab === "draft" ? (
          <div className="space-y-5" aria-label="Editable draft">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Title" htmlFor="cover-letter-title">
                <Input
                  id="cover-letter-title"
                  value={title}
                  maxLength={255}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </FormField>
              <div className="flex items-end">
                <Button type="button" size="sm" variant="outline" disabled={titlePending || title.trim() === letter.title} onClick={saveTitle}>
                  {titlePending ? "Saving…" : "Save title"}
                </Button>
              </div>
            </div>

            <FormField label="Subject" htmlFor="cover-letter-subject">
              <Input
                id="cover-letter-subject"
                value={subject}
                maxLength={255}
                onChange={(event) => setSubject(event.target.value)}
              />
            </FormField>

            <FormField
              label="Letter body"
              htmlFor="cover-letter-body"
              hint="Edit freely. Saving creates a new version; nothing is sent or submitted."
            >
              <Textarea
                id="cover-letter-body"
                value={body}
                rows={18}
                maxLength={12000}
                onChange={(event) => setBody(event.target.value)}
              />
            </FormField>

            <div className="space-y-3 rounded-md border border-border p-4">
              <FormField label="I verified every claim in this draft" htmlFor="cover-letter-save-verified">
                <Checkbox
                  id="cover-letter-save-verified"
                  checked={saveVerified}
                  onChange={(event) => setSaveVerified(event.target.checked)}
                />
              </FormField>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" disabled={!dirty || !saveVerified || saving} onClick={saveVersion}>
                  {saving ? "Saving…" : "Save reviewed version"}
                </Button>
                {dirty ? (
                  <span className="text-xs text-muted-foreground">Unsaved edits are not exported.</span>
                ) : (
                  <span className="text-xs text-muted-foreground">All edits are saved.</span>
                )}
              </div>
            </div>

            {letter.placeholderCount > 0 || letter.uncertainties.length > 0 ? (
              <p className="text-xs text-muted-foreground">
                {letter.placeholderCount} placeholder{letter.placeholderCount === 1 ? "" : "s"} and{" "}
                {letter.uncertainties.length} uncertainty item
                {letter.uncertainties.length === 1 ? "" : "s"} need your attention. Open Evidence to review them.
              </p>
            ) : null}

            {latest ? (
              <CopyExportActions
                key={`${latest.id}-${latest.versionNumber}`}
                coverLetterId={letter.id}
                versionId={latest.id}
                versionNumber={latest.versionNumber}
                subject={latest.subject ?? subject}
                body={latest.body}
                reminder={letter.safetyReminder}
              />
            ) : null}

            <div className="flex flex-wrap gap-2 border-t border-border pt-4" role="group" aria-label="Letter status">
              <Button
                type="button"
                size="sm"
                variant={letter.status === "REVIEWED" ? "default" : "outline"}
                disabled={statusPending || letter.status === "REVIEWED"}
                onClick={() => changeStatus("REVIEWED")}
              >
                Mark reviewed
              </Button>
              <Button
                type="button"
                size="sm"
                variant={letter.status === "FINAL" ? "default" : "outline"}
                disabled={statusPending || letter.status === "FINAL"}
                onClick={() => changeStatus("FINAL")}
              >
                Mark final
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={statusPending || letter.status === "ARCHIVED"}
                onClick={() => changeStatus("ARCHIVED")}
              >
                Archive
              </Button>
            </div>
          </div>
        ) : null}

        {tab === "evidence" ? (
          <div className="space-y-8" aria-label="Claim evidence">
            <section className="space-y-3">
              <h3 className="text-lg font-semibold">Claims</h3>
              <p className="text-xs text-muted-foreground">
                Each substantive claim points back to a source you supplied. Placeholders remain for facts we cannot verify.
              </p>
              {letter.claims.length > 0 ? (
                <ul className="space-y-3">
                  {letter.claims.map((claim) => (
                    <ClaimItem key={claim.id} claim={claim} sources={letter.sources} />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No claims were recorded.</p>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="text-lg font-semibold">Uncertainties</h3>
              {letter.uncertainties.length > 0 ? (
                <ul className="space-y-2">
                  {letter.uncertainties.map((item) => (
                    <UncertaintyItem key={item.id} uncertainty={item} sources={letter.sources} />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No uncertainties were recorded.</p>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="text-lg font-semibold">Cited source facts</h3>
              <ul className="space-y-2">
                {letter.sources.map((source) => (
                  <li
                    key={source.id}
                    id={`source-${source.id}`}
                    className="rounded-md border border-border bg-muted/20 p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">
                        {COVER_LETTER_SOURCE_TYPE_LABELS[source.sourceType] ?? source.sourceType}
                      </Badge>
                      <span className="font-medium">{source.label}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{source.excerpt}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-3 border-t border-border pt-5">
              <div>
                <h3 className="text-sm font-semibold">Feedback on this draft</h3>
                <p className="text-xs text-muted-foreground">Optional. Recorded in AI feedback history.</p>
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
              <FormField label="Comment" htmlFor="cover-letter-feedback-comment">
                <Textarea
                  id="cover-letter-feedback-comment"
                  rows={2}
                  maxLength={2000}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="What was useful or missing?"
                />
              </FormField>
              <Button type="button" size="sm" disabled={feedbackPending} onClick={saveFeedback}>
                {feedbackPending ? "Saving…" : "Save feedback"}
              </Button>
              {letter.feedback.length > 0 ? (
                <p className="text-xs text-muted-foreground">
                  {letter.feedback.length} feedback item{letter.feedback.length === 1 ? "" : "s"} recorded.
                </p>
              ) : null}
            </section>
          </div>
        ) : null}

        {tab === "versions" ? (
          <div className="space-y-3" aria-label="Version history">
            <p className="text-xs text-muted-foreground">
              Every explicit save creates a new version. Only the latest version is used for copy and export.
            </p>
            <ol className="space-y-3">
              {letter.versions.map((version) => (
                <li key={version.id} className="rounded-md border border-border p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">Version {version.versionNumber}</span>
                    {version.isFinal ? <Badge variant="success">Final</Badge> : null}
                    <Badge variant="outline">{version.toneLabel}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {version.sourceLabel} · {version.createdLabel}
                    </span>
                  </div>
                  <details className="mt-3 text-sm">
                    <summary className="cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      View saved text
                    </summary>
                    <div className="mt-3 space-y-2">
                      {version.subject ? <p className="font-medium">{version.subject}</p> : null}
                      <p className="whitespace-pre-wrap text-muted-foreground">{version.body}</p>
                    </div>
                  </details>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
