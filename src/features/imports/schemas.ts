import { z } from "zod";
import { APPLICATION_SOURCES } from "@/features/applications/constants";
import {
  IMPORT_APPLICATION_DESCRIPTION_MAX,
  IMPORT_FIELD_MAX,
  IMPORT_ORDERS,
  IMPORT_SORTS,
  IMPORT_STATUS_FILTERS,
  IMPORT_TEXT_MAX,
  IMPORT_URL_MAX,
} from "@/features/imports/constants";

const uuid = z.string().uuid("Enter a valid ID.");

const optionalText = (max: number) => z.string().trim().max(max).optional();

const optionalUrl = z
  .union([
    z.literal(""),
    z.string().trim().url("Enter a valid URL").max(IMPORT_URL_MAX, "Use 2048 characters or fewer"),
  ])
  .optional();

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date in YYYY-MM-DD format");

export const importDraftListQuerySchema = z.object({
  status: z.enum(IMPORT_STATUS_FILTERS).default("ALL"),
  q: z.string().trim().max(IMPORT_FIELD_MAX).optional(),
  sort: z.enum(IMPORT_SORTS).default("updated"),
  order: z.enum(IMPORT_ORDERS).default("desc"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

export const importDraftCreateSchema = z.object({
  titleHint: optionalText(IMPORT_FIELD_MAX),
  companyHint: optionalText(IMPORT_FIELD_MAX),
  sourceUrl: optionalUrl,
  text: z
    .string()
    .trim()
    .min(1, "Paste the job description you want to import")
    .max(IMPORT_TEXT_MAX, `Use ${IMPORT_TEXT_MAX} characters or fewer`),
});

export const importDraftStatusUpdateSchema = z.object({
  status: z.enum(["REVIEW_CONFIRMED", "REJECTED"]),
});

export const applicationFromImportSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(1, "Company is required")
    .max(IMPORT_FIELD_MAX, "Use 255 characters or fewer"),
  title: z
    .string()
    .trim()
    .min(1, "Role title is required")
    .max(IMPORT_FIELD_MAX, "Use 255 characters or fewer"),
  source: z.enum(APPLICATION_SOURCES).default("OTHER"),
  appliedAt: z.union([dateOnly, z.literal("")]).default(""),
  sourceUrl: optionalUrl,
  description: z
    .string()
    .trim()
    .max(
      IMPORT_APPLICATION_DESCRIPTION_MAX,
      `Use ${IMPORT_APPLICATION_DESCRIPTION_MAX} characters or fewer`,
    )
    .default(""),
});

export const importPayloadSchema = z.object({
  version: z.literal(1),
  sourceType: z.literal("JOB_DESCRIPTION"),
  text: z.string(),
  charCount: z.number().int().nonnegative(),
  titleHint: z.string().nullable(),
  companyHint: z.string().nullable(),
  sourceUrl: z.string().nullable(),
  importedAt: z.string(),
  applicationId: uuid.nullable().optional(),
});

export type ImportDraftListQueryValues = z.infer<typeof importDraftListQuerySchema>;
export type ImportDraftCreateValues = z.infer<typeof importDraftCreateSchema>;
export type ImportDraftStatusUpdateValues = z.infer<typeof importDraftStatusUpdateSchema>;
export type ApplicationFromImportValues = z.infer<typeof applicationFromImportSchema>;
export type ImportDraftFormInput = z.input<typeof importDraftCreateSchema>;
export type ApplicationFromImportFormInput = z.input<typeof applicationFromImportSchema>;
export type ImportPayload = z.infer<typeof importPayloadSchema>;
