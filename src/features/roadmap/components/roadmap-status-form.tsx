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
import {
  ROADMAP_STATUSES,
  ROADMAP_STATUS_LABELS,
} from "@/features/roadmap/constants";
import { setRoadmapStatusAction } from "@/features/roadmap/roadmap-actions";
import {
  roadmapProgressUpdateSchema,
  type RoadmapProgressUpdateValues,
} from "@/features/roadmap/schemas";
import type { RoadmapStatusValue } from "@/features/roadmap/constants";
import { FormError } from "@/features/profile/components/profile-form-ui";

export function RoadmapStatusForm({
  roadmapId,
  status,
}: {
  roadmapId: string;
  status: RoadmapStatusValue;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<RoadmapProgressUpdateValues>({
    resolver: zodResolver(roadmapProgressUpdateSchema),
    defaultValues: { status },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await setRoadmapStatusAction(roadmapId, values);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success("Roadmap status saved.");
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 sm:flex-row sm:items-end">
      <FormField
        label="Roadmap status"
        htmlFor="roadmap-status"
        error={errors.status?.message}
        className="sm:max-w-xs sm:flex-1"
        hint="Save an explicit status before you start tracking tasks."
      >
        <Select id="roadmap-status" {...form.register("status")}>
          {ROADMAP_STATUSES.map((value) => (
            <option key={value} value={value}>
              {ROADMAP_STATUS_LABELS[value]}
            </option>
          ))}
        </Select>
      </FormField>
      <Button type="submit" disabled={form.formState.isSubmitting}>
        <Save aria-hidden="true" className="h-4 w-4" />
        {form.formState.isSubmitting ? "Saving…" : "Save status"}
      </Button>
      {formError ? <div className="sm:self-center"><FormError message={formError} /></div> : null}
    </form>
  );
}
