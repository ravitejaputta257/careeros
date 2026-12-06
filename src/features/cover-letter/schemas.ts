import { z } from "zod";
import {
  COVER_LETTER_CLAIM_KINDS,
  COVER_LETTER_LENGTHS,
  COVER_LETTER_SOURCE_TYPES,
  COVER_LETTER_STATUSES,
  COVER_LETTER_TONES,
  type CoverLetterClaimKind,
  type CoverLetterLengthValue,
  type CoverLetterSourceTypeValue,
  type CoverLetterStatusValue,
  type CoverLetterToneValue,
} from "@/features/cover-letter/constants";

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const optionalUuid = z
  .union([z.string().uuid(), z.literal("")])
  .optional()
  .transform((value) => (value ? value : undefined));

export const coverLetterGenerationSchema = z
  .object({
    resumeId: z.string().uuid("Select a valid resume."),
    versionId: z.string().uuid("Select a valid resume version."),
    targetRoleId: optionalUuid,
    applicationId: optionalUuid,
    jobDescription: optionalText(12000),
    notes: optionalText(2000),
    tone: z.enum(COVER_LETTER_TONES).default("STANDARD"),
    length: z.enum(COVER_LETTER_LENGTHS).default("STANDARD"),
  })
  .superRefine((value, ctx) => {
    if (!value.targetRoleId && !value.jobDescription) {
      ctx.addIssue({
        code: "custom",
        path: ["jobDescription"],
        message: "Provide a target role or paste a job description.",
      });
    }
  });

export const coverLetterListQuerySchema = z.object({
  q: z.string().trim().max(120).default(""),
  status: z.union([z.enum(COVER_LETTER_STATUSES), z.literal("ALL")]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const coverLetterVersionSaveSchema = z.object({
  subject: optionalText(255),
  body: requiredText("Letter body", 12000),
  verified: z
    .boolean()
    .refine((value) => value, "Confirm that you checked every claim before saving."),
});

export const coverLetterStatusUpdateSchema = z.object({
  status: z.enum(["REVIEWED", "FINAL", "ARCHIVED"]),
});

export const coverLetterTitleUpdateSchema = z.object({
  title: requiredText("Title", 255),
});

export const coverLetterFeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: optionalText(2000),
});

export const coverLetterExportSchema = z.object({
  versionId: z.string().uuid().optional(),
});

const sourceSchema = z.object({
  id: z.string().uuid(),
  sourceType: z.enum(COVER_LETTER_SOURCE_TYPES),
  label: requiredText("Source label", 255),
  excerpt: requiredText("Source excerpt", 2000),
});

const claimSchema = z.object({
  id: requiredText("Claim id", 100),
  kind: z.enum(COVER_LETTER_CLAIM_KINDS),
  label: requiredText("Claim label", 255),
  text: requiredText("Claim text", 4000),
  sourceIds: z.array(z.string().uuid()).max(40),
});

const uncertaintySchema = z.object({
  id: requiredText("Uncertainty id", 100),
  message: requiredText("Uncertainty message", 1000),
  sourceIds: z.array(z.string().uuid()).max(40),
});

export const coverLetterPayloadSchema = z.object({
  subject: requiredText("Subject", 255),
  body: requiredText("Body", 12000),
  claims: z.array(claimSchema).max(20),
  uncertainties: z.array(uncertaintySchema).max(10),
  sources: z.array(sourceSchema).max(60),
});

export const coverLetterContentSchema = coverLetterPayloadSchema.extend({
  schemaVersion: z.literal("1"),
  target: z.object({
    resumeId: z.string().uuid(),
    versionId: z.string().uuid(),
    applicationId: z.string().uuid().optional(),
    targetRoleId: z.string().uuid().optional(),
    targetRoleTitle: optionalText(255),
    companyName: optionalText(255),
    jobTitle: optionalText(255),
    jobDescriptionProvided: z.boolean(),
    notes: optionalText(2000),
    tone: z.enum(COVER_LETTER_TONES),
    length: z.enum(COVER_LETTER_LENGTHS),
  }),
  generatedAt: z.string().max(40),
  provider: z.object({
    key: requiredText("Provider key", 100),
    name: requiredText("Provider name", 255),
    model: requiredText("Provider model", 255),
    mode: z.enum(["deterministic", "http"]),
    fallbackReason: optionalText(500),
  }),
  prompt: z.object({
    key: requiredText("Prompt key", 100),
    version: z.number().int().min(1).max(1000),
  }),
  needsVerification: z.literal(true),
});

export type CoverLetterGenerationValues = z.infer<typeof coverLetterGenerationSchema>;
export type CoverLetterListQueryValues = z.infer<typeof coverLetterListQuerySchema>;
export type CoverLetterVersionSaveValues = z.infer<typeof coverLetterVersionSaveSchema>;
export type CoverLetterStatusUpdateValues = z.infer<typeof coverLetterStatusUpdateSchema>;
export type CoverLetterTitleUpdateValues = z.infer<typeof coverLetterTitleUpdateSchema>;
export type CoverLetterFeedbackValues = z.infer<typeof coverLetterFeedbackSchema>;

export type CoverLetterSource = {
  id: string;
  sourceType: CoverLetterSourceTypeValue;
  label: string;
  excerpt: string;
};

export type CoverLetterClaim = {
  id: string;
  kind: CoverLetterClaimKind;
  label: string;
  text: string;
  sourceIds: string[];
};

export type CoverLetterUncertainty = {
  id: string;
  message: string;
  sourceIds: string[];
};

export type CoverLetterPayload = {
  subject: string;
  body: string;
  claims: CoverLetterClaim[];
  uncertainties: CoverLetterUncertainty[];
  sources: CoverLetterSource[];
};

export type CoverLetterContent = CoverLetterPayload & {
  schemaVersion: "1";
  target: {
    resumeId: string;
    versionId: string;
    applicationId?: string;
    targetRoleId?: string;
    targetRoleTitle?: string;
    companyName?: string;
    jobTitle?: string;
    jobDescriptionProvided: boolean;
    notes?: string;
    tone: CoverLetterToneValue;
    length: CoverLetterLengthValue;
  };
  generatedAt: string;
  provider: {
    key: string;
    name: string;
    model: string;
    mode: "deterministic" | "http";
    fallbackReason?: string;
  };
  prompt: { key: string; version: number };
  needsVerification: true;
};

export function isCoverLetterStatus(value: string): value is CoverLetterStatusValue {
  return (COVER_LETTER_STATUSES as readonly string[]).includes(value);
}
