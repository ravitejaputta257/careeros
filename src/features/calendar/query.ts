import {
  calendarListQuerySchema,
  type CalendarListQueryValues,
} from "@/features/calendar/schemas";
import { currentMonth } from "@/features/calendar/time";

type RawQuery = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export const calendarKeys = {
  all: ["calendar"] as const,
  items: (month: string, filter: string, q: string | null) =>
    ["calendar", "items", month, filter, q ?? ""] as const,
  reminders: ["calendar", "reminders"] as const,
};

export function parseCalendarQuery(
  query: RawQuery,
  timeZone = "UTC",
): CalendarListQueryValues {
  return calendarListQuerySchema.parse({
    month: first(query.month) || currentMonth(timeZone),
    filter: first(query.filter) ?? "ALL",
    q: first(query.q) || undefined,
    applicationId: first(query.applicationId) || undefined,
  });
}

export function calendarQueryHref(values: {
  month: string;
  filter: string;
  q?: string | null;
}): string {
  const params = new URLSearchParams();
  params.set("month", values.month);
  if (values.filter !== "ALL") params.set("filter", values.filter);
  if (values.q) params.set("q", values.q);
  return `/calendar?${params.toString()}`;
}
