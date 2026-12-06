import { notificationQuerySchema } from "@/features/notifications/schemas";
import type { NotificationQueryValues } from "@/features/notifications/types";

type RawQuery = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseNotificationQuery(query: RawQuery): NotificationQueryValues {
  return notificationQuerySchema.parse({
    status: first(query.status) || "unread",
    category: first(query.category) || "all",
  });
}

export function notificationQueryHref(values: NotificationQueryValues): string {
  const params = new URLSearchParams();
  if (values.status !== "unread") params.set("status", values.status);
  if (values.category !== "all") params.set("category", values.category);
  const search = params.toString();
  return search ? `/notifications?${search}` : "/notifications";
}
