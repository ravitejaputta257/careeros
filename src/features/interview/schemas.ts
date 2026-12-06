import { z } from "zod";
import {
  INTERVIEW_DIFFICULTIES,
  INTERVIEW_RUBRIC_CRITERIA,
  INTERVIEW_RUBRIC_SCALE,
  INTERVIEW_SESSION_MODES,
  INTERVIEW_SESSION_STATUSES,
  type InterviewDifficultyValue,
  type InterviewSessionModeValue,
  type InterviewSessionStatusValue,
} from "@/features/interview/constants";

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const optionalUuid = z
  .union([z.string().uuid(), z.literal("")])
  .optional()
  .transform((value) => (value ? value : undefined));

export const interviewQuestionSetListQuerySchema = z.object({
  q: z.string().trim().max(120).default(""),
  role: z.string().trim().max(100).default("ALL"),
  topic: z.string().trim().max(100).default("ALL"),
  difficulty: z.union([z.enum(INTERVIEW_DIFFICULTIES), z.literal("ALL")]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const interviewSessionListQuerySchema = z.object({
  q: z.string().trim().max(120).default(""),
  status: z.union([z.enum(INTERVIEW_SESSION_STATUSES), z.literal("ALL")]).default("ALL"),
  mode: z.union([z.enum(INTERVIEW_SESSION_MODES), z.literal("ALL")]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const interviewSessionCreateSchema = z
  .object({
    questionSetId: optionalUuid,
    customPrompt: optionalText(1000),
    title: optionalText(255),
    mode: z.enum(INTERVIEW_SESSION_MODES).default("TEXT"),
    applicationId: optionalUuid,
  })
  .superRefine((value, ctx) => {
    if (Boolean(value.questionSetId) === Boolean(value.customPrompt)) {
      ctx.addIssue({
        code: "custom",
        path: ["questionSetId"],
        message: "Choose one curated question set or enter a custom prompt.",
      });
    }
  });

export const interviewSessionStatusSchema = z.object({
  status: z.enum(["COMPLETED", "CANCELED"]),
});

export const interviewStarFieldsSchema = z.object({
  situation: requiredText("Situation", 2000),
  task: requiredText("Task", 2000),
  action: requiredText("Action", 2000),
  result: requiredText("Result", 2000),
  reflection: requiredText("Reflection", 2000),
});

export const interviewAnswerSaveSchema = interviewStarFieldsSchema.extend({
  timeSpentSec: z.number().int().min(0).max(36000),
});

export const interviewStarEnvelopeSchema = z.object({
  schemaVersion: z.literal("1"),
  star: interviewStarFieldsSchema,
  savedAt: z.string().max(40),
});

export const interviewSelfAssessmentSchema = z.object({
  clarity: z.number().int().min(INTERVIEW_RUBRIC_SCALE.min).max(INTERVIEW_RUBRIC_SCALE.max),
  relevance: z.number().int().min(INTERVIEW_RUBRIC_SCALE.min).max(INTERVIEW_RUBRIC_SCALE.max),
  evidence: z.number().int().min(INTERVIEW_RUBRIC_SCALE.min).max(INTERVIEW_RUBRIC_SCALE.max),
  confidence: z.number().int().min(INTERVIEW_RUBRIC_SCALE.min).max(INTERVIEW_RUBRIC_SCALE.max),
  notes: optionalText(2000),
});

export const interviewRubricEnvelopeSchema = z.object({
  schemaVersion: z.literal("1"),
  criteria: z
    .array(
      z.object({
        key: z.enum(["clarity", "relevance", "evidence", "confidence"]),
        label: requiredText("Criterion label", 100),
        rating: z.number().int().min(INTERVIEW_RUBRIC_SCALE.min).max(INTERVIEW_RUBRIC_SCALE.max),
        maxRating: z.literal(INTERVIEW_RUBRIC_SCALE.max),
      }),
    )
    .length(INTERVIEW_RUBRIC_CRITERIA.length),
  overallScore: z.number().min(INTERVIEW_RUBRIC_SCALE.min).max(INTERVIEW_RUBRIC_SCALE.max),
  formula: z.literal("Average of four 1-5 ratings"),
  notes: z.string().max(2000).optional(),
});

export type InterviewQuestionSetListQueryValues = z.infer<
  typeof interviewQuestionSetListQuerySchema
>;
export type InterviewSessionListQueryValues = z.infer<typeof interviewSessionListQuerySchema>;
export type InterviewSessionCreateValues = z.infer<typeof interviewSessionCreateSchema>;
export type InterviewSessionStatusValues = z.infer<typeof interviewSessionStatusSchema>;
export type InterviewStarFields = z.infer<typeof interviewStarFieldsSchema>;
export type InterviewAnswerSaveValues = z.infer<typeof interviewAnswerSaveSchema>;
export type InterviewStarEnvelope = z.infer<typeof interviewStarEnvelopeSchema>;
export type InterviewSelfAssessmentValues = z.infer<typeof interviewSelfAssessmentSchema>;
export type InterviewRubricEnvelope = z.infer<typeof interviewRubricEnvelopeSchema>;

export type InterviewDifficultyFilter = InterviewDifficultyValue | "ALL";
export type InterviewSessionModeFilter = InterviewSessionModeValue | "ALL";
export type InterviewSessionStatusFilter = InterviewSessionStatusValue | "ALL";

export function isInterviewDifficulty(value: string): value is InterviewDifficultyValue {
  return (INTERVIEW_DIFFICULTIES as readonly string[]).includes(value);
}
