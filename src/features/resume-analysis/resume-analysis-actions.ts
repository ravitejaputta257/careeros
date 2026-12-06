"use server";

import { z } from "zod";
import {
  analysisFeedbackSchema,
  analysisRequestSchema,
  saveSuggestionSchema,
  suggestionStateUpdateSchema,
} from "@/features/resume-analysis/schemas";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import { revalidateResumeAnalysisPaths } from "@/server/resume-analysis/resume-analysis-revalidation";
import {
  requestAnalysis,
  saveSuggestionToResume,
  setSuggestionState,
  submitAnalysisFeedback,
} from "@/server/resume-analysis/resume-analysis-service";
import type { ResumeAnalysisDetail } from "@/features/resume-analysis/types";
import type { ActionResult } from "@/types/action";

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

function invalid(error: z.ZodError, fallback: string): ActionResult<never> {
  return { ok: false, error: zodFieldErrors(error)[0]?.message ?? fallback };
}

async function runWithData<T>(
  fallback: string,
  resumeId: string | undefined,
  task: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const data = await task();
    revalidateResumeAnalysisPaths(resumeId);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: readError(error, fallback) };
  }
}

export async function requestResumeAnalysisAction(
  resumeId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = analysisRequestSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the analysis details.");

  return runWithData("Unable to request the analysis.", resumeId, async () => {
    const user = await requireUser();
    const id = await requestAnalysis(user.id, resumeId, parsed.data, user.timezone ?? "UTC");
    return { id };
  });
}

export async function setSuggestionStateAction(
  resumeId: string,
  analysisId: string,
  suggestionId: string,
  input: unknown,
): Promise<ActionResult<ResumeAnalysisDetail>> {
  const parsed = suggestionStateUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the suggestion update.");

  return runWithData("Unable to update the suggestion.", resumeId, async () => {
    const user = await requireUser();
    return setSuggestionState(
      user.id,
      resumeId,
      analysisId,
      suggestionId,
      parsed.data,
      user.timezone ?? "UTC",
    );
  });
}

export async function saveSuggestionToResumeAction(
  resumeId: string,
  analysisId: string,
  suggestionId: string,
  input: unknown,
): Promise<ActionResult<ResumeAnalysisDetail>> {
  const parsed = saveSuggestionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the suggestion text.");

  return runWithData("Unable to save the suggestion.", resumeId, async () => {
    const user = await requireUser();
    return saveSuggestionToResume(
      user.id,
      resumeId,
      analysisId,
      suggestionId,
      parsed.data,
      user.timezone ?? "UTC",
    );
  });
}

export async function submitAnalysisFeedbackAction(
  resumeId: string,
  analysisId: string,
  input: unknown,
): Promise<ActionResult<ResumeAnalysisDetail>> {
  const parsed = analysisFeedbackSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the rating.");

  return runWithData("Unable to save your feedback.", resumeId, async () => {
    const user = await requireUser();
    return submitAnalysisFeedback(
      user.id,
      resumeId,
      analysisId,
      parsed.data,
      user.timezone ?? "UTC",
    );
  });
}
