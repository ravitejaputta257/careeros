import { z } from "zod";
import {
  ANALYSIS_CATEGORIES,
  ANALYSIS_SEVERITIES,
  ANALYSIS_SOURCE_TYPES,
  SUGGESTION_STATUSES,
  type AnalysisCategory,
  type AnalysisSeverity,
  type AnalysisSourceType,
  type SuggestionStatus,
} from "@/features/resume-analysis/constants";

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const optionalUuid = z
  .union([z.string().uuid(), z.literal("")])
  .optional()
  .transform((value) => (value ? value : undefined));

export const analysisRequestSchema = z
  .object({
    versionId: z.string().uuid("Select a valid resume version."),
    targetRoleId: optionalUuid,
    jobDescription: optionalText(12000),
    notes: optionalText(2000),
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

export const analysisListQuerySchema = z.object({
  versionId: z.string().uuid().optional(),
});

export const suggestionIdSchema = z
  .string()
  .trim()
  .min(1, "Suggestion ID is required")
  .max(100)
  .regex(/^[A-Za-z0-9._-]+$/, "Suggestion ID contains unsupported characters");

export const suggestionStateUpdateSchema = z
  .object({
    status: z.enum(["PENDING", "ACCEPTED", "EDITED", "IGNORED"]),
    editedText: optionalText(4000),
    note: optionalText(1000),
  })
  .superRefine((value, ctx) => {
    if (value.status === "EDITED" && !value.editedText) {
      ctx.addIssue({
        code: "custom",
        path: ["editedText"],
        message: "Edited suggestions need replacement text.",
      });
    }
  });

export const saveSuggestionSchema = z.object({
  sectionId: z.string().uuid("Select a valid resume section."),
  text: optionalText(4000),
  verified: z.boolean().default(false),
});

export const analysisFeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: optionalText(2000),
});

const sourceSchema = z.object({
  id: z.string().uuid(),
  sourceType: z.enum(ANALYSIS_SOURCE_TYPES),
  label: requiredText("Source label", 255),
  excerpt: requiredText("Source excerpt", 2000),
});

const scoreSchema = z.object({
  id: requiredText("Score id", 100),
  label: requiredText("Score label", 120),
  score: z.number().int().min(0).max(100),
  rationale: requiredText("Score rationale", 1000),
  sourceIds: z.array(z.string().uuid()).max(40),
});

const findingSchema = z.object({
  id: requiredText("Finding id", 100),
  category: z.enum(ANALYSIS_CATEGORIES),
  severity: z.enum(ANALYSIS_SEVERITIES),
  title: requiredText("Finding title", 255),
  detail: requiredText("Finding detail", 2000),
  sourceIds: z.array(z.string().uuid()).max(40),
});

const suggestionSchema = z.object({
  id: requiredText("Suggestion id", 100),
  category: z.enum(ANALYSIS_CATEGORIES),
  priority: z.enum(["high", "medium", "low"]),
  title: requiredText("Suggestion title", 255),
  recommendation: requiredText("Recommendation", 2000),
  rationale: requiredText("Rationale", 1000),
  originalText: optionalText(4000),
  suggestedText: optionalText(4000),
  requiresVerification: z.boolean(),
  sourceIds: z.array(z.string().uuid()).max(40),
  targetSectionId: z.string().uuid().optional(),
  targetField: z.enum(["text", "bullets", "skills"]).optional(),
});

const uncertaintySchema = z.object({
  id: requiredText("Uncertainty id", 100),
  message: requiredText("Uncertainty message", 1000),
  sourceIds: z.array(z.string().uuid()).max(40),
});

export const analysisPayloadSchema = z.object({
  summary: z.object({
    headline: requiredText("Headline", 255),
    overview: requiredText("Overview", 2000),
    strengths: z.array(requiredText("Strength", 400)).max(8),
    priorityActions: z.array(requiredText("Priority action", 400)).max(8),
  }),
  scores: z.array(scoreSchema).max(10),
  findings: z.array(findingSchema).max(30),
  suggestions: z.array(suggestionSchema).max(20),
  uncertainties: z.array(uncertaintySchema).max(10),
  sources: z.array(sourceSchema).max(60),
});

const suggestionStateSchema = z.object({
  status: z.enum(SUGGESTION_STATUSES),
  editedText: optionalText(4000),
  note: optionalText(1000),
  updatedAt: z.string().max(40),
});

export const analysisContentSchema = analysisPayloadSchema.extend({
  schemaVersion: z.literal("1"),
  target: z.object({
    resumeId: z.string().uuid(),
    versionId: z.string().uuid(),
    targetRoleId: z.string().uuid().optional(),
    targetRoleTitle: optionalText(255),
    jobDescriptionProvided: z.boolean(),
    notes: optionalText(2000),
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
  suggestionStates: z.record(z.string(), suggestionStateSchema).default({}),
});

export type AnalysisRequestValues = z.infer<typeof analysisRequestSchema>;
export type AnalysisFeedbackValues = z.infer<typeof analysisFeedbackSchema>;
export type SaveSuggestionValues = z.infer<typeof saveSuggestionSchema>;
export type SuggestionStateUpdateValues = z.infer<typeof suggestionStateUpdateSchema>;

export type AnalysisScore = {
  id: string;
  label: string;
  score: number;
  rationale: string;
  sourceIds: string[];
};

export type AnalysisFinding = {
  id: string;
  category: AnalysisCategory;
  severity: AnalysisSeverity;
  title: string;
  detail: string;
  sourceIds: string[];
};

export type AnalysisSuggestion = {
  id: string;
  category: AnalysisCategory;
  priority: "high" | "medium" | "low";
  title: string;
  recommendation: string;
  rationale: string;
  originalText?: string;
  suggestedText?: string;
  requiresVerification: boolean;
  sourceIds: string[];
  targetSectionId?: string;
  targetField?: "text" | "bullets" | "skills";
};

export type AnalysisUncertainty = {
  id: string;
  message: string;
  sourceIds: string[];
};

export type AnalysisSource = {
  id: string;
  sourceType: AnalysisSourceType;
  label: string;
  excerpt: string;
};

export type AnalysisPayload = {
  summary: {
    headline: string;
    overview: string;
    strengths: string[];
    priorityActions: string[];
  };
  scores: AnalysisScore[];
  findings: AnalysisFinding[];
  suggestions: AnalysisSuggestion[];
  uncertainties: AnalysisUncertainty[];
  sources: AnalysisSource[];
};

export type SuggestionState = {
  status: SuggestionStatus;
  editedText?: string;
  note?: string;
  updatedAt: string;
};

export type ResumeAnalysisContent = AnalysisPayload & {
  schemaVersion: "1";
  target: {
    resumeId: string;
    versionId: string;
    targetRoleId?: string;
    targetRoleTitle?: string;
    jobDescriptionProvided: boolean;
    notes?: string;
  };
  generatedAt: string;
  provider: {
    key: string;
    name: string;
    model: string;
    mode: "deterministic" | "http";
    fallbackReason?: string;
  };
  prompt: {
    key: string;
    version: number;
  };
  suggestionStates: Record<string, SuggestionState>;
};
