"use server";

import { z } from "zod";
import {
  coverLetterFeedbackSchema,
  coverLetterGenerationSchema,
  coverLetterStatusUpdateSchema,
  coverLetterTitleUpdateSchema,
  coverLetterVersionSaveSchema,
} from "@/features/cover-letter/schemas";
import type { CoverLetterDetail } from "@/features/cover-letter/types";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import { revalidateCoverLetterPaths } from "@/server/cover-letter/cover-letter-revalidation";
import {
  generateCoverLetterForUser,
  saveCoverLetterVersion,
  setCoverLetterStatus,
  submitCoverLetterFeedback,
  updateCoverLetterTitle,
} from "@/server/cover-letter/cover-letter-service";
import type { ActionResult } from "@/types/action";

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

function invalid(error: z.ZodError, fallback: string): ActionResult<never> {
  return { ok: false, error: zodFieldErrors(error)[0]?.message ?? fallback };
}

async function runWithData<T>(
  fallback: string,
  coverLetterId: string | undefined,
  task: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const data = await task();
    revalidateCoverLetterPaths(coverLetterId);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: readError(error, fallback) };
  }
}

export async function generateCoverLetterAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = coverLetterGenerationSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the cover letter details.");

  return runWithData("Unable to generate the cover letter.", undefined, async () => {
    const user = await requireUser();
    const id = await generateCoverLetterForUser(
      user.id,
      parsed.data,
      user.timezone ?? "UTC",
    );
    return { id };
  });
}

export async function saveCoverLetterVersionAction(
  coverLetterId: string,
  input: unknown,
): Promise<ActionResult<CoverLetterDetail>> {
  const parsed = coverLetterVersionSaveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the draft before saving.");

  return runWithData("Unable to save this version.", coverLetterId, async () => {
    const user = await requireUser();
    return saveCoverLetterVersion(
      user.id,
      coverLetterId,
      parsed.data,
      user.timezone ?? "UTC",
    );
  });
}

export async function setCoverLetterStatusAction(
  coverLetterId: string,
  input: unknown,
): Promise<ActionResult<CoverLetterDetail>> {
  const parsed = coverLetterStatusUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the status update.");

  return runWithData("Unable to update the status.", coverLetterId, async () => {
    const user = await requireUser();
    return setCoverLetterStatus(user.id, coverLetterId, parsed.data, user.timezone ?? "UTC");
  });
}

export async function updateCoverLetterTitleAction(
  coverLetterId: string,
  input: unknown,
): Promise<ActionResult<CoverLetterDetail>> {
  const parsed = coverLetterTitleUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the title.");

  return runWithData("Unable to update the title.", coverLetterId, async () => {
    const user = await requireUser();
    return updateCoverLetterTitle(user.id, coverLetterId, parsed.data, user.timezone ?? "UTC");
  });
}

export async function submitCoverLetterFeedbackAction(
  coverLetterId: string,
  input: unknown,
): Promise<ActionResult<CoverLetterDetail>> {
  const parsed = coverLetterFeedbackSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the rating.");

  return runWithData("Unable to save your feedback.", coverLetterId, async () => {
    const user = await requireUser();
    return submitCoverLetterFeedback(user.id, coverLetterId, parsed.data, user.timezone ?? "UTC");
  });
}
