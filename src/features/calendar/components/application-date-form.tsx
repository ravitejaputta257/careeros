"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { CalendarPlus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  APPLICATION_DATE_KINDS,
  APPLICATION_DATE_KIND_LABELS,
  CALENDAR_NOTICE,
  REMINDER_OFFSETS,
  REMINDER_OFFSET_LABELS,
} from "@/features/calendar/constants";
import {
  deleteApplicationDateAction,
  setApplicationDateAction,
} from "@/features/calendar/calendar-actions";
import {
  applicationDateSchema,
  type ApplicationDateFormInput,
} from "@/features/calendar/schemas";
import type {
  ApplicationDateView,
  CalendarApplicationTargetView,
} from "@/features/calendar/types";
import { calendarReminderLabel } from "@/features/calendar/format";
import { FormError } from "@/features/profile/components/profile-form-ui";

type ApplicationDateFormProps = {
  applications: CalendarApplicationTargetView[];
  dates: ApplicationDateView[];
  timeZone: string;
  defaultApplicationId?: string;
  lockApplication?: boolean;
};

export function ApplicationDateForm({
  applications,
  dates,
  timeZone,
  defaultApplicationId,
  lockApplication = false,
}: ApplicationDateFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const formId = "application-date";

  const form = useForm<ApplicationDateFormInput>({
    resolver: zodResolver(applicationDateSchema),
    defaultValues: {
      applicationId: defaultApplicationId ?? applications[0]?.id ?? "",
      kind: "INTERVIEW",
      localDateTime: "",
      timezone: timeZone,
      description: "",
      reminderMinutesBefore: null,
    },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await setApplicationDateAction({
      ...values,
      description: values.description?.trim() || undefined,
      reminderMinutesBefore: values.reminderMinutesBefore ?? null,
    });

    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }

    toast.success(`${result.data.kindLabel} date saved.`);
    form.reset({
      ...form.getValues(),
      localDateTime: "",
      description: "",
      reminderMinutesBefore: null,
    });
    router.refresh();
  });

  async function remove(date: ApplicationDateView) {
    setFormError(null);
    setRemoving(date.eventId);
    const result = await deleteApplicationDateAction({
      applicationId: form.getValues("applicationId"),
      kind: date.kind,
    });
    setRemoving(null);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(`${date.kindLabel} date removed.`);
    router.refresh();
  }

  if (applications.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Add an application before scheduling an interview or follow-up date.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <FormError message={formError} />

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Application"
            htmlFor={`${formId}-application`}
            error={errors.applicationId?.message}
          >
            <Select
              id={`${formId}-application`}
              disabled={lockApplication}
              aria-invalid={Boolean(errors.applicationId)}
              aria-describedby={
                errors.applicationId ? `${formId}-application-error` : undefined
              }
              {...form.register("applicationId")}
            >
              {applications.map((application) => (
                <option key={application.id} value={application.id}>
                  {application.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Type" htmlFor={`${formId}-kind`} error={errors.kind?.message}>
            <Select id={`${formId}-kind`} {...form.register("kind")}>
              {APPLICATION_DATE_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {APPLICATION_DATE_KIND_LABELS[kind]}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Date and time"
            htmlFor={`${formId}-start`}
            error={errors.localDateTime?.message}
          >
            <Input
              id={`${formId}-start`}
              type="datetime-local"
              required
              aria-invalid={Boolean(errors.localDateTime)}
              aria-describedby={errors.localDateTime ? `${formId}-start-error` : undefined}
              {...form.register("localDateTime")}
            />
          </FormField>

          <FormField
            label="Time zone"
            htmlFor={`${formId}-timezone`}
            error={errors.timezone?.message}
          >
            <Input
              id={`${formId}-timezone`}
              maxLength={64}
              aria-invalid={Boolean(errors.timezone)}
              aria-describedby={errors.timezone ? `${formId}-timezone-error` : undefined}
              {...form.register("timezone")}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Reminder"
            htmlFor={`${formId}-reminder`}
            error={errors.reminderMinutesBefore?.message}
          >
            <Select
              id={`${formId}-reminder`}
              value={String(form.watch("reminderMinutesBefore") ?? "")}
              onChange={(change) =>
                form.setValue(
                  "reminderMinutesBefore",
                  change.target.value === "" ? null : Number(change.target.value),
                  { shouldValidate: true },
                )
              }
            >
              <option value="">No reminder</option>
              {REMINDER_OFFSETS.map((offset) => (
                <option key={offset} value={offset}>
                  {REMINDER_OFFSET_LABELS[offset]}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Notes"
            htmlFor={`${formId}-description`}
            error={errors.description?.message}
          >
            <Textarea
              id={`${formId}-description`}
              rows={2}
              maxLength={4000}
              placeholder="Interviewer name, round, agenda"
              {...form.register("description")}
            />
          </FormField>
        </div>

        <p className="text-xs text-muted-foreground">{CALENDAR_NOTICE}</p>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          <CalendarPlus aria-hidden="true" className="h-4 w-4" />
          {form.formState.isSubmitting ? "Saving…" : "Save date"}
        </Button>
      </form>

      {dates.length > 0 ? (
        <div className="space-y-2">
          <p className="text-sm font-medium">Scheduled dates</p>
          <ul className="space-y-2">
            {dates.map((date) => (
              <li
                key={date.eventId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-4 py-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{date.kindLabel}</Badge>
                    <span className="text-sm font-medium">{date.startLabel}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {calendarReminderLabel(date.reminderMinutesBefore)}
                    {date.description ? ` · ${date.description}` : ""}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={removing === date.eventId}
                  onClick={() => remove(date)}
                  aria-label={`Remove ${date.kindLabel} date`}
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
