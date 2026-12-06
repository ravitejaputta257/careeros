import { formatDateTime } from "@/lib/date";
import {
  NOTIFICATION_CATEGORY_LABELS,
  NOTIFICATION_CHANNEL_LABELS,
} from "@/features/notifications/constants";
import type { NotificationCategory, NotificationChannel } from "@prisma/client";

export function formatNotificationCategory(category: NotificationCategory): string {
  return NOTIFICATION_CATEGORY_LABELS[category];
}

export function formatNotificationChannel(channel: NotificationChannel): string {
  return NOTIFICATION_CHANNEL_LABELS[channel];
}

export function formatNotificationTime(value: string | null, timeZone: string): string {
  return value ? formatDateTime(value, timeZone) : "Not yet opened";
}

export function formatNotificationCount(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
