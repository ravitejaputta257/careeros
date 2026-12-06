"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  INTERVIEW_SESSION_MODES,
  INTERVIEW_SESSION_MODE_LABELS,
} from "@/features/interview/constants";
import { createInterviewSessionAction } from "@/features/interview/interview-actions";
import {
  interviewSessionCreateSchema,
  type InterviewSessionCreateValues,
} from "@/features/interview/schemas";
import type {
  InterviewApplicationOption,
  QuestionSetListItem,
} from "@/features/interview/types";
import { FormError } from "@/features/profile/components/profile-form-ui";

type SessionStartFormProps = {
  questionSets: QuestionSetListItem[];
  applications: InterviewApplicationOption[];
  defaultQuestionSetId?: string;
  defaultApplicationId?: string;
};

export function SessionStartForm({
  questionSets,
  applications,
  defaultQuestionSetId,
  defaultApplicationId,
}: SessionStartFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  type FormInput = z.input<typeof interviewSessionCreateSchema>;

  const form = useForm<FormInput, unknown, InterviewSessionCreateValues>({
    resolver: zodResolver(interviewSessionCreateSchema),
    defaultValues: {
      questionSetId: defaultQuestionSetId ?? questionSets[0]?.id ?? "",
      customPrompt: "",
      title: "",
      mode: "TEXT",
      applicationId: defaultApplicationId ?? "",
    },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await createInterviewSessionAction(values);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success("Practice session ready. Start it when you are ready.");
    router.push(`/interviews/sessions/${result.data.id}`);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={formError} />

      <FormField
        label="Curated question set"
        htmlFor="interview-question-set"
        error={errors.questionSetId?.message}
        hint="Optional when you provide a custom prompt."
      >
        <Select
          id="interview-question-set"
          aria-invalid={Boolean(errors.questionSetId)}
          aria-describedby={errors.questionSetId ? "interview-question-set-error" : undefined}
          {...form.register("questionSetId", {
            onChange: () => form.setValue("customPrompt", ""),
          })}
        >
          <option value="">No curated set</option>
          {questionSets.map((set) => (
            <option key={set.id} value={set.id}>
              {set.name} · {set.roleLabel}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        label="Custom prompt"
        htmlFor="interview-custom-prompt"
        error={errors.customPrompt?.message}
        hint="Use one question of your own instead of a curated set."
      >
        <Textarea
          id="interview-custom-prompt"
          rows={3}
          maxLength={1000}
          placeholder="Paste the question you want to practise."
          aria-invalid={Boolean(errors.customPrompt)}
          aria-describedby={errors.customPrompt ? "interview-custom-prompt-error" : undefined}
          {...form.register("customPrompt", {
            onChange: () => form.setValue("questionSetId", ""),
          })}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Session title" htmlFor="interview-session-title" error={errors.title?.message}>
          <Input
            id="interview-session-title"
            maxLength={255}
            placeholder="Optional label for this practice"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "interview-session-title-error" : undefined}
            {...form.register("title")}
          />
        </FormField>

        <FormField label="Mode" htmlFor="interview-session-mode" error={errors.mode?.message}>
          <Select id="interview-session-mode" {...form.register("mode")}>
            {INTERVIEW_SESSION_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {INTERVIEW_SESSION_MODE_LABELS[mode]}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <FormField
        label="Linked application"
        htmlFor="interview-session-application"
        error={errors.applicationId?.message}
        hint="Optional. Links this practice to a company and role you are tracking."
      >
        <Select
          id="interview-session-application"
          aria-invalid={Boolean(errors.applicationId)}
          aria-describedby={errors.applicationId ? "interview-session-application-error" : undefined}
          {...form.register("applicationId")}
        >
          <option value="">No application link</option>
          {applications.map((application) => (
            <option key={application.id} value={application.id}>
              {application.label}
            </option>
          ))}
        </Select>
      </FormField>

      <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
        <Play aria-hidden="true" className="h-4 w-4" />
        {form.formState.isSubmitting ? "Creating session…" : "Create practice session"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Sessions start only when you choose Start. CareerOS never submits an answer or application.
      </p>
    </form>
  );
}
