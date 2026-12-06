import { z } from "zod";
import {
  APPLICATION_DATE_KINDS,
  CALENDAR_EVENT_STATUSES,
  CALENDAR_FILTERS,
  REMINDER_OFFSETS,
} from "@/features/calendar/constants";
import { isValidTimeZone } from "@/features/calendar/time";

const uuid = z.string().uuid("Enter a valid ID.");
const localDateTime = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose a date and time.");
const timezone = z
  .string()
  .trim()
  .min(1, "Time zone is required")
  .max(64)
  .refine(isValidTimeZone, "Choose a valid time zone.");
const description = z.string().trim().max(4000).optional();
const reminderMinutesBefore = z
  .union([z.number().int().min(0).max(10080), z.null()])
  .refine(
    (value) => value === null || REMINDER_OFFSETS.includes(value as (typeof REMINDER_OFFSETS)[number]),
    "Choose an available reminder timing.",
  );

export const calendarListQuerySchema = z.object({
  month: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/, "Use YYYY-MM for the month.")
    .optional(),
  filter: z.enum(CALENDAR_FILTERS).default("ALL"),
  q: z.string().trim().max(255).optional(),
  applicationId: uuid.optional(),
});

export const calendarEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(255),
  localDateTime,
  timezone,
  allDay: z.boolean().default(false),
  durationMinutes: z.number().int().min(15).max(480),
  status: z.enum(CALENDAR_EVENT_STATUSES),
  description,
  reminderMinutesBefore,
});

export const calendarEventCreateSchema = calendarEventSchema.extend({
  durationMinutes: z.number().int().min(15).max(480).default(60),
  status: z.enum(CALENDAR_EVENT_STATUSES).default("CONFIRMED"),
  reminderMinutesBefore: reminderMinutesBefore.default(null),
});

export const calendarEventUpdateSchema = calendarEventSchema;

export const applicationDateSchema = z.object({
  applicationId: uuid,
  kind: z.enum(APPLICATION_DATE_KINDS),
  localDateTime,
  timezone,
  description,
  reminderMinutesBefore: reminderMinutesBefore.default(null),
});

export const applicationDateDeleteSchema = z.object({
  applicationId: uuid,
  kind: z.enum(APPLICATION_DATE_KINDS),
});

export type CalendarListQueryValues = z.infer<typeof calendarListQuerySchema>;
export type CalendarEventCreateValues = z.infer<typeof calendarEventCreateSchema>;
export type CalendarEventUpdateValues = z.infer<typeof calendarEventUpdateSchema>;
export type ApplicationDateValues = z.infer<typeof applicationDateSchema>;
export type ApplicationDateDeleteValues = z.infer<typeof applicationDateDeleteSchema>;
export type CalendarEventFormInput = z.input<typeof calendarEventSchema>;
export type ApplicationDateFormInput = z.input<typeof applicationDateSchema>;
