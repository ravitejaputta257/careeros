"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { BriefcaseBusiness } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { APPLICATION_SOURCES } from "@/features/applications/constants";
import {
  IMPORT_APPLICATION_DESCRIPTION_MAX,
  IMPORT_APPLICATION_NOTICE,
  IMPORT_FIELD_MAX,
} from "@/features/imports/constants";
import { createApplicationFromImportAction } from "@/features/imports/imports-actions";
import {
  applicationFromImportSchema,
  type ApplicationFromImportFormInput,
} from "@/features/imports/schemas";
import { FormError } from "@/features/profile/components/profile-form-ui";
import { humanizeEnum } from "@/lib/format";

type ApplicationFromImportFormProps = {
  importId: string;
  defaults: {
    companyHint: string | null;
    titleHint: string | null;
    sourceUrl: string | null;
  };
};

export function ApplicationFromImportForm({
  importId,
  defaults,
}: ApplicationFromImportFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<ApplicationFromImportFormInput>({
    resolver: zodResolver(applicationFromImportSchema),
    defaultValues: {
      companyName: defaults.companyHint ?? "",
      title: defaults.titleHint ?? "",
      source: "OTHER",
      appliedAt: "",
      sourceUrl: defaults.sourceUrl ?? "",
      description: "",
    },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await createApplicationFromImportAction(importId, values);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success("Application created from the import draft.");
    router.push(`/applications/${result.data.id}`);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormError message={formError} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Company" htmlFor="import-application-company" error={errors.companyName?.message}>
          <Input
            id="import-application-company"
            maxLength={IMPORT_FIELD_MAX}
            placeholder="Example Labs"
            aria-invalid={Boolean(errors.companyName)}
            aria-describedby={errors.companyName ? "import-application-company-error" : undefined}
            {...form.register("companyName")}
          />
        </FormField>

        <FormField label="Role title" htmlFor="import-application-title" error={errors.title?.message}>
          <Input
            id="import-application-title"
            maxLength={IMPORT_FIELD_MAX}
            placeholder="Frontend engineer"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "import-application-title-error" : undefined}
            {...form.register("title")}
          />
        </FormField>

        <FormField label="Source" htmlFor="import-application-source" error={errors.source?.message}>
          <Select id="import-application-source" {...form.register("source")}>
            {APPLICATION_SOURCES.map((source) => (
              <option key={source} value={source}>
                {humanizeEnum(source)}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Applied on" htmlFor="import-application-date" error={errors.appliedAt?.message}>
          <Input
            id="import-application-date"
            type="date"
            aria-invalid={Boolean(errors.appliedAt)}
            aria-describedby={errors.appliedAt ? "import-application-date-error" : undefined}
            {...form.register("appliedAt")}
          />
        </FormField>
      </div>

      <FormField label="Job posting URL" htmlFor="import-application-url" error={errors.sourceUrl?.message}>
        <Input
          id="import-application-url"
          type="url"
          inputMode="url"
          placeholder="https://example.com/careers/frontend-engineer"
          aria-invalid={Boolean(errors.sourceUrl)}
          aria-describedby={errors.sourceUrl ? "import-application-url-error" : undefined}
          {...form.register("sourceUrl")}
        />
      </FormField>

      <FormField
        label="Short summary"
        htmlFor="import-application-description"
        error={errors.description?.message}
        hint={IMPORT_APPLICATION_NOTICE}
      >
        <Textarea
          id="import-application-description"
          rows={5}
          maxLength={IMPORT_APPLICATION_DESCRIPTION_MAX}
          placeholder="Optional summary for the application record"
          aria-invalid={Boolean(errors.description)}
          aria-describedby={
            errors.description ? "import-application-description-error" : undefined
          }
          {...form.register("description")}
        />
      </FormField>

      <Button type="submit" disabled={form.formState.isSubmitting}>
        <BriefcaseBusiness aria-hidden="true" className="h-4 w-4" />
        {form.formState.isSubmitting ? "Creating…" : "Create application"}
      </Button>
    </form>
  );
}
