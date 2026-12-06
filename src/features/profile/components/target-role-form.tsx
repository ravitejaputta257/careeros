"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createTargetRoleAction,
  updateTargetRoleAction,
} from "@/features/profile/profile-actions";
import {
  FormActions,
  FormError,
} from "@/features/profile/components/profile-form-ui";
import {
  targetRoleFormSchema,
  type TargetRoleFormValues,
} from "@/features/profile/schemas";

const DEFAULT_VALUES: TargetRoleFormValues = {
  title: "",
  description: "",
  locationPreference: "",
  workMode: "",
  minSalary: "",
  maxSalary: "",
  currency: "INR",
  isActive: true,
  priority: "0",
  skills: "",
};

type TargetRoleFormProps = {
  mode: "create" | "edit";
  targetRoleId?: string;
  values?: TargetRoleFormValues;
};

export function TargetRoleForm({ mode, targetRoleId, values }: TargetRoleFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<TargetRoleFormValues>({
    resolver: zodResolver(targetRoleFormSchema),
    defaultValues: { ...DEFAULT_VALUES, ...values },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (input) => {
    setFormError(null);

    const result =
      mode === "edit" && targetRoleId
        ? await updateTargetRoleAction(targetRoleId, input)
        : await createTargetRoleAction(input);

    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }

    toast.success(mode === "edit" ? "Target role updated." : "Target role created.");
    form.reset(input);
    router.push(`/target-roles/${result.data.id}`);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormError message={formError} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Role title"
          htmlFor="target-title"
          error={errors.title?.message}
          className="sm:col-span-2"
        >
          <Input
            id="target-title"
            placeholder="Frontend Engineer"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "target-title-error" : undefined}
            {...form.register("title")}
          />
        </FormField>

        <FormField
          label="Description"
          htmlFor="target-description"
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <Textarea
            id="target-description"
            rows={4}
            placeholder="What kind of role are you targeting?"
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? "target-description-error" : undefined}
            {...form.register("description")}
          />
        </FormField>

        <FormField
          label="Location preference"
          htmlFor="target-location"
          error={errors.locationPreference?.message}
        >
          <Input
            id="target-location"
            placeholder="Bengaluru, India"
            aria-invalid={Boolean(errors.locationPreference)}
            aria-describedby={errors.locationPreference ? "target-location-error" : undefined}
            {...form.register("locationPreference")}
          />
        </FormField>

        <FormField label="Work mode" htmlFor="target-work-mode" error={errors.workMode?.message}>
          <Input
            id="target-work-mode"
            placeholder="Hybrid"
            aria-invalid={Boolean(errors.workMode)}
            aria-describedby={errors.workMode ? "target-work-mode-error" : undefined}
            {...form.register("workMode")}
          />
        </FormField>

        <FormField label="Minimum salary" htmlFor="target-min" error={errors.minSalary?.message}>
          <Input
            id="target-min"
            inputMode="decimal"
            placeholder="600000"
            aria-invalid={Boolean(errors.minSalary)}
            aria-describedby={errors.minSalary ? "target-min-error" : undefined}
            {...form.register("minSalary")}
          />
        </FormField>

        <FormField label="Maximum salary" htmlFor="target-max" error={errors.maxSalary?.message}>
          <Input
            id="target-max"
            inputMode="decimal"
            placeholder="900000"
            aria-invalid={Boolean(errors.maxSalary)}
            aria-describedby={errors.maxSalary ? "target-max-error" : undefined}
            {...form.register("maxSalary")}
          />
        </FormField>

        <FormField label="Currency" htmlFor="target-currency" error={errors.currency?.message}>
          <Input
            id="target-currency"
            maxLength={3}
            placeholder="INR"
            aria-invalid={Boolean(errors.currency)}
            aria-describedby={errors.currency ? "target-currency-error" : undefined}
            {...form.register("currency")}
          />
        </FormField>

        <FormField label="Priority" htmlFor="target-priority" error={errors.priority?.message}>
          <Input
            id="target-priority"
            type="number"
            step={1}
            aria-invalid={Boolean(errors.priority)}
            aria-describedby={errors.priority ? "target-priority-error" : undefined}
            {...form.register("priority")}
          />
        </FormField>

        <FormField
          label="Key skills"
          htmlFor="target-skills"
          error={errors.skills?.message}
          hint="Separate skills with commas."
          className="sm:col-span-2"
        >
          <Input
            id="target-skills"
            placeholder="React, TypeScript, Node.js"
            aria-invalid={Boolean(errors.skills)}
            aria-describedby={errors.skills ? "target-skills-error" : undefined}
            {...form.register("skills")}
          />
        </FormField>

        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <Checkbox {...form.register("isActive")} />
          Keep this target role active
        </label>
      </div>

      <FormActions
        saveLabel={mode === "edit" ? "Save changes" : "Create target role"}
        pending={form.formState.isSubmitting}
        onCancel={() => router.back()}
      />
    </form>
  );
}
