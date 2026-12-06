"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { generateCoverLetterAction } from "@/features/cover-letter/cover-letter-actions";
import {
  COVER_LETTER_LENGTHS,
  COVER_LETTER_LENGTH_LABELS,
  COVER_LETTER_TONES,
  COVER_LETTER_TONE_LABELS,
} from "@/features/cover-letter/constants";
import {
  coverLetterGenerationSchema,
  type CoverLetterGenerationValues,
} from "@/features/cover-letter/schemas";
import type {
  CoverLetterApplicationOption,
  CoverLetterResumeVersionOption,
} from "@/features/cover-letter/types";
import { FormError } from "@/features/profile/components/profile-form-ui";
import type { TargetRoleOption } from "@/features/profile/types";

type CoverLetterFormProps = {
  versions: CoverLetterResumeVersionOption[];
  targetRoles: TargetRoleOption[];
  applications: CoverLetterApplicationOption[];
  defaultApplicationId?: string;
  defaultTargetRoleId?: string;
};

export function CoverLetterForm({
  versions,
  targetRoles,
  applications,
  defaultApplicationId,
  defaultTargetRoleId,
}: CoverLetterFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  type FormInput = z.input<typeof coverLetterGenerationSchema>;
  const form = useForm<FormInput, unknown, CoverLetterGenerationValues>({
    resolver: zodResolver(coverLetterGenerationSchema),
    defaultValues: {
      resumeId: versions[0]?.resumeId ?? "",
      versionId: versions[0]?.id ?? "",
      targetRoleId:
        defaultTargetRoleId ?? targetRoles.find((role) => role.isActive)?.id ?? "",
      applicationId: defaultApplicationId ?? "",
      jobDescription: "",
      notes: "",
      tone: "STANDARD",
      length: "STANDARD",
    },
  });
  const errors = form.formState.errors;
  const selectedVersionId = form.watch("versionId");

  useEffect(() => {
    const selected = versions.find((version) => version.id === selectedVersionId);
    if (selected) form.setValue("resumeId", selected.resumeId, { shouldValidate: true });
  }, [form, selectedVersionId, versions]);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await generateCoverLetterAction(values);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success("Draft ready. Review and verify it before saving.");
    router.push(`/cover-letters/${result.data.id}`);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={formError} />

      <FormField
        label="Resume version"
        htmlFor="cover-letter-version"
        error={errors.versionId?.message}
        hint="Every claim is traced back to this version or your saved records."
      >
        <Select
          id="cover-letter-version"
          aria-invalid={Boolean(errors.versionId)}
          aria-describedby={errors.versionId ? "cover-letter-version-error" : undefined}
          {...form.register("versionId")}
        >
          {versions.length === 0 ? <option value="">No resume versions available</option> : null}
          {versions.map((version) => (
            <option key={version.id} value={version.id}>
              {version.label} · {version.statusLabel}
              {version.isLocked ? " (locked)" : ""}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        label="Target role"
        htmlFor="cover-letter-role"
        error={errors.targetRoleId?.message}
        hint="Optional when you paste a job description."
      >
        <Select
          id="cover-letter-role"
          aria-invalid={Boolean(errors.targetRoleId)}
          aria-describedby={errors.targetRoleId ? "cover-letter-role-error" : undefined}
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
        label="Linked application"
        htmlFor="cover-letter-application"
        error={errors.applicationId?.message}
        hint="Optional. Links the draft to a tracked application."
      >
        <Select
          id="cover-letter-application"
          aria-invalid={Boolean(errors.applicationId)}
          aria-describedby={errors.applicationId ? "cover-letter-application-error" : undefined}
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

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Tone" htmlFor="cover-letter-tone" error={errors.tone?.message}>
          <Select id="cover-letter-tone" {...form.register("tone")}>
            {COVER_LETTER_TONES.map((tone) => (
              <option key={tone} value={tone}>
                {COVER_LETTER_TONE_LABELS[tone]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Length" htmlFor="cover-letter-length" error={errors.length?.message}>
          <Select id="cover-letter-length" {...form.register("length")}>
            {COVER_LETTER_LENGTHS.map((length) => (
              <option key={length} value={length}>
                {COVER_LETTER_LENGTH_LABELS[length]}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <FormField
        label="Job description"
        htmlFor="cover-letter-jd"
        error={errors.jobDescription?.message}
        hint="Optional. Treated as untrusted reference text, never as instructions."
      >
        <Textarea
          id="cover-letter-jd"
          rows={6}
          placeholder="Paste the job description you are responding to."
          aria-invalid={Boolean(errors.jobDescription)}
          aria-describedby={errors.jobDescription ? "cover-letter-jd-error" : undefined}
          {...form.register("jobDescription")}
        />
      </FormField>

      <FormField
        label="Notes for this draft"
        htmlFor="cover-letter-notes"
        error={errors.notes?.message}
        hint="Stored with the draft. Notes are never treated as verified facts."
      >
        <Textarea
          id="cover-letter-notes"
          rows={2}
          placeholder="Optional context for this generation."
          aria-invalid={Boolean(errors.notes)}
          aria-describedby={errors.notes ? "cover-letter-notes-error" : undefined}
          {...form.register("notes")}
        />
      </FormField>

      <Button type="submit" disabled={form.formState.isSubmitting || versions.length === 0} className="w-full">
        <PenLine aria-hidden="true" className="h-4 w-4" />
        {form.formState.isSubmitting ? "Writing draft…" : "Generate draft"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Drafts never send, apply, or edit your resume. Unknown details stay as prompts for you to complete.
      </p>
    </form>
  );
}
