"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type TaskStatusValue,
} from "@/features/roadmap/constants";
import {
  setMilestoneProgressAction,
  setTaskProgressAction,
} from "@/features/roadmap/roadmap-actions";
import {
  taskProgressUpdateSchema,
  type TaskProgressUpdateValues,
} from "@/features/roadmap/schemas";
import { FormError } from "@/features/profile/components/profile-form-ui";

type ProgressFormProps = {
  roadmapId: string;
  targetId: string;
  kind: "task" | "milestone";
  status: TaskStatusValue;
  notes: string;
};

export function ProgressForm({ roadmapId, targetId, kind, status, notes }: ProgressFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const idPrefix = `roadmap-${kind}-${targetId}`;

  const form = useForm<TaskProgressUpdateValues>({
    resolver: zodResolver(taskProgressUpdateSchema),
    defaultValues: { status, notes },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result =
      kind === "task"
        ? await setTaskProgressAction(roadmapId, targetId, values)
        : await setMilestoneProgressAction(roadmapId, targetId, values);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(kind === "task" ? "Task progress saved." : "Milestone progress saved.");
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Status" htmlFor={`${idPrefix}-status`} error={errors.status?.message}>
          <Select id={`${idPrefix}-status`} {...form.register("status")}>
            {TASK_STATUSES.map((value) => (
              <option key={value} value={value}>
                {TASK_STATUS_LABELS[value]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Private note"
          htmlFor={`${idPrefix}-notes`}
          error={errors.notes?.message}
          hint="Optional. Leave blank to clear a saved note."
        >
          <Textarea
            id={`${idPrefix}-notes`}
            rows={2}
            maxLength={1000}
            placeholder="What did you finish or what is blocking you?"
            aria-invalid={Boolean(errors.notes)}
            aria-describedby={errors.notes ? `${idPrefix}-notes-error` : undefined}
            {...form.register("notes")}
          />
        </FormField>
      </div>
      <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
        <Save aria-hidden="true" className="h-4 w-4" />
        {form.formState.isSubmitting ? "Saving…" : "Save progress"}
      </Button>
    </form>
  );
}
