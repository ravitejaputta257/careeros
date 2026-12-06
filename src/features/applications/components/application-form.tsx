"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createApplicationAction, updateApplicationAction } from "@/features/applications/application-actions";
import {
  APPLICATION_OUTCOMES,
  APPLICATION_SOURCES,
  APPLICATION_STAGES,
} from "@/features/applications/constants";
import { FormField } from "@/components/ui/form-field";
import {
  applicationFormSchema,
  type ApplicationFormValues,
} from "@/features/applications/schemas";
import { humanizeEnum } from "@/lib/format";

type ApplicationFormProps = {
  mode: "create" | "edit";
  applicationId?: string;
  values?: Partial<ApplicationFormValues>;
};

const DEFAULT_VALUES: ApplicationFormValues = {
  companyName: "",
  title: "",
  stage: "SAVED",
  source: "OTHER",
  appliedAt: "",
  location: "",
  workMode: "",
  salaryMin: "",
  salaryMax: "",
  currency: "INR",
  sourceUrl: "",
  description: "",
  outcome: "NONE",
  priority: "0",
};

export function ApplicationForm({ mode, applicationId, values }: ApplicationFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: { ...DEFAULT_VALUES, ...values },
  });

  const onSubmit = form.handleSubmit(async (input) => {
    setFormError(null);

    const result =
      mode === "create"
        ? await createApplicationAction(input)
        : await updateApplicationAction(applicationId ?? "", input);

    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }

    toast.success(mode === "create" ? "Application created." : "Application updated.");
    router.push(`/applications/${result.data.id}`);
    router.refresh();
  });

  const errors = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {formError ? (
        <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {formError}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Company" htmlFor="companyName" error={errors.companyName?.message}>
          <Input
            id="companyName"
            placeholder="Acme Corp"
            aria-invalid={Boolean(errors.companyName)}
            aria-describedby={errors.companyName ? "companyName-error" : undefined}
            {...form.register("companyName")}
          />
        </FormField>

        <FormField label="Role title" htmlFor="title" error={errors.title?.message}>
          <Input
            id="title"
            placeholder="Frontend Engineer"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "title-error" : undefined}
            {...form.register("title")}
          />
        </FormField>

        <FormField label="Stage" htmlFor="stage" error={errors.stage?.message}>
          <Select id="stage" {...form.register("stage")}>
            {APPLICATION_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {humanizeEnum(stage)}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Source" htmlFor="source" error={errors.source?.message}>
          <Select id="source" {...form.register("source")}>
            {APPLICATION_SOURCES.map((source) => (
              <option key={source} value={source}>
                {humanizeEnum(source)}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Applied date" htmlFor="appliedAt" error={errors.appliedAt?.message}>
          <Input
            id="appliedAt"
            type="date"
            aria-invalid={Boolean(errors.appliedAt)}
            aria-describedby={errors.appliedAt ? "appliedAt-error" : undefined}
            {...form.register("appliedAt")}
          />
        </FormField>

        <FormField label="Location" htmlFor="location" error={errors.location?.message}>
          <Input
            id="location"
            placeholder="Bengaluru, India"
            aria-invalid={Boolean(errors.location)}
            aria-describedby={errors.location ? "location-error" : undefined}
            {...form.register("location")}
          />
        </FormField>

        <FormField label="Work mode" htmlFor="workMode" error={errors.workMode?.message}>
          <Input
            id="workMode"
            placeholder="Remote"
            aria-invalid={Boolean(errors.workMode)}
            aria-describedby={errors.workMode ? "workMode-error" : undefined}
            {...form.register("workMode")}
          />
        </FormField>

        <FormField label="Priority" htmlFor="priority" error={errors.priority?.message}>
          <Input
            id="priority"
            type="number"
            min={-100}
            max={100}
            step={1}
            aria-invalid={Boolean(errors.priority)}
            aria-describedby={errors.priority ? "priority-error" : undefined}
            {...form.register("priority")}
          />
        </FormField>

        <FormField label="Minimum salary" htmlFor="salaryMin" error={errors.salaryMin?.message}>
          <Input
            id="salaryMin"
            inputMode="decimal"
            placeholder="600000"
            aria-invalid={Boolean(errors.salaryMin)}
            aria-describedby={errors.salaryMin ? "salaryMin-error" : undefined}
            {...form.register("salaryMin")}
          />
        </FormField>

        <FormField label="Maximum salary" htmlFor="salaryMax" error={errors.salaryMax?.message}>
          <Input
            id="salaryMax"
            inputMode="decimal"
            placeholder="900000"
            aria-invalid={Boolean(errors.salaryMax)}
            aria-describedby={errors.salaryMax ? "salaryMax-error" : undefined}
            {...form.register("salaryMax")}
          />
        </FormField>

        <FormField label="Currency" htmlFor="currency" error={errors.currency?.message}>
          <Input
            id="currency"
            maxLength={3}
            placeholder="INR"
            aria-invalid={Boolean(errors.currency)}
            aria-describedby={errors.currency ? "currency-error" : undefined}
            {...form.register("currency")}
          />
        </FormField>

        <FormField label="Outcome" htmlFor="outcome" error={errors.outcome?.message}>
          <Select id="outcome" {...form.register("outcome")}>
            {APPLICATION_OUTCOMES.map((outcome) => (
              <option key={outcome} value={outcome}>
                {humanizeEnum(outcome)}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          label="Job posting URL"
          htmlFor="sourceUrl"
          error={errors.sourceUrl?.message}
          className="sm:col-span-2"
        >
          <Input
            id="sourceUrl"
            type="url"
            placeholder="https://..."
            aria-invalid={Boolean(errors.sourceUrl)}
            aria-describedby={errors.sourceUrl ? "sourceUrl-error" : undefined}
            {...form.register("sourceUrl")}
          />
        </FormField>

        <FormField
          label="Description"
          htmlFor="description"
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <Textarea
            id="description"
            rows={5}
            placeholder="Role summary, requirements, or notes..."
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? "description-error" : undefined}
            {...form.register("description")}
          />
        </FormField>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting
            ? mode === "create"
              ? "Creating..."
              : "Saving..."
            : mode === "create"
              ? "Create application"
              : "Save changes"}
        </Button>
        <Button asChild variant="ghost">
          <Link href={applicationId ? `/applications/${applicationId}` : "/applications"}>
            Cancel
          </Link>
        </Button>
      </div>
    </form>
  );
}
