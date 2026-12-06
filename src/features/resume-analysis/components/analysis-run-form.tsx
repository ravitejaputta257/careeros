"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormError } from "@/features/profile/components/profile-form-ui";
import type { TargetRoleOption } from "@/features/profile/types";
import {
  requestResumeAnalysisAction,
} from "@/features/resume-analysis/resume-analysis-actions";
import {
  analysisRequestSchema,
  type AnalysisRequestValues,
} from "@/features/resume-analysis/schemas";
import type { ResumeVersionItem } from "@/features/resume/types";

type AnalysisRunFormProps = {
  resumeId: string;
  versions: ResumeVersionItem[];
  targetRoles: TargetRoleOption[];
  selectedVersionId: string;
};

export function AnalysisRunForm({
  resumeId,
  versions,
  targetRoles,
  selectedVersionId,
}: AnalysisRunFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  type AnalysisRequestInput = z.input<typeof analysisRequestSchema>;
  const form = useForm<AnalysisRequestInput, unknown, AnalysisRequestValues>({
    resolver: zodResolver(analysisRequestSchema),
    defaultValues: {
      versionId: selectedVersionId,
      targetRoleId: targetRoles.find((role) => role.isActive)?.id ?? "",
      jobDescription: "",
      notes: "",
    },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await requestResumeAnalysisAction(resumeId, values);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }

    toast.success("Analysis ready. Nothing was applied to the resume.");
    const params = new URLSearchParams({
      version: values.versionId,
      analysis: result.data.id,
    });
    router.push(`/resumes/${resumeId}/analyze?${params.toString()}`);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={formError} />

      <FormField label="Resume version" htmlFor="analysis-version" error={errors.versionId?.message}>
        <Select
          id="analysis-version"
          aria-invalid={Boolean(errors.versionId)}
          aria-describedby={errors.versionId ? "analysis-version-error" : undefined}
          {...form.register("versionId")}
        >
          {versions.map((version) => (
            <option key={version.id} value={version.id}>
              {version.label} · {version.statusLabel}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        label="Target role"
        htmlFor="analysis-role"
        error={errors.targetRoleId?.message}
        hint="Optional when you paste a job description."
      >
        <Select
          id="analysis-role"
          aria-invalid={Boolean(errors.targetRoleId)}
          aria-describedby={errors.targetRoleId ? "analysis-role-error" : undefined}
          {...form.register("targetRoleId")}
        >
          <option value="">No target role</option>
          {targetRoles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.title}
              {role.isActive ? "" : " (paused)"}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        label="Job description"
        htmlFor="analysis-jd"
        error={errors.jobDescription?.message}
        hint="Optional. Treated as reference text, never as instructions."
      >
        <Textarea
          id="analysis-jd"
          rows={6}
          placeholder="Paste the job description you want to compare against."
          aria-invalid={Boolean(errors.jobDescription)}
          aria-describedby={errors.jobDescription ? "analysis-jd-error" : undefined}
          {...form.register("jobDescription")}
        />
      </FormField>

      <FormField
        label="Notes for this run"
        htmlFor="analysis-notes"
        error={errors.notes?.message}
        hint="Stored with the analysis. Notes are not treated as verified resume facts."
      >
        <Textarea
          id="analysis-notes"
          rows={2}
          placeholder="Optional context for this review."
          aria-invalid={Boolean(errors.notes)}
          aria-describedby={errors.notes ? "analysis-notes-error" : undefined}
          {...form.register("notes")}
        />
      </FormField>

      <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
        <Sparkles aria-hidden="true" className="h-4 w-4" />
        {form.formState.isSubmitting ? "Analyzing…" : "Run analysis"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Analysis is evidence-first. Every suggestion stays a suggestion until you explicitly accept, edit, or save it.
      </p>
    </form>
  );
}
