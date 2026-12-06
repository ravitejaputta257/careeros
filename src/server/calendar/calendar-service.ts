import type { CalendarEvent, Reminder, RevisionSchedule } from "@prisma/client";
import {
  APPLICATION_DATE_KIND_LABELS,
  CALENDAR_ITEM_KIND_LABELS,
  type ApplicationDateKind,
  type CalendarFilter,
  type CalendarItemKind,
} from "@/features/calendar/constants";
import { calendarStatusLabel } from "@/features/calendar/format";
import type {
  ApplicationDateDeleteValues,
  ApplicationDateValues,
  CalendarEventCreateValues,
  CalendarEventUpdateValues,
  CalendarListQueryValues,
} from "@/features/calendar/schemas";
import type {
  ApplicationDateList,
  ApplicationDateView,
  CalendarApplicationTargetView,
  CalendarEventView,
  CalendarItemView,
  CalendarReminderView,
  CalendarSnapshot,
} from "@/features/calendar/types";
import {
  dateKeyInTimeZone,
  monthBounds,
  currentMonth,
  zonedDateTimeToUtc,
} from "@/features/calendar/time";
import { dateKey, formatDateTime } from "@/lib/date";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";
import { getAccessibleWorkspaces } from "@/server/workspaces/workspace-service";

type CalendarContext = {
  tenantIds: string[];
  tenantId: string;
};

const ACTIVE_INTERVIEW_STATUSES = ["SCHEDULED", "IN_PROGRESS"] as const;
const ACTIVE_REVISION_STATUSES = ["SCHEDULED", "DUE"] as const;

async function requireCalendarContext(userId: string): Promise<CalendarContext> {
  const { tenantIds, workspace } = await getAccessibleWorkspaces(userId);
  if (!workspace || tenantIds.length === 0) {
    throw new ForbiddenError("No accessible workspace is available for the calendar.");
  }
  return { tenantIds, tenantId: workspace.id };
}

function assertUuid(value: string, field: string): void {
  if (!isUuid(value)) {
    throw new ValidationError([{ field, message: `${field} must be a UUID.` }]);
  }
}

