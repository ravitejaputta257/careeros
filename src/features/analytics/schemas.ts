import { z } from "zod";
import { ANALYTICS_RANGES } from "@/features/analytics/constants";

export const analyticsQuerySchema = z.object({
  range: z.enum(ANALYTICS_RANGES).default("30d"),
  roleId: z
    .union([z.literal("all"), z.string().uuid("Enter a valid target role ID.")])
    .default("all"),
});
