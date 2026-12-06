"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ANALYSIS_CATEGORY_LABELS } from "@/features/resume-analysis/constants";
import {
  suggestionStatusLabel,
  suggestionStatusVariant,
} from "@/features/resume-analysis/format";
import {
  saveSuggestionToResumeAction,
  setSuggestionStateAction,
} from "@/features/resume-analysis/resume-analysis-actions";
import type {
  AnalysisSourceView,
  AnalysisSuggestionView,
} from "@/features/resume-analysis/types";
import type { ResumeSectionItem } from "@/features/resume/types";

type SuggestionCardProps = {
  resumeId: string;
  analysisId: string;
  suggestion: AnalysisSuggestionView;
  sources: AnalysisSourceView[];
  sections: ResumeSectionItem[];
  canEdit: boolean;
};

const PRIORITY_VARIANTS: Record<"high" | "medium" | "low", "destructive" | "warning" | "secondary"> = {
  high: "destructive",
  medium: "warning",
  low: "secondary",
};

function eligibleSections(
  sections: ResumeSectionItem[],
  targetField: AnalysisSuggestionView["targetField"],
): ResumeSectionItem[] {
  if (targetField === "text") {
    return sections.filter((section) => section.type === "SUMMARY" || section.type === "CUSTOM");
  }
  if (targetField === "skills") {
    return sections.filter((section) => section.type === "SKILLS");
  }
  if (targetField === "bullets") {
    return sections.filter(
      (section) => section.type === "EXPERIENCE" || section.type === "PROJECTS",
    );
  }
  return sections.filter((section) => section.editable);
}

export function SuggestionCard({
  resumeId,
  analysisId,
  suggestion,
  sources,
  sections,
  canEdit,
}: SuggestionCardProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(
    suggestion.editedText ?? suggestion.suggestedText ?? suggestion.originalText ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [targetSectionId, setTargetSectionId] = useState(
    suggestion.targetSectionId ?? "",
  );
  const [saveText, setSaveText] = useState(
    suggestion.editedText ?? suggestion.suggestedText ?? "",
  );
  const [verified, setVerified] = useState(false);

  const sectionsForSave = useMemo(
    () => eligibleSections(sections, suggestion.targetField),
    [sections, suggestion.targetField],
  );
  const citations = sources.filter((source) => suggestion.sourceIds.includes(source.id));

  async function update(status: "ACCEPTED" | "EDITED" | "IGNORED" | "PENDING") {
    setPending(true);
    const result = await setSuggestionStateAction(
      resumeId,
      analysisId,
      suggestion.id,
      {
        status,
        ...(status === "EDITED" ? { editedText: editText.trim() } : {}),
      },
    );
    setPending(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setEditing(false);
    toast.success(
      status === "ACCEPTED"
        ? "Suggestion accepted. It was not applied to the resume."
        : status === "IGNORED"
          ? "Suggestion ignored."
          : status === "EDITED"
            ? "Edited suggestion saved to this analysis."
            : "Suggestion reset.",
    );
    router.refresh();
  }

  async function saveToResume() {
    if (!targetSectionId) {
      toast.error("Choose a resume section first.");
      return;
    }
    setSaving(true);
    const result = await saveSuggestionToResumeAction(
      resumeId,
      analysisId,
      suggestion.id,
      { sectionId: targetSectionId, text: saveText, verified },
    );
    setSaving(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setVerified(false);
    toast.success("Suggestion saved to the resume version you selected.");
    router.refresh();
  }

  return (
    <li className="rounded-lg border border-border bg-card p-5 shadow-subtle">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={PRIORITY_VARIANTS[suggestion.priority]}>
              {suggestion.priority} priority
            </Badge>
            <Badge variant="outline">{ANALYSIS_CATEGORY_LABELS[suggestion.category]}</Badge>
            <Badge variant={suggestionStatusVariant(suggestion.state)}>
              {suggestionStatusLabel(suggestion.state)}
            </Badge>
            {suggestion.requiresVerification ? (
              <Badge variant="warning">Needs your verification</Badge>
            ) : null}
          </div>
          <h4 className="font-semibold text-foreground">{suggestion.title}</h4>
        </div>
      </div>

      <div className="mt-3 space-y-3 text-sm">
        <p className="text-foreground">{suggestion.recommendation}</p>
        <p className="text-muted-foreground">{suggestion.rationale}</p>
        {suggestion.originalText ? (
          <blockquote className="rounded-md border-l-2 border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            {suggestion.originalText}
          </blockquote>
        ) : null}
        {citations.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>Source facts:</span>
            {citations.map((source) => (
              <a
                key={source.id}
                href={`#source-${source.id}`}
                className="rounded-full bg-accent px-2 py-0.5 text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {source.label}
              </a>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="default"
          disabled={pending}
          onClick={() => update("ACCEPTED")}
        >
          Accept
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => setEditing((value) => !value)}
          aria-expanded={editing}
        >
          Edit
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => update("IGNORED")}
        >
          Ignore
        </Button>
        {suggestion.state !== "PENDING" ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={pending}
            onClick={() => update("PENDING")}
          >
            Reset
          </Button>
        ) : null}
      </div>

      {editing ? (
        <div className="mt-4 space-y-3 rounded-md border border-border bg-muted/30 p-4">
          <FormField
            label="Your wording"
            htmlFor={`edit-${suggestion.id}`}
            hint="This stays in the analysis until you choose to save it."
          >
            <Textarea
              id={`edit-${suggestion.id}`}
              rows={3}
              value={editText}
              onChange={(event) => setEditText(event.target.value)}
              maxLength={4000}
            />
          </FormField>
          <Button
            type="button"
            size="sm"
            disabled={pending || !editText.trim()}
            onClick={() => update("EDITED")}
          >
            Save edited wording
          </Button>
        </div>
      ) : null}

      <div className="mt-4 space-y-3 border-t border-border pt-4">
        <p className="text-xs text-muted-foreground">
          Saving is the only step that changes a resume. Accepted and edited suggestions stay here until then.
        </p>
        {canEdit && sectionsForSave.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr]">
            <FormField label="Save to section" htmlFor={`save-section-${suggestion.id}`}>
              <Select
                id={`save-section-${suggestion.id}`}
                value={targetSectionId}
                onChange={(event) => setTargetSectionId(event.target.value)}
              >
                <option value="">Choose a section</option>
                {sectionsForSave.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.title || section.typeLabel}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Exact text" htmlFor={`save-text-${suggestion.id}`}>
              <Textarea
                id={`save-text-${suggestion.id}`}
                rows={2}
                value={saveText}
                onChange={(event) => setSaveText(event.target.value)}
                maxLength={4000}
                placeholder="Enter the wording you want on the resume."
              />
            </FormField>
            {suggestion.requiresVerification ? (
              <label className="flex items-start gap-2 text-xs text-muted-foreground sm:col-span-2">
                <Checkbox
                  checked={verified}
                  onChange={(event) => setVerified(event.target.checked)}
                  className="mt-0.5"
                />
                <span>I checked this text against my own records and it is accurate.</span>
              </label>
            ) : null}
            <div className="sm:col-span-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={saving || !targetSectionId || !saveText.trim()}
                onClick={saveToResume}
              >
                {saving ? "Saving…" : "Save to resume"}
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-warning">
            {canEdit
              ? "No matching editable section is available for this suggestion."
              : "This version is locked. Duplicate it in the resume editor before saving suggestions."}
          </p>
        )}
      </div>
    </li>
  );
}
