import { z } from "zod";
import {
  DSA_DIFFICULTIES,
  DSA_PLATFORMS,
  DSA_REVISION_VIEWS,
  DSA_STATUSES,
  isDsaSolvedStatus,
  type DsaDifficultyValue,
  type DsaPlatformValue,
  type DsaRevisionStatusValue,
  type DsaStatusValue,
} from "@/features/dsa/constants";

const dateOnly = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date in YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  }, "Use a valid calendar date");

const dateValue = z.union([dateOnly, z.literal("")]);
const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max);
const optionalText = (max: number) => z.string().trim().max(max).default("");

function notFutureDate(value: string | undefined, ctx: z.RefinementCtx, field: string): void {
  if (!value) return;
  const today = new Date().toISOString().slice(0, 10);
  if (value > today) {
    ctx.addIssue({
      code: "custom",
      path: [field],
      message: "The date cannot be in the future",
    });
  }
}

function solvedDateRules(
  value: { status: DsaStatusValue; solvedAt?: string },
  ctx: z.RefinementCtx,
  requireWhenSolved: boolean,
): void {
  const solved = isDsaSolvedStatus(value.status);
  const hasDate = Boolean(value.solvedAt);

  if (solved && requireWhenSolved && !hasDate) {
    ctx.addIssue({
      code: "custom",
      path: ["solvedAt"],
      message: "Choose the date you solved this problem",
    });
  }

  if (!solved && hasDate) {
    ctx.addIssue({
      code: "custom",
      path: ["solvedAt"],
      message: "Date solved is only allowed for Solved or Mastered",
    });
  }

  notFutureDate(value.solvedAt, ctx, "solvedAt");
}

const dsaProblemFields = z.object({
  title: requiredText("Title", 255),
  platform: z.enum(DSA_PLATFORMS).default("LEETCODE"),
  externalId: optionalText(100),
  url: z
    .union([z.string().trim().url("Enter a valid URL").max(2048), z.literal("")])
    .default(""),
  difficulty: z.enum(DSA_DIFFICULTIES).default("EASY"),
  status: z.enum(DSA_STATUSES).default("NOT_STARTED"),
  pattern: optionalText(255),
  topicIds: z.array(z.string().uuid()).max(20).default([]),
  notes: optionalText(4000),
  hint: optionalText(4000),
});

export const dsaProblemCreateSchema = dsaProblemFields
  .extend({
    nextReviewDate: dateValue.default(""),
    solvedAt: dateValue.optional(),
  })
  .superRefine((value, ctx) => {
    solvedDateRules(value, ctx, true);
  });

export const dsaProblemUpdateSchema = dsaProblemCreateSchema;

export const dsaProblemListQuerySchema = z.object({
  q: z.string().trim().max(120).default(""),
  platform: z.union([z.enum(DSA_PLATFORMS), z.literal("ALL")]).default("ALL"),
  difficulty: z.union([z.enum(DSA_DIFFICULTIES), z.literal("ALL")]).default("ALL"),
  status: z.union([z.enum(DSA_STATUSES), z.literal("ALL")]).default("ALL"),
  topic: z.string().trim().max(100).default("ALL"),
  due: z.enum(["ALL", "DUE"]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const dsaStatusUpdateSchema = z
  .object({
    status: z.enum(DSA_STATUSES),
    solvedAt: dateValue.optional(),
  })
  .superRefine((value, ctx) => {
    solvedDateRules(value, ctx, true);
  });

export const dsaRevisionListQuerySchema = z.object({
  view: z.enum(DSA_REVISION_VIEWS).default("DUE"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const dsaRevisionUpdateSchema = z
  .object({
    status: z.enum(["COMPLETED", "SKIPPED"]).optional(),
    dueAt: dateOnly.optional(),
  })
  .superRefine((value, ctx) => {
    const hasStatus = value.status !== undefined;
    const hasDueAt = value.dueAt !== undefined;
    if (hasStatus === hasDueAt) {
      ctx.addIssue({
        code: "custom",
        path: ["status"],
        message: "Provide either a new status or a new due date, not both",
      });
    }
  });

export const dsaNotesEnvelopeSchema = z.object({
  schemaVersion: z.literal("1"),
  notes: z.string().max(4000),
  hint: z.string().max(4000),
  savedAt: z.string().max(40).optional(),
});

export type DsaProblemCreateValues = z.infer<typeof dsaProblemCreateSchema>;
export type DsaProblemUpdateValues = z.infer<typeof dsaProblemUpdateSchema>;
export type DsaProblemListQueryValues = z.infer<typeof dsaProblemListQuerySchema>;
export type DsaStatusUpdateValues = z.infer<typeof dsaStatusUpdateSchema>;
export type DsaRevisionListQueryValues = z.infer<typeof dsaRevisionListQuerySchema>;
export type DsaRevisionUpdateValues = z.infer<typeof dsaRevisionUpdateSchema>;
export type DsaNotesEnvelope = z.infer<typeof dsaNotesEnvelopeSchema>;

export type DsaPlatformFilter = DsaPlatformValue | "ALL";
export type DsaDifficultyFilter = DsaDifficultyValue | "ALL";
export type DsaStatusFilter = DsaStatusValue | "ALL";
export type DsaRevisionStatusFilter = DsaRevisionStatusValue;

export function isDsaPlatform(value: string): value is DsaPlatformValue {
  return (DSA_PLATFORMS as readonly string[]).includes(value);
}

export function isDsaDifficulty(value: string): value is DsaDifficultyValue {
  return (DSA_DIFFICULTIES as readonly string[]).includes(value);
}

export function isDsaStatus(value: string): value is DsaStatusValue {
  return (DSA_STATUSES as readonly string[]).includes(value);
}
