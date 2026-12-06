import {
  CALENDAR_EVENT_STATUS_LABELS,
  type CalendarEventStatusValue,
  type CalendarItemKind,
} from "@/features/calendar/constants";
import { REMINDER_OFFSET_LABELS } from "@/features/calendar/constants";
import { formatDateTime } from "@/lib/date";

export type CalendarBadgeVariant =
  | "default"
  | "secondary"
  | "success"
  | "warning"
  | "destructive"
  | "outline";

export function calendarItemVariant(kind: CalendarItemKind): CalendarBadgeVariant {
  switch (kind) {
    case "APPLICATION_INTERVIEW":
    case "INTERVIEW_SESSION":
      return "warning";
    case "APPLICATION_FOLLOW_UP":
    case "APPLICATION":
      return "default";
    case "DSA_REVISION":
    case "ROADMAP_REVISION":
    case "NOTE_REVISION":
    case "ANSWER_REVISION":
      return "success";
    default:
      return "outline";
  }
}

const STATUS_LABELS: Record<string, string> = {
  ...CALENDAR_EVENT_STATUS_LABELS,
  SCHEDULED: "Scheduled",
  DUE: "Due",
  COMPLETED: "Completed",
  SKIPPED: "Skipped",
  IN_PROGRESS: "In progress",
  DRAFT: "Draft",
  CANCELED: "Canceled",
  CANCELLED: "Canceled",
  SENT: "Sent",
  FAILED: "Failed",
};

export function calendarStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export function calendarEventStatusLabel(status: CalendarEventStatusValue): string {
  return CALENDAR_EVENT_STATUS_LABELS[status];
}

export function calendarReminderLabel(minutesBefore: number | null): string {
  if (minutesBefore === null) return "No reminder";
  return REMINDER_OFFSET_LABELS[minutesBefore as keyof typeof REMINDER_OFFSET_LABELS] ?? `${minutesBefore} minutes before`;
}

export function calendarTimeLabel(startAt: string, timeZone: string, allDay: boolean): string {
  if (allDay) return "All day";
  return formatDateTime(startAt, timeZone);
}
