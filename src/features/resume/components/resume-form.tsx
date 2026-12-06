"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { createResumeAction } from "@/features/resume/resume-actions";
import {
  FormActions,
  FormError,
} from "@/features/profile/components/profile-form-ui";
import {
  createResumeSchema,
  type CreateResumeValues,
} from "@/features/resume/schemas";
import type { ResumeTemplateItem } from "@/features/resume/types";
import type { ResumeTemplateKey } from "@/features/resume/constants";

const DEFAULT_VALUES: CreateResumeValues = {
  name: "",
  templateKey: "standard",
  startFromProfile: true,
  isDefault: false,
};

export function ResumeForm({ templates }: { templates: ResumeTemplateItem[] }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<CreateResumeValues>({
    resolver: zodResolver(createResumeSchema),
    defaultValues: DEFAULT_VALUES,
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (input) => {
    setFormError(null);
    const result = await createResumeAction(input);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success("Resume created.");
    router.push(`/resumes/${result.data.id}`);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormError message={formError} />

      <FormField label="Resume name" htmlFor="resume-name" error={errors.name?.message}>
        <Input
          id="resume-name"
          placeholder="Frontend Engineer resume"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "resume-name-error" : undefined}
          {...form.register("name")}
        />
      </FormField>

      <FormField
        label="Template"
        htmlFor="resume-template"
        error={errors.templateKey?.message}
        hint="Both templates are single-column and ATS-conscious."
      >
        <Select
          id="resume-template"
          aria-invalid={Boolean(errors.templateKey)}
          aria-describedby={errors.templateKey ? "resume-template-error" : undefined}
          {...form.register("templateKey")}
        >
          {templates.map((template) => (
            <option key={template.key} value={template.key as ResumeTemplateKey}>
              {template.name} — {template.description}
            </option>
          ))}
        </Select>
      </FormField>

      <div className="space-y-3 rounded-md border border-border bg-muted/30 p-4">
        <label className="flex items-start gap-2 text-sm">
          <Checkbox className="mt-0.5" {...form.register("startFromProfile")} />
          <span>
            Start from my profile facts
            <span className="block text-xs text-muted-foreground">
              Copies your current summary, experience, education, projects, skills, certifications,
              and links into this draft. Later profile edits will not silently change it.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <Checkbox className="mt-0.5" {...form.register("isDefault")} />
          <span>
            Make this my default resume
            <span className="block text-xs text-muted-foreground">
              Useful when you attach a resume to an application later.
            </span>
          </span>
        </label>
      </div>

      <FormActions
        saveLabel="Create resume"
        pending={form.formState.isSubmitting}
        onCancel={() => router.back()}
      />
    </form>
  );
}
