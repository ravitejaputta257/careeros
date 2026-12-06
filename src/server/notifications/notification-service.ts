import { createHash } from "node:crypto";
import {
  AIArtifactStatus,
  AIArtifactType,
  AuditAction,
  CalendarEventSource,
  NotificationCategory,
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationStatus,
  Prisma,
  ReminderChannel,
  ReminderStatus,
  RevisionStatus,
} from "@prisma/client";
import {
  NOTIFICATION_AVAILABLE_CHANNELS,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_DAILY_EMAIL_CAP,
  NOTIFICATION_EMAIL_BODY,
  NOTIFICATION_EMAIL_SUBJECT,
  NOTIFICATION_LOOKBACK_DAYS,
  NOTIFICATION_NOTICE,
  NOTIFICATION_RECENT_DAYS,
} from "@/features/notifications/constants";
import { formatNotificationCategory } from "@/features/notifications/format";
import type {
  NotificationDeliverySummary,
  NotificationItem,
  NotificationPreferenceInput,
  NotificationPreferenceView,
  NotificationQueryValues,
  NotificationSnapshot,
} from "@/features/notifications/types";
import { addUtcDays, dateKey, startOfUtcDay } from "@/lib/date";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { getAccessibleWorkspaces } from "@/server/workspaces/workspace-service";
import {
  isNotificationEmailConfigured,
  sendNotificationEmail,
} from "@/server/notifications/email-adapter";

const SECURITY_AUDIT_ACTIONS: AuditAction[] = [
  AuditAction.LOGIN,
  AuditAction.MFA_ENABLED,
  AuditAction.MFA_DISABLED,
  AuditAction.PERMISSION_CHANGE,
  AuditAction.BILLING_CHANGE,
  AuditAction.ADMIN_IMPERSONATION,
  AuditAction.DATA_DELETION,
];

type NotificationEvent = {
  sourceKey: string;
  category: NotificationCategory;
  noun: string;
  href: string;
  occurredAt: Date;
};

type DeliverContext = {
  userId: string;
  tenantId: string;
  tenantIds: string[];
  timeZone: string;
  now: Date;
};

