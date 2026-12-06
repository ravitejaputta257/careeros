"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  IMPORT_FIELD_MAX,
  IMPORT_TEXT_MAX,
  IMPORT_UNTRUSTED_TEXT_NOTICE,
} from "@/features/imports/constants";
import { createImportDraftAction } from "@/features/imports/imports-actions";
import {
  importDraftCreateSchema,
  type ImportDraftFormInput,
} from "@/features/imports/schemas";
import { FormError } from "@/features/profile/components/profile-form-ui";

export function ImportForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<ImportDraftFormInput>({
    resolver: zodResolver(importDraftCreateSchema),
    defaultValues: {
      titleHint: "",
      companyHint: "",
      sourceUrl: "",
      text: "",
    },
  });
  const errors = form.formState.errors;
  const text = form.watch("text") ?? "";

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await createImportDraftAction(values);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success("Job description saved as a draft.");
    router.push(`/imports/${result.data.id}`);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FormError message={formError} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Role title (optional)"
          htmlFor="import-title-hint"
          error={errors.titleHint?.message}
          hint="Only what you type here is used as a hint."
        >
          <Input
            id="import-title-hint"
            maxLength={IMPORT_FIELD_MAX}
            placeholder="Frontend engineer"
            aria-invalid={Boolean(errors.titleHint)}
            aria-describedby={errors.titleHint ? "import-title-hint-error" : undefined}
            {...form.register("titleHint")}
          />
        </FormField>

        <FormField
          label="Company (optional)"
          htmlFor="import-company-hint"
          error={errors.companyHint?.message}
          hint="Only what you type here is used as a hint."
        >
          <Input
            id="import-company-hint"
            maxLength={IMPORT_FIELD_MAX}
            placeholder="Example Labs"
            aria-invalid={Boolean(errors.companyHint)}
            aria-describedby={errors.companyHint ? "import-company-hint-error" : undefined}
            {...form.register("companyHint")}
          />
        </FormField>
      </div>

      <FormField
        label="Job posting URL (optional)"
        htmlFor="import-source-url"
        error={errors.sourceUrl?.message}
      >
        <Input
          id="import-source-url"
          type="url"
          inputMode="url"
          placeholder="https://example.com/careers/frontend-engineer"
          aria-invalid={Boolean(errors.sourceUrl)}
          aria-describedby={errors.sourceUrl ? "import-source-url-error" : undefined}
          {...form.register("sourceUrl")}
        />
      </FormField>

      <FormField
        label="Pasted job description"
        htmlFor="import-text"
        error={errors.text?.message}
        hint={IMPORT_UNTRUSTED_TEXT_NOTICE}
      >
        <Textarea
          id="import-text"
          rows={14}
          maxLength={IMPORT_TEXT_MAX}
          placeholder="Paste the job description here"
          aria-invalid={Boolean(errors.text)}
          aria-describedby={errors.text ? "import-text-error" : undefined}
          {...form.register("text")}
        />
      </FormField>

      <p className="text-xs text-muted-foreground" aria-live="polite">
        {text.length} / {IMPORT_TEXT_MAX} characters
      </p>

      <Button type="submit" disabled={form.formState.isSubmitting}>
        <Save aria-hidden="true" className="h-4 w-4" />
        {form.formState.isSubmitting ? "Saving…" : "Save import draft"}
      </Button>
    </form>
  );
}
