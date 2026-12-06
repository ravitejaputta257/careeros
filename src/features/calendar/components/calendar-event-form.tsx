"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CALENDAR_EVENT_STATUSES,
  CALENDAR_EVENT_STATUS_LABELS,
  CALENDAR_NOTICE,
  REMINDER_OFFSETS,
  REMINDER_OFFSET_LABELS,
} from "@/features/calendar/constants";
import {
  createCalendarEventAction,
  updateCalendarEventAction,
} from "@/features/calendar/calendar-actions";
import {
  calendarEventSchema,
  type CalendarEventFormInput,
} from "@/features/calendar/schemas";
import type { CalendarEventView } from "@/features/calendar/types";
import { FormError } from "@/features/profile/components/profile-form-ui";

type CalendarEventFormProps = {
  timeZone: string;
  event?: CalendarEventView;
  defaultLocalDateTime?: string;
};

const DURATIONS = [15, 30, 45, 60, 90, 120, 180, 240, 480] as const;

export function CalendarEventForm({
  timeZone,
  event,
  defaultLocalDateTime,
}: CalendarEventFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const formId = event ? `event-edit-${event.id}` : "event-create";

  const form = useForm<CalendarEventFormInput>({
    resolver: zodResolver(calendarEventSchema),
    defaultValues: {
      title: event?.title ?? "",
      localDateTime: defaultLocalDateTime ?? event?.startAt ?? "",
      timezone: event?.timezone ?? timeZone,
      allDay: event?.allDay ?? false,
      durationMinutes: event
        ? Math.max(
            15,
            Math.min(
              480,
              Math.round(
                (new Date(event.endAt).getTime() - new Date(event.startAt).getTime()) / 60_000,
              ),
            ),
          )
        : 60,
      status: event?.status === "CONFIRMED" ||
        event?.status === "TENTATIVE" ||
        event?.status === "CANCELED" ||
        event?.status === "COMPLETED"
        ? event.status
        : "CONFIRMED",
      description: event?.description ?? "",
      reminderMinutesBefore: event?.reminder?.minutesBefore ?? null,
    },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const payload = {
      ...values,
      title: values.title.trim(),
      description: values.description?.trim() || undefined,
      reminderMinutesBefore: values.reminderMinutesBefore ?? null,
    };
    const result = event
      ? await updateCalendarEventAction(event.id, payload)
      : await createCalendarEventAction(payload);

    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }

    toast.success(event ? "Event saved." : "Event created.");
    if (!event) {
      router.push(`/calendar/events/${result.data.id}`);
      return;
    }
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FormError message={formError} />

      <FormField label="Title" htmlFor={`${formId}-title`} error={errors.title?.message}>
        <Input
          id={`${formId}-title`}
          maxLength={255}
          placeholder="Portfolio review"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? `${formId}-title-error` : undefined}
          {...form.register("title")}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Date and time"
          htmlFor={`${formId}-start`}
          error={errors.localDateTime?.message}
        >
          <Input
            id={`${formId}-start`}
            type="datetime-local"
            aria-invalid={Boolean(errors.localDateTime)}
            aria-describedby={errors.localDateTime ? `${formId}-start-error` : undefined}
            {...form.register("localDateTime")}
          />
        </FormField>

        <FormField
          label="Time zone"
          htmlFor={`${formId}-timezone`}
          error={errors.timezone?.message}
          hint="IANA name, for example Asia/Kolkata."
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

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField
          label="Duration"
          htmlFor={`${formId}-duration`}
          error={errors.durationMinutes?.message}
        >
          <Select
            id={`${formId}-duration`}
            {...form.register("durationMinutes", { valueAsNumber: true })}
          >
            {DURATIONS.map((duration) => (
              <option key={duration} value={duration}>
                {duration} minutes
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Status" htmlFor={`${formId}-status`} error={errors.status?.message}>
          <Select id={`${formId}-status`} {...form.register("status")}>
            {CALENDAR_EVENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {CALENDAR_EVENT_STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
        </FormField>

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
      </div>

      <div className="flex items-center gap-3">
        <Checkbox
          id={`${formId}-all-day`}
          checked={form.watch("allDay") ?? false}
          onChange={(change) => form.setValue("allDay", change.target.checked)}
        />
        <label htmlFor={`${formId}-all-day`} className="text-sm text-foreground">
          All-day event
        </label>
      </div>

      <FormField
        label="Description"
        htmlFor={`${formId}-description`}
        error={errors.description?.message}
      >
        <Textarea
          id={`${formId}-description`}
          rows={4}
          maxLength={4000}
          placeholder="Agenda, preparation notes, or links"
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? `${formId}-description-error` : undefined}
          {...form.register("description")}
        />
      </FormField>

      <p className="text-xs text-muted-foreground">{CALENDAR_NOTICE}</p>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          <Save aria-hidden="true" className="h-4 w-4" />
          {form.formState.isSubmitting ? "Saving…" : event ? "Save event" : "Create event"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