function stableUuid(seed: string): string {
  const hash = createHash("sha256").update(seed).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

function readSourceKeys(data: Prisma.JsonValue | null): string[] {
  if (!data || typeof data !== "object" || Array.isArray(data)) return [];
  const value = (data as Record<string, unknown>).sourceKeys;
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

function readCount(data: Prisma.JsonValue | null): number {
  if (!data || typeof data !== "object" || Array.isArray(data)) return 0;
  const value = (data as Record<string, unknown>).count;
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function countLabel(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function reminderCategory(targetType: string): NotificationCategory {
  if (targetType === "APPLICATION") return NotificationCategory.APPLICATION;
  if (targetType === "DSA_REVISION") return NotificationCategory.DSA;
  if (targetType === "ROADMAP_TASK") return NotificationCategory.ROADMAP;
  return NotificationCategory.CALENDAR;
}

function reminderHref(targetType: string, targetId: string | null, eventId: string | null): string {
  if (targetType === "CALENDAR_EVENT" && eventId) return `/calendar/events/${eventId}`;
  if (targetType === "APPLICATION" && targetId) return `/applications/${targetId}`;
  if (targetType === "DSA_REVISION" && targetId) return `/dsa/${targetId}`;
  if (targetType === "ROADMAP_TASK") return "/roadmap";
  return "/calendar";
}

function revisionCategory(targetType: string): NotificationCategory {
  if (targetType === "DSA_PROBLEM") return NotificationCategory.DSA;
  if (targetType === "INTERVIEW_ANSWER") return NotificationCategory.INTERVIEW;
  if (targetType === "ROADMAP_TASK") return NotificationCategory.ROADMAP;
  return NotificationCategory.PRODUCT;
}

function revisionHref(targetType: string, targetId: string): string {
  if (targetType === "DSA_PROBLEM") return `/dsa/${targetId}`;
  if (targetType === "INTERVIEW_ANSWER") return "/interviews/sessions";
  if (targetType === "ROADMAP_TASK") return "/roadmap";
  return "/notes";
}

function artifactHref(type: string): string {
  if (type === AIArtifactType.RESUME_ANALYSIS) return "/resumes";
  if (type === AIArtifactType.COVER_LETTER_DRAFT) return "/cover-letters";
  if (type === AIArtifactType.INTERVIEW_FEEDBACK) return "/interviews/sessions";
  if (type === AIArtifactType.SKILL_GAP) return "/profile";
  if (type === AIArtifactType.ROADMAP_SUGGESTION) return "/roadmap";
  return "/applications";
}

function localMinuteOfDay(now: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone,
    }).formatToParts(now);
    const hourValue = parts.find((part) => part.type === "hour")?.value ?? "0";
    const minuteValue = parts.find((part) => part.type === "minute")?.value ?? "0";
    return (Number(hourValue) % 24) * 60 + Number(minuteValue);
  } catch {
    return now.getUTCHours() * 60 + now.getUTCMinutes();
  }
}

function parseMinutes(value: string): number {
  const [hour, minute] = value.split(":");
  return Number(hour) * 60 + Number(minute);
}

function isWithinQuietHours(
  preference: NotificationPreferenceView,
  now: Date,
  timeZone: string,
): boolean {
  if (!preference.quietHoursStart || !preference.quietHoursEnd) return false;
  const current = localMinuteOfDay(now, timeZone);
  const start = parseMinutes(preference.quietHoursStart);
  const end = parseMinutes(preference.quietHoursEnd);
  return start <= end ? current >= start && current < end : current >= start || current < end;
}

function effectivePreferences(rows: Array<{
  category: NotificationCategory;
  channel: NotificationChannel;
  enabled: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  id: string;
}>): NotificationPreferenceView[] {
  const byKey = new Map(rows.map((row) => [`${row.category}:${row.channel}`, row]));

  const available: NotificationPreferenceView[] = NOTIFICATION_CATEGORIES.flatMap((category) =>
    NOTIFICATION_AVAILABLE_CHANNELS.map((channel) => {
      const row = byKey.get(`${category}:${channel}`);
      return {
        id: row?.id ?? null,
        category,
        channel,
        enabled: row?.enabled ?? (channel === NotificationChannel.IN_APP),
        quietHoursStart: row?.quietHoursStart ?? null,
        quietHoursEnd: row?.quietHoursEnd ?? null,
        available: true,
        saved: Boolean(row),
      };
    }),
  );

  const unavailable: NotificationPreferenceView[] = NOTIFICATION_CATEGORIES.map((category) => ({
    id: null,
    category,
    channel: NotificationChannel.PUSH,
    enabled: false,
    quietHoursStart: null,
    quietHoursEnd: null,
    available: false,
    saved: false,
  }));

  return [...available, ...unavailable];
}

async function getPreferenceViews(userId: string): Promise<NotificationPreferenceView[]> {
  const rows = await prisma.notificationPreference.findMany({
    where: { userId },
    select: {
      id: true,
      category: true,
      channel: true,
      enabled: true,
      quietHoursStart: true,
      quietHoursEnd: true,
    },
  });
  return effectivePreferences(rows);
}

function buildEvents(
  reminders: Array<{
    id: string;
    targetType: string;
    targetId: string | null;
    remindAt: Date;
    eventId: string | null;
  }>,
  revisions: Array<{ id: string; targetType: string; targetId: string; dueAt: Date }>,
  followUps: Array<{ id: string; startAt: Date }>,
  artifacts: Array<{ id: string; type: string; createdAt: Date }>,
  auditLogs: Array<{ id: string; action: AuditAction; occurredAt: Date }>,
): NotificationEvent[] {
  const events: NotificationEvent[] = [];

  for (const reminder of reminders) {
    events.push({
      sourceKey: `reminder:${reminder.id}`,
      category: reminderCategory(reminder.targetType),
      noun: "reminder",
      href: reminderHref(reminder.targetType, reminder.targetId, reminder.eventId),
      occurredAt: reminder.remindAt,
    });
  }

  for (const revision of revisions) {
    events.push({
      sourceKey: `revision:${revision.id}`,
      category: revisionCategory(revision.targetType),
      noun: "revision",
      href: revisionHref(revision.targetType, revision.targetId),
      occurredAt: revision.dueAt,
    });
  }

  for (const event of followUps) {
    events.push({
      sourceKey: `follow-up:${event.id}`,
      category: NotificationCategory.APPLICATION,
      noun: "follow-up",
      href: `/calendar/events/${event.id}`,
      occurredAt: event.startAt,
    });
  }

  for (const artifact of artifacts) {
    events.push({
      sourceKey: `ai:${artifact.id}`,
      category: NotificationCategory.AI,
      noun: "AI result",
      href: artifactHref(artifact.type),
      occurredAt: artifact.createdAt,
    });
  }

  for (const log of auditLogs) {
    events.push({
      sourceKey: `security:${log.id}`,
      category: NotificationCategory.SECURITY,
      noun: "security notice",
      href: "/dashboard",
      occurredAt: log.occurredAt,
    });
  }

  return events;
}

async function deliverDueNotifications(context: DeliverContext): Promise<void> {
  const { userId, tenantId, tenantIds, timeZone, now } = context;
  const today = startOfUtcDay(now);
  const lookback = addUtcDays(today, -NOTIFICATION_LOOKBACK_DAYS);
  const recent = new Date(now.getTime() - NOTIFICATION_RECENT_DAYS * 86_400_000);

  const [reminders, revisions, followUps, artifacts, auditLogs, user] = await Promise.all([
    prisma.reminder.findMany({
      where: {
        userId,
        tenantId: { in: tenantIds },
        channel: ReminderChannel.IN_APP,
        status: ReminderStatus.SCHEDULED,
        remindAt: { gte: lookback, lte: now },
      },
      select: {
        id: true,
        targetType: true,
        targetId: true,
        remindAt: true,
        eventId: true,
      },
    }),
    prisma.revisionSchedule.findMany({
      where: {
        userId,
        tenantId: { in: tenantIds },
        status: { in: [RevisionStatus.SCHEDULED, RevisionStatus.DUE] },
        dueAt: { gte: lookback, lte: today },
      },
      select: { id: true, targetType: true, targetId: true, dueAt: true },
    }),
    prisma.calendarEvent.findMany({
      where: {
        userId,
        tenantId: { in: tenantIds },
        source: CalendarEventSource.FOLLOW_UP,
        status: { in: ["CONFIRMED", "TENTATIVE"] },
        deletedAt: null,
        startAt: { gte: lookback, lte: addUtcDays(now, 1) },
      },
      select: { id: true, startAt: true },
    }),
    prisma.aIArtifact.findMany({
      where: {
        userId,
        tenantId: { in: tenantIds },
        status: { in: [AIArtifactStatus.READY, AIArtifactStatus.NEEDS_REVIEW] },
        deletedAt: null,
        createdAt: { gte: recent },
      },
      select: { id: true, type: true, createdAt: true },
    }),
    prisma.auditLog.findMany({
      where: {
        userId,
        action: { in: SECURITY_AUDIT_ACTIONS },
        occurredAt: { gte: recent },
      },
      select: { id: true, action: true, occurredAt: true },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { email: true } }),
  ]);

  if (!user) return;

  const preferences = await getPreferenceViews(userId);
  const emailByCategory = new Map(
    preferences
      .filter((preference) => preference.channel === NotificationChannel.EMAIL)
      .map((preference) => [preference.category, preference]),
  );
  const inAppByCategory = new Map(
    preferences
      .filter((preference) => preference.channel === NotificationChannel.IN_APP)
      .map((preference) => [preference.category, preference]),
  );

  const sentToday = await prisma.notification.count({
    where: {
      userId,
      channel: NotificationChannel.EMAIL,
      status: { in: [NotificationStatus.QUEUED, NotificationStatus.SENT] },
      createdAt: { gte: today },
    },
  });
  let emailCount = sentToday;
  const emailConfigured = isNotificationEmailConfigured();

  const groups = new Map<string, NotificationEvent[]>();
  for (const event of buildEvents(reminders, revisions, followUps, artifacts, auditLogs)) {
    const day = dateKey(event.occurredAt);
    const groupKey = `${event.category}:${event.noun}:${day}`;
    const group = groups.get(groupKey);
    if (group) group.push(event);
    else groups.set(groupKey, [event]);
  }

  for (const [groupKey, events] of groups) {
    const first = events[0];
    if (!first) continue;

    const inAppPreference = inAppByCategory.get(first.category);
    const emailPreference = emailByCategory.get(first.category);
    if (!inAppPreference?.enabled && !emailPreference?.enabled) continue;

    const windowStart = startOfUtcDay(first.occurredAt);
    const windowEnd = addUtcDays(windowStart, 1);
    const batchKey = groupKey;
    const batchId = stableUuid(`notification-batch:${userId}:${batchKey}:${windowStart.toISOString()}`);
    const where = {
      userId_category_key_windowStart: {
        userId,
        category: first.category,
        key: batchKey,
        windowStart,
      },
    };

    const batch = await prisma.notificationBatch.upsert({
      where,
      create: {
        id: batchId,
        userId,
        category: first.category,
        key: batchKey,
        count: 0,
        windowStart,
        windowEnd,
        dispatched: true,
      },
      update: { windowEnd, dispatched: true },
      select: { id: true, count: true },
    });

    const emailId = stableUuid(`notification-email:${batch.id}`);
    const [existing, existingEmail] = await Promise.all([
      prisma.notification.findUnique({
        where: { id: batch.id },
        select: { status: true, data: true },
      }),
      prisma.notification.findUnique({
        where: { id: emailId },
        select: { data: true },
      }),
    ]);
    if (existing?.status === NotificationStatus.CANCELED) continue;

    const inAppSources = readSourceKeys(existing?.data ?? null);
    const emailSources = readSourceKeys(existingEmail?.data ?? null);
    const trackedSources = [...new Set([...inAppSources, ...emailSources])];
    const inAppNewEvents = events.filter((event) => !inAppSources.includes(event.sourceKey));
    const emailNewEvents = events.filter((event) => !emailSources.includes(event.sourceKey));
    const newlyTrackedEvents = events.filter((event) => !trackedSources.includes(event.sourceKey));
    if (newlyTrackedEvents.length === 0 && inAppNewEvents.length === 0 && emailNewEvents.length === 0) {
      continue;
    }

    if (newlyTrackedEvents.length > 0) {
      await prisma.notificationBatch.update({
        where: { id: batch.id },
        data: { count: { increment: newlyTrackedEvents.length } },
      });
    }

    const count = batch.count + newlyTrackedEvents.length;
    const title = `${formatNotificationCategory(first.category)} update`;
    const body = `${countLabel(count, first.noun)} recorded from your saved records. Open CareerOS to review.`;

    if (inAppPreference?.enabled && inAppNewEvents.length > 0) {
      const inAppData = {
        batchId: batch.id,
        count,
        href: first.href,
        sourceKeys: [...new Set([...inAppSources, ...inAppNewEvents.map((event) => event.sourceKey)])].slice(-100),
        generatedBy: "careeros-notifications-v1",
      } satisfies Prisma.InputJsonValue;
      await prisma.notification.upsert({
        where: { id: batch.id },
        create: {
          id: batch.id,
          tenantId,
          userId,
          category: first.category,
          channel: NotificationChannel.IN_APP,
          title,
          body,
          data: inAppData,
          status: NotificationStatus.SENT,
          sentAt: now,
        },
        update: {
          tenantId,
          title,
          body,
          data: inAppData,
          status: NotificationStatus.SENT,
          readAt: null,
          sentAt: now,
        },
      });
    }

    if (!emailPreference?.enabled || emailNewEvents.length === 0) continue;

    const deliveryId = stableUuid(`notification-delivery:${emailId}`);
    const emailData = {
      batchId: batch.id,
      count,
      href: "/notifications",
      sourceKeys: [...new Set([...emailSources, ...emailNewEvents.map((event) => event.sourceKey)])].slice(-100),
      generatedBy: "careeros-notifications-v1",
    } satisfies Prisma.InputJsonValue;

    const quiet = isWithinQuietHours(emailPreference, now, timeZone);
    const capped = emailCount >= NOTIFICATION_DAILY_EMAIL_CAP;
    if (!emailConfigured || quiet || capped) {
      const reason = !emailConfigured
        ? "Email provider is not configured."
        : quiet
          ? "Quiet hours are active."
          : "Daily email cap reached.";

      await prisma.notification.upsert({
        where: { id: emailId },
        create: {
          id: emailId,
          tenantId,
          userId,
          category: first.category,
          channel: NotificationChannel.EMAIL,
          title: NOTIFICATION_EMAIL_SUBJECT,
          body: NOTIFICATION_EMAIL_BODY,
          data: emailData,
          status: NotificationStatus.CANCELED,
        },
        update: { data: emailData, status: NotificationStatus.CANCELED },
      });
      await prisma.notificationDelivery.upsert({
        where: { id: deliveryId },
        create: {
          id: deliveryId,
          notificationId: emailId,
          channel: NotificationChannel.EMAIL,
          provider: emailConfigured ? "RESEND" : null,
          status: NotificationDeliveryStatus.SUPPRESSED,
          attempts: 0,
          error: reason,
        },
        update: {
          status: NotificationDeliveryStatus.SUPPRESSED,
          attempts: 0,
          error: reason,
          deliveredAt: null,
        },
      });
      continue;
    }

    const result = await sendNotificationEmail(user.email);
    emailCount += 1;

    await prisma.notification.upsert({
      where: { id: emailId },
      create: {
        id: emailId,
        tenantId,
        userId,
        category: first.category,
        channel: NotificationChannel.EMAIL,
        title: NOTIFICATION_EMAIL_SUBJECT,
        body: NOTIFICATION_EMAIL_BODY,
        data: emailData,
        status: result.status === "SENT" ? NotificationStatus.SENT : NotificationStatus.FAILED,
        sentAt: result.status === "SENT" ? now : null,
      },
      update: {
        data: emailData,
        status: result.status === "SENT" ? NotificationStatus.SENT : NotificationStatus.FAILED,
        sentAt: result.status === "SENT" ? now : null,
      },
    });

    await prisma.notificationDelivery.upsert({
      where: { id: deliveryId },
      create: {
        id: deliveryId,
        notificationId: emailId,
        channel: NotificationChannel.EMAIL,
        provider: "RESEND",
        providerMessageId: result.providerMessageId,
        status:
          result.status === "SENT"
            ? NotificationDeliveryStatus.DELIVERED
            : NotificationDeliveryStatus.FAILED,
        attempts: 1,
        error: result.error,
        deliveredAt: result.status === "SENT" ? now : null,
      },
      update: {
        providerMessageId: result.providerMessageId,
        status:
          result.status === "SENT"
            ? NotificationDeliveryStatus.DELIVERED
            : NotificationDeliveryStatus.FAILED,
        attempts: { increment: 1 },
        error: result.error,
        deliveredAt: result.status === "SENT" ? now : null,
      },
    });
  }
}

function toNotificationItem(record: {
  id: string;
  category: NotificationCategory;
  channel: NotificationChannel;
  title: string;
  body: string;
  status: NotificationStatus;
  readAt: Date | null;
  sentAt: Date | null;
  createdAt: Date;
  data: Prisma.JsonValue | null;
}): NotificationItem {
  const data = record.data && typeof record.data === "object" && !Array.isArray(record.data)
    ? (record.data as Record<string, unknown>)
    : {};
  return {
    id: record.id,
    category: record.category,
    channel: record.channel,
    title: record.title,
    body: record.body,
    status: record.status,
    readAt: record.readAt?.toISOString() ?? null,
    sentAt: record.sentAt?.toISOString() ?? null,
    createdAt: record.createdAt.toISOString(),
    count: readCount(record.data),
    href: typeof data.href === "string" ? data.href : "/notifications",
  };
}

export async function getNotificationUnreadCount(
  userId: string,
  tenantIds: string[],
): Promise<number> {
  return prisma.notification.count({
    where: {
      userId,
      tenantId: { in: tenantIds },
      channel: NotificationChannel.IN_APP,
      status: NotificationStatus.SENT,
      readAt: null,
    },
  });
}

export async function getNotificationSnapshot(
  userId: string,
  filters: NotificationQueryValues,
  timeZone = "UTC",
): Promise<NotificationSnapshot> {
  const { tenantIds, workspace } = await getAccessibleWorkspaces(userId);
  const now = new Date();
  const tenantId = workspace?.id ?? tenantIds[0];

  if (tenantId) {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (user) {
      await deliverDueNotifications({
        userId,
        tenantId,
        tenantIds,
        timeZone,
        now,
      });
    }
  }

  const where: Prisma.NotificationWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    channel: NotificationChannel.IN_APP,
    ...(filters.status === "unread"
      ? { status: NotificationStatus.SENT, readAt: null }
      : { status: { not: NotificationStatus.CANCELED } }),
    ...(filters.category === "all" ? {} : { category: filters.category }),
  };

  const [records, unreadCount, preferences, deliveryGroups] = await Promise.all([
    prisma.notification.findMany({
      where,
      select: {
        id: true,
        category: true,
        channel: true,
        title: true,
        body: true,
        status: true,
        readAt: true,
        sentAt: true,
        createdAt: true,
        data: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    getNotificationUnreadCount(userId, tenantIds),
    getPreferenceViews(userId),
    prisma.notificationDelivery.groupBy({
      by: ["status"],
      where: { notification: { userId, tenantId: { in: tenantIds } } },
      _count: { _all: true },
    }),
  ]);

  const deliveries: NotificationDeliverySummary = {
    sent: 0,
    failed: 0,
    suppressed: 0,
    pending: 0,
  };
  for (const group of deliveryGroups) {
    const total = group._count._all;
    if (group.status === NotificationDeliveryStatus.DELIVERED) deliveries.sent += total;
    else if (group.status === NotificationDeliveryStatus.FAILED) deliveries.failed += total;
    else if (group.status === NotificationDeliveryStatus.SUPPRESSED) deliveries.suppressed += total;
    else deliveries.pending += total;
  }

  return {
    generatedAt: now.toISOString(),
    workspace,
    emailConfigured: isNotificationEmailConfigured(),
    unreadCount,
    dailyEmailCap: NOTIFICATION_DAILY_EMAIL_CAP,
    filters,
    items: records.map(toNotificationItem),
    preferences,
    deliveries,
    notes: [
      NOTIFICATION_NOTICE,
      "Similar events are grouped per category and UTC day; a grouped item reports its source count.",
      "Quiet hours and the daily cap apply to email delivery. Dismissed groups are not recreated from the same source records.",
    ],
  };
}

export async function markNotificationRead(
  userId: string,
  tenantIds: string[],
  notificationId: string,
): Promise<NotificationItem> {
  const result = await prisma.notification.updateMany({
    where: {
      id: notificationId,
      userId,
      tenantId: { in: tenantIds },
      channel: NotificationChannel.IN_APP,
      status: { not: NotificationStatus.CANCELED },
    },
    data: { status: NotificationStatus.READ, readAt: new Date() },
  });
  if (result.count === 0) throw new NotFoundError("Notification not found.");

  const record = await prisma.notification.findUniqueOrThrow({
    where: { id: notificationId },
    select: {
      id: true,
      category: true,
      channel: true,
      title: true,
      body: true,
      status: true,
      readAt: true,
      sentAt: true,
      createdAt: true,
      data: true,
    },
  });
  return toNotificationItem(record);
}

export async function dismissNotification(
  userId: string,
  tenantIds: string[],
  notificationId: string,
): Promise<NotificationItem> {
  const result = await prisma.notification.updateMany({
    where: {
      id: notificationId,
      userId,
      tenantId: { in: tenantIds },
      channel: NotificationChannel.IN_APP,
      status: { not: NotificationStatus.CANCELED },
    },
    data: {
      status: NotificationStatus.CANCELED,
      readAt: new Date(),
    },
  });
  if (result.count === 0) throw new NotFoundError("Notification not found.");

  const record = await prisma.notification.findUniqueOrThrow({
    where: { id: notificationId },
    select: {
      id: true,
      category: true,
      channel: true,
      title: true,
      body: true,
      status: true,
      readAt: true,
      sentAt: true,
      createdAt: true,
      data: true,
    },
  });
  return toNotificationItem(record);
}

export async function updateNotificationPreference(
  userId: string,
  input: NotificationPreferenceInput,
): Promise<NotificationPreferenceView> {
  if (input.channel === NotificationChannel.PUSH) {
    throw new ForbiddenError("Push notifications are not available in this release.");
  }

  const quietHoursStart = input.enabled ? input.quietHoursStart ?? null : null;
  const quietHoursEnd = input.enabled ? input.quietHoursEnd ?? null : null;

  const record = await prisma.notificationPreference.upsert({
    where: {
      userId_category_channel: {
        userId,
        category: input.category,
        channel: input.channel,
      },
    },
    create: {
      userId,
      category: input.category,
      channel: input.channel,
      enabled: input.enabled,
      quietHoursStart,
      quietHoursEnd,
    },
    update: {
      enabled: input.enabled,
      quietHoursStart,
      quietHoursEnd,
    },
    select: {
      id: true,
      category: true,
      channel: true,
      enabled: true,
      quietHoursStart: true,
      quietHoursEnd: true,
    },
  });

  return effectivePreferences([record]).find(
    (preference) =>
      preference.category === record.category && preference.channel === record.channel,
  )!;
}