function nullableText(value: string | undefined | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function truncate(value: string, max = 255): string {
  return value.length <= max ? value : `${value.slice(0, max - 1)}…`;
}

function eventKind(source: CalendarEvent["source"]): CalendarItemKind {
  switch (source) {
    case "MANUAL":
      return "MANUAL";
    case "INTERVIEW":
      return "APPLICATION_INTERVIEW";
    case "FOLLOW_UP":
      return "APPLICATION_FOLLOW_UP";
    default:
      return "APPLICATION";
  }
}

function toReminderView(
  reminder: Reminder,
  eventStartAt: Date | undefined,
  timeZone: string,
): CalendarReminderView {
  return {
    id: reminder.id,
    eventId: reminder.eventId,
    targetType: reminder.targetType,
    targetId: reminder.targetId,
    remindAt: reminder.remindAt.toISOString(),
    remindAtLabel: formatDateTime(reminder.remindAt, timeZone),
    minutesBefore: eventStartAt
      ? Math.round((eventStartAt.getTime() - reminder.remindAt.getTime()) / 60_000)
      : null,
    status: reminder.status,
    statusLabel: calendarStatusLabel(reminder.status),
  };
}

function toEventView(
  event: CalendarEvent,
  reminder: CalendarReminderView | null,
  timeZone: string,
): CalendarEventView {
  const kind = eventKind(event.source);
  return {
    id: event.id,
    kind,
    kindLabel: CALENDAR_ITEM_KIND_LABELS[kind],
    title: event.title,
    description: event.description,
    startAt: event.startAt.toISOString(),
    endAt: event.endAt.toISOString(),
    dateKey: dateKeyInTimeZone(event.startAt, timeZone),
    startLabel: formatDateTime(event.startAt, timeZone),
    allDay: event.allDay,
    timezone: event.timezone,
    status: event.status,
    statusLabel: calendarStatusLabel(event.status),
    href: event.applicationId ? `/applications/${event.applicationId}` : null,
    eventId: event.id,
    applicationId: event.applicationId,
    isEditable: true,
    reminderTargetType: reminder ? "CALENDAR_EVENT" : null,
    reminderTargetId: reminder ? reminder.id : null,
    reminder,
  };
}

function toApplicationDateView(
  event: CalendarEvent,
  kind: ApplicationDateKind,
  reminder: CalendarReminderView | null,
  timeZone: string,
): ApplicationDateView {
  return {
    kind,
    kindLabel: APPLICATION_DATE_KIND_LABELS[kind],
    eventId: event.id,
    startAt: event.startAt.toISOString(),
    startLabel: formatDateTime(event.startAt, timeZone),
    timezone: event.timezone,
    description: event.description,
    reminderMinutesBefore: reminder?.minutesBefore ?? null,
  };
}

async function findReminder(
  ctx: CalendarContext,
  eventId: string,
  timeZone: string,
): Promise<CalendarReminderView | null> {
  const reminder = await prisma.reminder.findFirst({
    where: {
      eventId,
      tenantId: { in: ctx.tenantIds },
      status: "SCHEDULED",
      channel: "IN_APP",
    },
    orderBy: { createdAt: "desc" },
  });
  if (!reminder) return null;

  const event = await prisma.calendarEvent.findFirst({
    where: { id: eventId, tenantId: { in: ctx.tenantIds } },
    select: { startAt: true },
  });
  return toReminderView(reminder, event?.startAt, timeZone);
}

async function syncReminder(
  userId: string,
  ctx: CalendarContext,
  eventId: string,
  startAt: Date,
  minutesBefore: number | null,
): Promise<void> {
  const existing = await prisma.reminder.findMany({
    where: {
      eventId,
      tenantId: { in: ctx.tenantIds },
      status: { in: ["SCHEDULED", "CANCELED"] },
      channel: "IN_APP",
    },
    select: { id: true },
  });
  if (existing.length > 0) {
    await prisma.reminder.deleteMany({ where: { id: { in: existing.map((row) => row.id) } } });
  }

  if (minutesBefore === null) return;

  await prisma.reminder.create({
    data: {
      tenantId: ctx.tenantId,
      userId,
      eventId,
      targetType: "CALENDAR_EVENT",
      targetId: eventId,
      remindAt: new Date(startAt.getTime() - minutesBefore * 60_000),
      channel: "IN_APP",
      status: "SCHEDULED",
    },
  });
}

async function requireOwnedApplication(
  ctx: CalendarContext,
  userId: string,
  id: string,
): Promise<{ id: string; title: string; company: { name: string } }> {
  assertUuid(id, "applicationId");

  const owned = await prisma.application.findFirst({
    where: {
      id,
      userId,
      tenantId: { in: ctx.tenantIds },
      deletedAt: null,
    },
    select: { id: true, title: true, company: { select: { name: true } } },
  });
  if (owned) return owned;

  const exists = await prisma.application.findFirst({
    where: { id, deletedAt: null },
    select: { id: true },
  });
  if (exists) throw new ForbiddenError("You do not have access to this application.");
  throw new NotFoundError("The application was not found.");
}

async function requireOwnedEvent(
  ctx: CalendarContext,
  userId: string,
  id: string,
): Promise<CalendarEvent> {
  assertUuid(id, "eventId");

  const event = await prisma.calendarEvent.findFirst({
    where: {
      id,
      userId,
      tenantId: { in: ctx.tenantIds },
      deletedAt: null,
    },
  });
  if (event) return event;

  const exists = await prisma.calendarEvent.findFirst({
    where: { id, deletedAt: null },
    select: { id: true },
  });
  if (exists) throw new ForbiddenError("You do not have access to this calendar event.");
  throw new NotFoundError("The calendar event was not found.");
}

function derivedSource(kind: ApplicationDateKind): CalendarEvent["source"] {
  return kind === "INTERVIEW" ? "INTERVIEW" : "FOLLOW_UP";
}

function derivedKind(source: CalendarEvent["source"]): ApplicationDateKind {
  return source === "FOLLOW_UP" ? "FOLLOW_UP" : "INTERVIEW";
}

async function findDerivedEvent(
  ctx: CalendarContext,
  applicationId: string,
  source: CalendarEvent["source"],
): Promise<CalendarEvent | null> {
  return prisma.calendarEvent.findFirst({
    where: {
      applicationId,
      source,
      tenantId: { in: ctx.tenantIds },
      deletedAt: null,
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

async function resolveRevisionTitles(
  ctx: CalendarContext,
  userId: string,
  revisions: RevisionSchedule[],
): Promise<Map<string, { title: string; href: string }>> {
  const result = new Map<string, { title: string; href: string }>();
  const grouped = new Map<string, string[]>();
  for (const revision of revisions) {
    const ids = grouped.get(revision.targetType) ?? [];
    ids.push(revision.targetId);
    grouped.set(revision.targetType, ids);
  }

  const dsaIds = grouped.get("DSA_PROBLEM") ?? [];
  const noteIds = grouped.get("NOTE") ?? [];
  const answerIds = grouped.get("INTERVIEW_ANSWER") ?? [];
  const taskIds = grouped.get("ROADMAP_TASK") ?? [];

  const [dsaProblems, notes, answers, tasks] = await Promise.all([
    dsaIds.length
      ? prisma.dsaProblem.findMany({
          where: {
            id: { in: dsaIds },
            userId,
            tenantId: { in: ctx.tenantIds },
            deletedAt: null,
          },
          select: { id: true, title: true },
        })
      : [],
    noteIds.length
      ? prisma.note.findMany({
          where: {
            id: { in: noteIds },
            userId,
            tenantId: { in: ctx.tenantIds },
            deletedAt: null,
          },
          select: { id: true, title: true },
        })
      : [],
    answerIds.length
      ? prisma.interviewAnswer.findMany({
          where: {
            id: { in: answerIds },
            session: { userId, tenantId: { in: ctx.tenantIds } },
          },
          select: { id: true, prompt: true },
        })
      : [],
    taskIds.length
      ? prisma.roadmapTask.findMany({
          where: { id: { in: taskIds }, userProgress: { some: { userId } } },
          select: { id: true, title: true, milestone: { select: { roadmapId: true } } },
        })
      : [],
  ]);

  for (const problem of dsaProblems) {
    result.set(problem.id, { title: problem.title, href: `/dsa/${problem.id}` });
  }
  for (const note of notes) {
    result.set(note.id, { title: note.title, href: `/notes/${note.id}` });
  }
  for (const answer of answers) {
    result.set(answer.id, {
      title: truncate(answer.prompt, 90),
      href: "/interviews",
    });
  }
  for (const task of tasks) {
    result.set(task.id, {
      title: task.title,
      href: `/roadmap/${task.milestone.roadmapId}#task-${task.id}`,
    });
  }

  return result;
}

function revisionItemKind(targetType: RevisionSchedule["targetType"]): CalendarItemKind {
  switch (targetType) {
    case "DSA_PROBLEM":
      return "DSA_REVISION";
    case "ROADMAP_TASK":
      return "ROADMAP_REVISION";
    case "NOTE":
      return "NOTE_REVISION";
    default:
      return "ANSWER_REVISION";
  }
}

function matchesKindFilter(items: CalendarItemView[], filter: CalendarFilter): CalendarItemView[] {
  if (filter === "ALL") return items;

  return items.filter((item) => {
    switch (filter) {
      case "PERSONAL":
        return item.kind === "MANUAL";
      case "APPLICATION":
        return (
          item.kind === "APPLICATION" ||
          item.kind === "APPLICATION_INTERVIEW" ||
          item.kind === "APPLICATION_FOLLOW_UP"
        );
      case "INTERVIEW":
        return (
          item.kind === "APPLICATION_INTERVIEW" ||
          item.kind === "INTERVIEW_SESSION" ||
          item.kind === "ANSWER_REVISION"
        );
      case "REVISION":
        return item.kind.endsWith("REVISION");
      default:
        return true;
    }
  });
}

export async function listCalendar(
  userId: string,
  query: CalendarListQueryValues,
  timeZone: string,
): Promise<CalendarSnapshot> {
  const ctx = await requireCalendarContext(userId);
  const month = query.month ?? currentMonth(timeZone);
  const { start, end } = monthBounds(month);
  const expandedStart = new Date(start.getTime() - 86_400_000);
  const expandedEnd = new Date(end.getTime() + 86_400_000);
  const monthStartKey = `${month}-01`;
  const monthEndKey = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0))
    .toISOString()
    .slice(0, 10);

  const [events, sessions, revisions, reminders] = await Promise.all([
    prisma.calendarEvent.findMany({
      where: {
        userId,
        tenantId: { in: ctx.tenantIds },
        deletedAt: null,
        status: { not: "CANCELED" },
        startAt: { gte: expandedStart, lt: expandedEnd },
      },
      orderBy: { startAt: "asc" },
    }),
    prisma.interviewSession.findMany({
      where: {
        userId,
        tenantId: { in: ctx.tenantIds },
        status: { in: [...ACTIVE_INTERVIEW_STATUSES] },
        scheduledAt: { gte: expandedStart, lt: expandedEnd },
      },
      select: {
        id: true,
        title: true,
        scheduledAt: true,
        status: true,
        application: {
          select: { title: true, company: { select: { name: true } } },
        },
      },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.revisionSchedule.findMany({
      where: {
        userId,
        tenantId: { in: ctx.tenantIds },
        status: { in: [...ACTIVE_REVISION_STATUSES] },
        dueAt: { gte: expandedStart, lt: expandedEnd },
      },
      orderBy: { dueAt: "asc" },
    }),
    prisma.reminder.findMany({
      where: {
        userId,
        tenantId: { in: ctx.tenantIds },
        status: "SCHEDULED",
        channel: "IN_APP",
      },
      orderBy: { remindAt: "asc" },
    }),
  ]);

  const eventStarts = new Map(events.map((event) => [event.id, event.startAt]));
  const reminderByEvent = new Map<string, CalendarReminderView>();
  for (const reminder of reminders) {
    if (reminder.eventId && !reminderByEvent.has(reminder.eventId)) {
      reminderByEvent.set(
        reminder.eventId,
        toReminderView(reminder, eventStarts.get(reminder.eventId), timeZone),
      );
    }
  }

  const items: CalendarItemView[] = events.map((event) =>
    toEventView(event, reminderByEvent.get(event.id) ?? null, timeZone),
  );

  for (const session of sessions) {
    if (!session.scheduledAt) continue;
    const key = dateKeyInTimeZone(session.scheduledAt, timeZone);
    items.push({
      id: `session-${session.id}`,
      kind: "INTERVIEW_SESSION",
      kindLabel: CALENDAR_ITEM_KIND_LABELS.INTERVIEW_SESSION,
      title: session.title,
      description: session.application
        ? `${session.application.company.name} · ${session.application.title}`
        : null,
      startAt: session.scheduledAt.toISOString(),
      endAt: new Date(session.scheduledAt.getTime() + 3_600_000).toISOString(),
      dateKey: key,
      startLabel: formatDateTime(session.scheduledAt, timeZone),
      allDay: false,
      timezone: timeZone,
      status: session.status,
      statusLabel: calendarStatusLabel(session.status),
      href: `/interviews/sessions/${session.id}`,
      eventId: null,
      applicationId: null,
      isEditable: false,
      reminderTargetType: null,
      reminderTargetId: null,
      reminder: null,
    });
  }

  const resolved = await resolveRevisionTitles(ctx, userId, revisions);
  for (const revision of revisions) {
    const target = resolved.get(revision.targetId);
    const kind = revisionItemKind(revision.targetType);
    items.push({
      id: `revision-${revision.id}`,
      kind,
      kindLabel: CALENDAR_ITEM_KIND_LABELS[kind],
      title: target?.title ?? "Scheduled revision",
      description: target ? `Review · ${CALENDAR_ITEM_KIND_LABELS[kind].toLowerCase()}` : null,
      startAt: revision.dueAt.toISOString(),
      endAt: revision.dueAt.toISOString(),
      dateKey: dateKey(revision.dueAt),
      startLabel: "All day",
      allDay: true,
      timezone: "UTC",
      status: revision.status,
      statusLabel: calendarStatusLabel(revision.status),
      href: target?.href ?? null,
      eventId: null,
      applicationId: null,
      isEditable: false,
      reminderTargetType: null,
      reminderTargetId: null,
      reminder: null,
    });
  }

  const monthItems = items
    .filter((item) => item.dateKey >= monthStartKey && item.dateKey <= monthEndKey)
    .sort((left, right) => left.startAt.localeCompare(right.startAt));

  const counts = {
    all: monthItems.length,
    personal: monthItems.filter((item) => item.kind === "MANUAL").length,
    application: monthItems.filter(
      (item) =>
        item.kind === "APPLICATION" ||
        item.kind === "APPLICATION_INTERVIEW" ||
        item.kind === "APPLICATION_FOLLOW_UP",
    ).length,
    interview: monthItems.filter(
      (item) =>
        item.kind === "APPLICATION_INTERVIEW" ||
        item.kind === "INTERVIEW_SESSION" ||
        item.kind === "ANSWER_REVISION",
    ).length,
    revision: monthItems.filter((item) => item.kind.endsWith("REVISION")).length,
  };

  const search = query.q?.trim().toLowerCase();
  const searched = search
    ? monthItems.filter(
        (item) =>
          item.title.toLowerCase().includes(search) ||
          (item.description?.toLowerCase().includes(search) ?? false),
      )
    : monthItems;

  return {
    month,
    filter: query.filter,
    q: query.q ?? null,
    items: matchesKindFilter(searched, query.filter),
    reminders: reminders.map((reminder) =>
      toReminderView(reminder, eventStarts.get(reminder.eventId ?? ""), timeZone),
    ),
    applicationDates: query.applicationId
      ? (await listApplicationDates(userId, query.applicationId, timeZone)).items
      : [],
    counts,
  };
}

export async function listApplicationDates(
  userId: string,
  applicationId?: string,
  timeZone = "UTC",
): Promise<ApplicationDateList> {
  const ctx = await requireCalendarContext(userId);
  if (applicationId) await requireOwnedApplication(ctx, userId, applicationId);

  const events = await prisma.calendarEvent.findMany({
    where: {
      userId,
      tenantId: { in: ctx.tenantIds },
      deletedAt: null,
      source: { in: ["INTERVIEW", "FOLLOW_UP"] },
      ...(applicationId ? { applicationId } : {}),
    },
    orderBy: { startAt: "asc" },
  });

  const reminders = await prisma.reminder.findMany({
    where: {
      userId,
      tenantId: { in: ctx.tenantIds },
      status: "SCHEDULED",
      channel: "IN_APP",
      eventId: { in: events.map((event) => event.id) },
    },
  });
  const reminderByEvent = new Map<string, CalendarReminderView>();
  for (const reminder of reminders) {
    if (!reminder.eventId) continue;
    const event = events.find((entry) => entry.id === reminder.eventId);
    reminderByEvent.set(
      reminder.eventId,
      toReminderView(reminder, event?.startAt, timeZone),
    );
  }

  return {
    items: events.map((event) =>
      toApplicationDateView(
        event,
        derivedKind(event.source),
        reminderByEvent.get(event.id) ?? null,
        timeZone,
      ),
    ),
  };
}

export async function listApplicationTargets(
  userId: string,
): Promise<CalendarApplicationTargetView[]> {
  const ctx = await requireCalendarContext(userId);
  const applications = await prisma.application.findMany({
    where: {
      userId,
      tenantId: { in: ctx.tenantIds },
      deletedAt: null,
    },
    select: { id: true, title: true, company: { select: { name: true } } },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return applications.map((application) => ({
    id: application.id,
    label: `${application.company.name} — ${application.title}`,
  }));
}

export async function createCalendarEvent(
  userId: string,
  input: CalendarEventCreateValues,
  timeZone: string,
): Promise<CalendarEventView> {
  const ctx = await requireCalendarContext(userId);
  const startAt = zonedDateTimeToUtc(input.localDateTime, input.timezone, input.allDay);
  const endAt = new Date(startAt.getTime() + input.durationMinutes * 60_000);

  const event = await prisma.calendarEvent.create({
    data: {
      tenantId: ctx.tenantId,
      userId,
      title: input.title,
      description: nullableText(input.description),
      startAt,
      endAt,
      allDay: input.allDay,
      timezone: input.timezone,
      source: "MANUAL",
      status: input.status,
    },
  });
  await syncReminder(userId, ctx, event.id, startAt, input.reminderMinutesBefore);
  return toEventView(event, await findReminder(ctx, event.id, timeZone), timeZone);
}

export async function getCalendarEvent(
  userId: string,
  eventId: string,
  timeZone: string,
): Promise<CalendarEventView> {
  const ctx = await requireCalendarContext(userId);
  const event = await requireOwnedEvent(ctx, userId, eventId);
  return toEventView(event, await findReminder(ctx, eventId, timeZone), timeZone);
}

export async function updateCalendarEvent(
  userId: string,
  eventId: string,
  input: CalendarEventUpdateValues,
  timeZone: string,
): Promise<CalendarEventView> {
  const ctx = await requireCalendarContext(userId);
  const existing = await requireOwnedEvent(ctx, userId, eventId);
  if (existing.source !== "MANUAL") {
    throw new ForbiddenError("Application-derived events are edited from their application.");
  }

  const startAt = zonedDateTimeToUtc(input.localDateTime, input.timezone, input.allDay);
  const endAt = new Date(startAt.getTime() + input.durationMinutes * 60_000);

  const event = await prisma.calendarEvent.update({
    where: { id: eventId },
    data: {
      title: input.title,
      description: nullableText(input.description),
      startAt,
      endAt,
      allDay: input.allDay,
      timezone: input.timezone,
      status: input.status,
    },
  });
  await syncReminder(userId, ctx, eventId, startAt, input.reminderMinutesBefore);
  return toEventView(event, await findReminder(ctx, eventId, timeZone), timeZone);
}

export async function deleteCalendarEvent(userId: string, eventId: string): Promise<void> {
  const ctx = await requireCalendarContext(userId);
  await requireOwnedEvent(ctx, userId, eventId);

  await prisma.$transaction([
    prisma.calendarEvent.update({
      where: { id: eventId },
      data: { deletedAt: new Date() },
    }),
    prisma.reminder.updateMany({
      where: { eventId, tenantId: { in: ctx.tenantIds }, status: "SCHEDULED" },
      data: { status: "CANCELED" },
    }),
  ]);
}

export async function setApplicationDate(
  userId: string,
  input: ApplicationDateValues,
  timeZone: string,
): Promise<ApplicationDateView> {
  const ctx = await requireCalendarContext(userId);
  const application = await requireOwnedApplication(ctx, userId, input.applicationId);
  const source = derivedSource(input.kind);
  const startAt = zonedDateTimeToUtc(input.localDateTime, input.timezone);
  const endAt = new Date(startAt.getTime() + 3_600_000);
  const label = APPLICATION_DATE_KIND_LABELS[input.kind];
  const title = truncate(`${label} · ${application.company.name} — ${application.title}`);
  const existing = await findDerivedEvent(ctx, application.id, source);

  const event = existing
    ? await prisma.calendarEvent.update({
        where: { id: existing.id },
        data: {
          title,
          description: nullableText(input.description),
          startAt,
          endAt,
          timezone: input.timezone,
          status: "CONFIRMED",
        },
      })
    : await prisma.calendarEvent.create({
        data: {
          tenantId: ctx.tenantId,
          userId,
          applicationId: application.id,
          title,
          description: nullableText(input.description),
          startAt,
          endAt,
          timezone: input.timezone,
          source,
          status: "CONFIRMED",
        },
      });

  await syncReminder(userId, ctx, event.id, startAt, input.reminderMinutesBefore);
  return toApplicationDateView(
    event,
    input.kind,
    await findReminder(ctx, event.id, timeZone),
    timeZone,
  );
}

export async function deleteApplicationDate(
  userId: string,
  input: ApplicationDateDeleteValues,
): Promise<void> {
  const ctx = await requireCalendarContext(userId);
  const application = await requireOwnedApplication(ctx, userId, input.applicationId);
  const source = derivedSource(input.kind);
  const existing = await findDerivedEvent(ctx, application.id, source);
  if (!existing) return;

  await prisma.$transaction([
    prisma.calendarEvent.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    }),
    prisma.reminder.updateMany({
      where: { eventId: existing.id, tenantId: { in: ctx.tenantIds }, status: "SCHEDULED" },
      data: { status: "CANCELED" },
    }),
  ]);
}
