import type {
  ApplicationDateKind,
  CalendarEventStatusValue,
  CalendarFilter,
  CalendarItemKind,
} from "@/features/calendar/constants";

export type CalendarReminderView = {
  id: string;
  eventId: string | null;
  targetType: string;
  targetId: string | null;
  remindAt: string;
  remindAtLabel: string;
  minutesBefore: number | null;
  status: string;
  statusLabel: string;
};

export type CalendarItemView = {
  id: string;
  kind: CalendarItemKind;
  kindLabel: string;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string;
  dateKey: string;
  startLabel: string;
  allDay: boolean;
  timezone: string;
  status: string;
  statusLabel: string;
  href: string | null;
  eventId: string | null;
  applicationId: string | null;
  isEditable: boolean;
  reminderTargetType: string | null;
  reminderTargetId: string | null;
  reminder: CalendarReminderView | null;
};

export type ApplicationDateView = {
  kind: ApplicationDateKind;
  kindLabel: string;
  eventId: string;
  startAt: string;
  startLabel: string;
  timezone: string;
  description: string | null;
  reminderMinutesBefore: number | null;
};

export type CalendarApplicationTargetView = {
  id: string;
  label: string;
};

export type CalendarSnapshot = {
  month: string;
  filter: CalendarFilter;
  q: string | null;
  items: CalendarItemView[];
  reminders: CalendarReminderView[];
  applicationDates: ApplicationDateView[];
  counts: {
    all: number;
    personal: number;
    application: number;
    interview: number;
    revision: number;
  };
};

export type CalendarEventView = CalendarItemView;

export type ApplicationDateList = {
  items: ApplicationDateView[];
};

export type CalendarReminderStatusValue = "SCHEDULED" | "SENT" | "FAILED" | "CANCELED";

export type CalendarEventStatus = CalendarEventStatusValue;
