import type { NotificationCategory, NotificationChannel } from "@prisma/client";

export const NOTIFICATION_CATEGORIES = [
  "APPLICATION",
  "CALENDAR",
  "DSA",
  "ROADMAP",
  "AI",
  "INTERVIEW",
  "BILLING",
  "SECURITY",
  "PRODUCT",
] as const;

export const NOTIFICATION_CHANNELS = ["IN_APP", "EMAIL", "PUSH"] as const;

export const NOTIFICATION_AVAILABLE_CHANNELS = ["IN_APP", "EMAIL"] as const;

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, string> = {
  APPLICATION: "Applications",
  CALENDAR: "Calendar",
  DSA: "DSA",
  ROADMAP: "Roadmap",
  AI: "AI results",
  INTERVIEW: "Interviews",
  BILLING: "Billing",
  SECURITY: "Security",
  PRODUCT: "Product",
};

export const NOTIFICATION_CHANNEL_LABELS: Record<NotificationChannel, string> = {
  IN_APP: "In-app",
  EMAIL: "Email",
  PUSH: "Push",
};

export const NOTIFICATION_STATUSES = ["all", "unread"] as const;

export const NOTIFICATION_DAILY_EMAIL_CAP = 5;
export const NOTIFICATION_LOOKBACK_DAYS = 7;
export const NOTIFICATION_RECENT_DAYS = 1;
export const NOTIFICATION_QUICK_HOUR_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const NOTIFICATION_NOTICE =
  "Notifications are generated only from records you saved in CareerOS. Nothing is sent to an external address unless an email provider is configured and you enable email notifications.";

export const NOTIFICATION_EMAIL_SUBJECT = "CareerOS notification";

export const NOTIFICATION_EMAIL_BODY =
  "You have a new CareerOS notification. Open the app to review it. This email intentionally contains no job, company, salary, or security details.";

export const NOTIFICATION_PREFERENCES_NOTE =
  "In-app notifications are on by default. Email is opt-in and requires a configured provider. Push is not available in this release.";
