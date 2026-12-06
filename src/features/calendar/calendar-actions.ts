"use server";

import { z } from "zod";
import {
  applicationDateDeleteSchema,
  applicationDateSchema,
  calendarEventCreateSchema,
  calendarEventUpdateSchema,
} from "@/features/calendar/schemas";
import type {
  ApplicationDateView,
  CalendarEventView,
} from "@/features/calendar/types";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import { revalidateCalendarPaths } from "@/server/calendar/calendar-revalidation";
import {
  createCalendarEvent,
  deleteApplicationDate,
  deleteCalendarEvent,
  setApplicationDate,
  updateCalendarEvent,
} from "@/server/calendar/calendar-service";
import type { ActionResult } from "@/types/action";

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

function invalid(error: z.ZodError, fallback: string): ActionResult<never> {
  return { ok: false, error: zodFieldErrors(error)[0]?.message ?? fallback };
}

async function runCalendarAction<T>(
  fallback: string,
  eventId: string | undefined,
  task: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const data = await task();
    revalidateCalendarPaths(eventId);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: readError(error, fallback) };
  }
}

export async function createCalendarEventAction(
  input: unknown,
): Promise<ActionResult<CalendarEventView>> {
  const parsed = calendarEventCreateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the event details.");

  return runCalendarAction("Unable to create the event.", undefined, async () => {
    const user = await requireUser();
    return createCalendarEvent(user.id, parsed.data, user.timezone ?? "UTC");
  });
}

export async function updateCalendarEventAction(
  eventId: string,
  input: unknown,
): Promise<ActionResult<CalendarEventView>> {
  const parsed = calendarEventUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the event details.");

  return runCalendarAction("Unable to save the event.", eventId, async () => {
    const user = await requireUser();
    return updateCalendarEvent(user.id, eventId, parsed.data, user.timezone ?? "UTC");
  });
}

export async function deleteCalendarEventAction(eventId: string): Promise<ActionResult> {
  return runCalendarAction("Unable to delete the event.", eventId, async () => {
    const user = await requireUser();
    await deleteCalendarEvent(user.id, eventId);
    return undefined;
  });
}

export async function setApplicationDateAction(
  input: unknown,
): Promise<ActionResult<ApplicationDateView>> {
  const parsed = applicationDateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the application date.");

  return runCalendarAction("Unable to save the application date.", undefined, async () => {
    const user = await requireUser();
    return setApplicationDate(user.id, parsed.data, user.timezone ?? "UTC");
  });
}

export async function deleteApplicationDateAction(input: unknown): Promise<ActionResult> {
  const parsed = applicationDateDeleteSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the application date.");

  return runCalendarAction("Unable to remove the application date.", undefined, async () => {
    const user = await requireUser();
    await deleteApplicationDate(user.id, parsed.data);
    return undefined;
  });
}
