"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import {
  INTERVIEW_RUBRIC_CRITERIA,
  INTERVIEW_RUBRIC_SCALE,
} from "@/features/interview/constants";
import { saveInterviewSelfAssessmentAction } from "@/features/interview/interview-actions";
import {
  interviewSelfAssessmentSchema,
  type InterviewSelfAssessmentValues,
} from "@/features/interview/schemas";
import type { InterviewAnswerView, InterviewSessionDetail } from "@/features/interview/types";

function defaultRating(
  answer: InterviewAnswerView,
  key: (typeof INTERVIEW_RUBRIC_CRITERIA)[number]["key"],
): number {
  const criterion = answer.feedback?.rubric.criteria.find((item) => item.key === key);
  return criterion?.rating ?? 3;
}

export function SelfAssessmentForm({
  sessionId,
  answer,
  active,
  onSaved,
}: {
  sessionId: string;
  answer: InterviewAnswerView;
  active: boolean;
  onSaved: (detail: InterviewSessionDetail) => void;
}) {
  const [pending, setPending] = useState(false);
  const form = useForm<InterviewSelfAssessmentValues>({
    resolver: zodResolver(interviewSelfAssessmentSchema),
    defaultValues: {
      clarity: defaultRating(answer, "clarity"),
      relevance: defaultRating(answer, "relevance"),
      evidence: defaultRating(answer, "evidence"),
      confidence: defaultRating(answer, "confidence"),
      notes: answer.feedback?.rubric.notes ?? "",
    },
  });
  const errors = form.formState.errors;
  const canAssess = active && answer.answer.trim().length > 0;

  const onSubmit = form.handleSubmit(async (values) => {
    setPending(true);
    const result = await saveInterviewSelfAssessmentAction(sessionId, answer.id, values);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Self-assessment saved.");
    onSaved(result.data);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {INTERVIEW_RUBRIC_CRITERIA.map((criterion) => (
          <Controller
            key={criterion.key}
            control={form.control}
            name={criterion.key}
            render={({ field }) => (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{criterion.label}</legend>
                <p className="text-xs text-muted-foreground">{criterion.description}</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={criterion.label}>
                  {Array.from(
                    { length: INTERVIEW_RUBRIC_SCALE.max - INTERVIEW_RUBRIC_SCALE.min + 1 },
                    (_, index) => INTERVIEW_RUBRIC_SCALE.min + index,
                  ).map((value) => (
                    <label
                      key={value}
                      className="flex cursor-pointer items-center gap-1 rounded-md border border-border px-2 py-1 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10"
                    >
                      <input
                        type="radio"
                        name={`${answer.id}-${criterion.key}`}
                        value={value}
                        checked={field.value === value}
                        onChange={() => field.onChange(value)}
                        onBlur={field.onBlur}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      {value}
                    </label>
                  ))}
                </div>
                {errors[criterion.key]?.message ? (
                  <p role="alert" className="text-xs text-destructive">
                    {errors[criterion.key]?.message}
                  </p>
                ) : null}
              </fieldset>
            )}
          />
        ))}
      </div>

      <FormField
        label="Assessment notes"
        htmlFor={`assessment-notes-${answer.id}`}
        error={errors.notes?.message}
        hint="Optional. What should you improve before the next attempt?"
      >
        <Textarea
          id={`assessment-notes-${answer.id}`}
          rows={2}
          maxLength={2000}
          placeholder="Specific notes for this answer"
          aria-invalid={Boolean(errors.notes)}
          aria-describedby={errors.notes ? `assessment-notes-${answer.id}-error` : undefined}
          {...form.register("notes")}
        />
      </FormField>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" variant="outline" disabled={pending || !canAssess}>
          <ClipboardCheck aria-hidden="true" className="h-4 w-4" />
          {pending ? "Saving…" : answer.feedback ? "Update assessment" : "Save self-assessment"}
        </Button>
        {!answer.answer.trim() ? (
          <span className="text-xs text-muted-foreground">Save the STAR answer first.</span>
        ) : answer.feedback ? (
          <span className="text-xs text-muted-foreground">
            Overall {answer.feedback.overallScore.toFixed(2)} / 5 · {answer.feedback.createdLabel}
          </span>
        ) : null}
      </div>
    </form>
  );
}
