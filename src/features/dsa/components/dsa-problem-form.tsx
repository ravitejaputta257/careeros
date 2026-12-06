"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  DSA_DIFFICULTIES,
  DSA_DIFFICULTY_LABELS,
  DSA_PLATFORMS,
  DSA_PLATFORM_LABELS,
  DSA_SAFETY_REMINDER,
  DSA_STATUSES,
  DSA_STATUS_LABELS,
} from "@/features/dsa/constants";
import {
  createDsaProblemAction,
  updateDsaProblemAction,
} from "@/features/dsa/dsa-actions";
import {
  dsaProblemCreateSchema,
  type DsaProblemCreateValues,
} from "@/features/dsa/schemas";
import type { DsaProblemDetail, DsaTopicView } from "@/features/dsa/types";
import { FormError } from "@/features/profile/components/profile-form-ui";

type DsaProblemFormProps = {
  topics: DsaTopicView[];
  problemId?: string;
  initialProblem?: DsaProblemDetail;
  onSaved?: (problem: DsaProblemDetail) => void;
};

function dateInputValue(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : "";
}

export function DsaProblemForm({
  topics,
  problemId,
  initialProblem,
  onSaved,
}: DsaProblemFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  type FormInput = z.input<typeof dsaProblemCreateSchema>;

  const form = useForm<FormInput, unknown, DsaProblemCreateValues>({
    resolver: zodResolver(dsaProblemCreateSchema),
    defaultValues: {
      title: initialProblem?.title ?? "",
      platform: initialProblem?.platform ?? "LEETCODE",
      externalId: initialProblem?.externalId ?? "",
      url: initialProblem?.url ?? "",
      difficulty: initialProblem?.difficulty ?? "EASY",
      status: initialProblem?.status ?? "NOT_STARTED",
      pattern: initialProblem?.pattern ?? "",
      topicIds: initialProblem?.topics.map((topic) => topic.id) ?? [],
      notes: initialProblem?.notes ?? "",
      hint: initialProblem?.hint ?? "",
      solvedAt: dateInputValue(initialProblem?.solvedAtIso),
      nextReviewDate: dateInputValue(initialProblem?.nextReviewDateIso),
    },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);

    if (!problemId) {
      const created = await createDsaProblemAction(values);
      if (!created.ok) {
        setFormError(created.error);
        toast.error(created.error);
        return;
      }
      toast.success("DSA problem added.");
      router.push(`/dsa/${created.data.id}`);
      router.refresh();
      return;
    }

    const updated = await updateDsaProblemAction(problemId, values);
    if (!updated.ok) {
      setFormError(updated.error);
      toast.error(updated.error);
      return;
    }
    toast.success("DSA problem saved.");
    onSaved?.(updated.data);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormError message={formError} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Title" htmlFor="dsa-title" error={errors.title?.message}>
          <Input
            id="dsa-title"
            maxLength={255}
            placeholder="Two Sum"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "dsa-title-error" : undefined}
            {...form.register("title")}
          />
        </FormField>

        <FormField label="Platform" htmlFor="dsa-platform" error={errors.platform?.message}>
          <Select id="dsa-platform" {...form.register("platform")}>
            {DSA_PLATFORMS.map((platform) => (
              <option key={platform} value={platform}>
                {DSA_PLATFORM_LABELS[platform]}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          label="External ID"
          htmlFor="dsa-external-id"
          error={errors.externalId?.message}
          hint="Optional platform-specific question number or slug."
        >
          <Input
            id="dsa-external-id"
            maxLength={100}
            placeholder="1"
            aria-invalid={Boolean(errors.externalId)}
            aria-describedby={errors.externalId ? "dsa-external-id-error" : undefined}
            {...form.register("externalId")}
          />
        </FormField>

        <FormField
          label="Problem URL"
          htmlFor="dsa-url"
          error={errors.url?.message}
          hint="Optional link to the public problem statement."
        >
          <Input
            id="dsa-url"
            type="url"
            maxLength={2048}
            placeholder="https://…"
            aria-invalid={Boolean(errors.url)}
            aria-describedby={errors.url ? "dsa-url-error" : undefined}
            {...form.register("url")}
          />
        </FormField>

        <FormField label="Difficulty" htmlFor="dsa-difficulty" error={errors.difficulty?.message}>
          <Select id="dsa-difficulty" {...form.register("difficulty")}>
            {DSA_DIFFICULTIES.map((difficulty) => (
              <option key={difficulty} value={difficulty}>
                {DSA_DIFFICULTY_LABELS[difficulty]}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Status" htmlFor="dsa-status" error={errors.status?.message}>
          <Select id="dsa-status" {...form.register("status")}>
            {DSA_STATUSES.map((status) => (
              <option key={status} value={status}>
                {DSA_STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          label="Date solved"
          htmlFor="dsa-solved-at"
          error={errors.solvedAt?.message}
          hint="Required when status is Solved or Mastered. Leave blank otherwise."
        >
          <Input
            id="dsa-solved-at"
            type="date"
            aria-invalid={Boolean(errors.solvedAt)}
            aria-describedby={errors.solvedAt ? "dsa-solved-at-error" : undefined}
            {...form.register("solvedAt")}
          />
        </FormField>

        <FormField
          label="Next review date"
          htmlFor="dsa-next-review"
          error={errors.nextReviewDate?.message}
          hint="Clearing this date removes the active revision."
        >
          <Input
            id="dsa-next-review"
            type="date"
            aria-invalid={Boolean(errors.nextReviewDate)}
            aria-describedby={errors.nextReviewDate ? "dsa-next-review-error" : undefined}
            {...form.register("nextReviewDate")}
          />
        </FormField>
      </div>

      <FormField
        label="Primary pattern"
        htmlFor="dsa-pattern"
        error={errors.pattern?.message}
        hint="Free-text pattern such as two pointers or sliding window."
      >
        <Input
          id="dsa-pattern"
          list="dsa-pattern-options"
          maxLength={255}
          placeholder="Hash map"
          aria-invalid={Boolean(errors.pattern)}
          aria-describedby={errors.pattern ? "dsa-pattern-error" : undefined}
          {...form.register("pattern")}
        />
        <datalist id="dsa-pattern-options">
          {topics.map((topic) => (
            <option key={topic.id} value={topic.name} />
          ))}
        </datalist>
      </FormField>

      <FormField
        label="Topic tags"
        htmlFor={topics[0] ? `dsa-topic-${topics[0].id}` : "dsa-topics"}
        error={errors.topicIds?.message}
        hint="Choose from the curated catalogue. Progress is calculated from these tags."
      >
        <div className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Topic tags">
          {topics.map((topic) => (
            <label key={topic.id} className="flex items-start gap-2 text-sm">
              <Checkbox
                id={`dsa-topic-${topic.id}`}
                value={topic.id}
                {...form.register("topicIds")}
              />
              <span>{topic.name}</span>
            </label>
          ))}
        </div>
      </FormField>

      <FormField
        label="Private notes"
        htmlFor="dsa-notes"
        error={errors.notes?.message}
        hint="Your own explanation, edge cases, or mistakes."
      >
        <Textarea
          id="dsa-notes"
          rows={5}
          maxLength={4000}
          placeholder="Write the approach in your own words…"
          aria-invalid={Boolean(errors.notes)}
          aria-describedby={errors.notes ? "dsa-notes-error" : undefined}
          {...form.register("notes")}
        />
      </FormField>

      <FormField
        label="Hint to yourself"
        htmlFor="dsa-hint"
        error={errors.hint?.message}
        hint="A short nudge for the next revision. Not shown anywhere else."
      >
        <Textarea
          id="dsa-hint"
          rows={3}
          maxLength={4000}
          placeholder="Remember to handle the empty array first."
          aria-invalid={Boolean(errors.hint)}
          aria-describedby={errors.hint ? "dsa-hint-error" : undefined}
          {...form.register("hint")}
        />
      </FormField>

      <p className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground" role="note">
        {DSA_SAFETY_REMINDER}
      </p>

      <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
        <Save aria-hidden="true" className="h-4 w-4" />
        {form.formState.isSubmitting
          ? "Saving…"
          : problemId
            ? "Save problem"
            : "Add DSA problem"}
      </Button>
    </form>
  );
}
