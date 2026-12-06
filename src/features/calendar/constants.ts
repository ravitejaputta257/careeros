export const CALENDAR_FILTERS = [
  "ALL",
  "PERSONAL",
  "APPLICATION",
  "INTERVIEW",
  "REVISION",
] as const;

export type CalendarFilter = (typeof CALENDAR_FILTERS)[number];

export const CALENDAR_FILTER_LABELS: Record<CalendarFilter, string> = {
  ALL: "Everything",
  PERSONAL: "Personal events",
  APPLICATION: "Application dates",
  INTERVIEW: "Interviews",
  REVISION: "Revisions",
};

export const CALENDAR_EVENT_STATUSES = [
  "CONFIRMED",
  "TENTATIVE",
  "CANCELED",
  "COMPLETED",
] as const;

export type CalendarEventStatusValue = (typeof CALENDAR_EVENT_STATUSES)[number];

export const CALENDAR_EVENT_STATUS_LABELS: Record<CalendarEventStatusValue, string> = {
  CONFIRMED: "Confirmed",
  TENTATIVE: "Tentative",
  CANCELED: "Canceled",
  COMPLETED: "Completed",
};

export const APPLICATION_DATE_KINDS = ["INTERVIEW", "FOLLOW_UP"] as const;

export type ApplicationDateKind = (typeof APPLICATION_DATE_KINDS)[number];

export const APPLICATION_DATE_KIND_LABELS: Record<ApplicationDateKind, string> = {
  INTERVIEW: "Interview",
  FOLLOW_UP: "Follow-up",
};

export const CALENDAR_ITEM_KINDS = [
  "MANUAL",
  "APPLICATION_INTERVIEW",
  "APPLICATION_FOLLOW_UP",
  "APPLICATION",
  "INTERVIEW_SESSION",
  "DSA_REVISION",
  "ROADMAP_REVISION",
  "NOTE_REVISION",
  "ANSWER_REVISION",
] as const;

export type CalendarItemKind = (typeof CALENDAR_ITEM_KINDS)[number];

export const CALENDAR_ITEM_KIND_LABELS: Record<CalendarItemKind, string> = {
  MANUAL: "Personal event",
  APPLICATION_INTERVIEW: "Application interview",
  APPLICATION_FOLLOW_UP: "Application follow-up",
  APPLICATION: "Application event",
  INTERVIEW_SESSION: "Practice interview",
  DSA_REVISION: "DSA revision",
  ROADMAP_REVISION: "Roadmap revision",
  NOTE_REVISION: "Note revision",
  ANSWER_REVISION: "Interview answer revision",
};

export const REMINDER_OFFSETS = [0, 15, 60, 1440, 10080] as const;

export const REMINDER_OFFSET_LABELS: Record<(typeof REMINDER_OFFSETS)[number], string> = {
  0: "At the start time",
  15: "15 minutes before",
  60: "1 hour before",
  1440: "1 day before",
  10080: "1 week before",
};

export const CALENDAR_NOTICE =
  "Calendar dates are stored in your configured time zone. Application interview and follow-up dates update one linked event each; no email or push message is sent.";
