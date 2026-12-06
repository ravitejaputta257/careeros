import { z } from "zod";
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_QUICK_HOUR_PATTERN,
  NOTIFICATION_STATUSES,
} from "@/features/notifications/constants";

export const notificationQuerySchema = z.object({
  status: z.enum(NOTIFICATION_STATUSES).default("unread"),
  category: z
    .union([z.literal("all"), z.enum(NOTIFICATION_CATEGORIES)])
    .default("all"),
});

export const notificationActionSchema = z
  .object({
    action: z.enum(["read", "dismiss"]),
  })
  .strict();

const quietHourSchema = z
  .string()
  .regex(NOTIFICATION_QUICK_HOUR_PATTERN, "Use HH:mm in 24-hour time.")
  .nullable()
  .optional();

export const notificationPreferenceUpdateSchema = z
  .object({
    category: z.enum(NOTIFICATION_CATEGORIES),
    channel: z.enum(NOTIFICATION_CHANNELS),
    enabled: z.boolean(),
    quietHoursStart: quietHourSchema,
    quietHoursEnd: quietHourSchema,
  })
  .strict()
  .superRefine((value, context) => {
    const hasStart = Boolean(value.quietHoursStart);
    const hasEnd = Boolean(value.quietHoursEnd);
    if (hasStart !== hasEnd) {
      context.addIssue({
        code: "custom",
        path: [hasStart ? "quietHoursEnd" : "quietHoursStart"],
        message: "Set both quiet-hour fields or leave both empty.",
      });
    }
  });
