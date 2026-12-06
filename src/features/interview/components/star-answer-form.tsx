"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { saveInterviewAnswerAction } from "@/features/interview/interview-actions";
import {
  interviewAnswerSaveSchema,
  type InterviewAnswerSaveValues,
  type InterviewStarFields,
} from "@/features/interview/schemas";
import type { InterviewAnswerView, InterviewSessionDetail } from "@/features/interview/types";

const EMPTY_STAR: InterviewStarFields = {
  situation: "",
  task: "",
  action: "",
  result: "",
  reflection: "",
};

const FIELDS: Array<{ key: keyof InterviewStarFields; label: string; hint: string }> = [
  {
    key: "situation",
    label: "Situation",
    hint: "What was the context?",
  },
  {
    key: "task",
    label: "Task",
    hint: "What were you responsible for?",
  },
  {
    key: "action",
    label: "Action",
    hint: "What did you personally do?",
  },
  {
    key: "result",
    label: "Result",
    hint: "What changed because of your actions?",
  },
  {
    key: "reflection",
    label: "Reflection",
    hint: "What would you repeat or change next time?",
  },
];

export function StarAnswerForm({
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
  const [seconds, setSeconds] = useState(answer.timeSpentSec);
  const [pending, setPending] = useState(false);
  const form = useForm<InterviewAnswerSaveValues>({
    resolver: zodResolver(interviewAnswerSaveSchema),
    defaultValues: {
      ...(answer.star ?? EMPTY_STAR),
      timeSpentSec: answer.timeSpentSec,
    },
  });
  const errors = form.formState.errors;

  useEffect(() => {
    if (!active) return;
    const interval = window.setInterval(() => {
      setSeconds((current) => Math.min(36000, current + 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [active]);

  const onSubmit = form.handleSubmit(async (values) => {
    setPending(true);
    const result = await saveInterviewAnswerAction(sessionId, answer.id, {
      ...values,
      timeSpentSec: seconds,
    });
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("STAR answer saved.");
    onSaved(result.data);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {FIELDS.map((field) => (
        <FormField
          key={field.key}
          label={field.label}
          htmlFor={`star-${answer.id}-${field.key}`}
          error={errors[field.key]?.message}
          hint={field.hint}
        >
          <Textarea
            id={`star-${answer.id}-${field.key}`}
            rows={3}
            maxLength={2000}
            placeholder={field.hint}
            aria-invalid={Boolean(errors[field.key])}
            aria-describedby={
              errors[field.key] ? `star-${answer.id}-${field.key}-error` : undefined
            }
            {...form.register(field.key)}
          />
        </FormField>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={pending || !active}>
          <Save aria-hidden="true" className="h-4 w-4" />
          {pending ? "Saving…" : answer.star ? "Update answer" : "Save answer"}
        </Button>
        <span className="text-xs text-muted-foreground">
          {answer.star ? `Last saved ${answer.updatedLabel}` : "All five sections are required to save."}
        </span>
      </div>
    </form>
  );
}
