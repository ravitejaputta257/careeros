"use server";

import { z } from "zod";
import {
  interviewAnswerSaveSchema,
  interviewSelfAssessmentSchema,
  interviewSessionCreateSchema,
  interviewSessionStatusSchema,
} from "@/features/interview/schemas";
import type { InterviewSessionDetail } from "@/features/interview/types";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import { revalidateInterviewPaths } from "@/server/interview/interview-revalidation";
import {
  createInterviewSession,
  saveInterviewAnswer,
  saveInterviewSelfAssessment,
  setInterviewSessionStatus,
  startInterviewSession,
} from "@/server/interview/interview-service";
import type { ActionResult } from "@/types/action";

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

function invalid(error: z.ZodError, fallback: string): ActionResult<never> {
  return { ok: false, error: zodFieldErrors(error)[0]?.message ?? fallback };
}

async function runWithData<T>(
  fallback: string,
  sessionId: string | undefined,
  task: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const data = await task();
    revalidateInterviewPaths(sessionId);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: readError(error, fallback) };
  }
}

export async function createInterviewSessionAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = interviewSessionCreateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the practice session details.");

  return runWithData("Unable to create the practice session.", undefined, async () => {
    const user = await requireUser();
    const id = await createInterviewSession(
      { id: user.id, name: user.name ?? null, email: user.email },
      parsed.data,
    );
    return { id };
  });
}

export async function startInterviewSessionAction(
  sessionId: string,
): Promise<ActionResult<InterviewSessionDetail>> {
  return runWithData("Unable to start the session.", sessionId, async () => {
    const user = await requireUser();
    return startInterviewSession(user.id, sessionId, user.timezone ?? "UTC");
  });
}

export async function setInterviewSessionStatusAction(
  sessionId: string,
  input: unknown,
): Promise<ActionResult<InterviewSessionDetail>> {
  const parsed = interviewSessionStatusSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the status update.");

  return runWithData("Unable to update the session.", sessionId, async () => {
    const user = await requireUser();
    return setInterviewSessionStatus(user.id, sessionId, parsed.data, user.timezone ?? "UTC");
  });
}

export async function saveInterviewAnswerAction(
  sessionId: string,
  answerId: string,
  input: unknown,
): Promise<ActionResult<InterviewSessionDetail>> {
  const parsed = interviewAnswerSaveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the STAR answer before saving.");

  return runWithData("Unable to save the answer.", sessionId, async () => {
    const user = await requireUser();
    return saveInterviewAnswer(
      user.id,
      sessionId,
      answerId,
      parsed.data,
      user.timezone ?? "UTC",
    );
  });
}

export async function saveInterviewSelfAssessmentAction(
  sessionId: string,
  answerId: string,
  input: unknown,
): Promise<ActionResult<InterviewSessionDetail>> {
  const parsed = interviewSelfAssessmentSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the self-assessment ratings.");

  return runWithData("Unable to save the self-assessment.", sessionId, async () => {
    const user = await requireUser();
    return saveInterviewSelfAssessment(
      user.id,
      sessionId,
      answerId,
      parsed.data,
      user.timezone ?? "UTC",
    );
  });
}
