import type {
  NotificationCategory,
  NotificationChannel,
  NotificationStatus,
} from "@prisma/client";
import type { WorkspaceSummary } from "@/server/workspaces/workspace-service";

export type { NotificationCategory, NotificationChannel, NotificationStatus } from "@prisma/client";

export type NotificationStatusFilter = "all" | "unread";

export type NotificationQueryValues = {
  status: NotificationStatusFilter;
  category: NotificationCategory | "all";
};

export type NotificationPreferenceView = {
  id: string | null;
  category: NotificationCategory;
  channel: NotificationChannel;
  enabled: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  available: boolean;
  saved: boolean;
};

export type NotificationItem = {
  id: string;
  category: NotificationCategory;
  channel: NotificationChannel;
  title: string;
  body: string;
  status: NotificationStatus;
  readAt: string | null;
  sentAt: string | null;
  createdAt: string;
  count: number;
  href: string;
};

export type NotificationDeliverySummary = {
  sent: number;
  failed: number;
  suppressed: number;
  pending: number;
};

export type NotificationSnapshot = {
  generatedAt: string;
  workspace: WorkspaceSummary | null;
  emailConfigured: boolean;
  unreadCount: number;
  dailyEmailCap: number;
  filters: NotificationQueryValues;
  items: NotificationItem[];
  preferences: NotificationPreferenceView[];
  deliveries: NotificationDeliverySummary;
  notes: string[];
};

export type NotificationPreferenceInput = {
  category: NotificationCategory;
  channel: NotificationChannel;
  enabled: boolean;
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
};
