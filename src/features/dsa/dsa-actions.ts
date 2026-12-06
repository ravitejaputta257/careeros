"use server";

import { z } from "zod";
import {
  dsaProblemCreateSchema,
  dsaRevisionUpdateSchema,
  dsaStatusUpdateSchema,
} from "@/features/dsa/schemas";
import type { DsaProblemDetail, DsaRevisionView } from "@/features/dsa/types";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import {
  createDsaProblem,
  deleteDsaProblem,
  setDsaProblemStatus,
  setDsaRevisionStatus,
  updateDsaProblem,
} from "@/server/dsa/dsa-service";
import { revalidateDsaPaths } from "@/server/dsa/dsa-revalidation";
import type { ActionResult } from "@/types/action";

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

function invalid(error: z.ZodError, fallback: string): ActionResult<never> {
  return { ok: false, error: zodFieldErrors(error)[0]?.message ?? fallback };
}

async function runWithData<T>(
  fallback: string,
  problemId: string | undefined,
  task: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const data = await task();
    revalidateDsaPaths(problemId);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: readError(error, fallback) };
  }
}

export async function createDsaProblemAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = dsaProblemCreateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the problem details.");

  return runWithData("Unable to create the DSA problem.", undefined, async () => {
    const user = await requireUser();
    const id = await createDsaProblem(
      { id: user.id, name: user.name ?? null, email: user.email },
      parsed.data,
    );
    return { id };
  });
}

export async function updateDsaProblemAction(
  id: string,
  input: unknown,
): Promise<ActionResult<DsaProblemDetail>> {
  const parsed = dsaProblemCreateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the problem details.");

  return runWithData("Unable to save the DSA problem.", id, async () => {
    const user = await requireUser();
    return updateDsaProblem(user.id, id, parsed.data, user.timezone ?? "UTC");
  });
}

export async function deleteDsaProblemAction(id: string): Promise<ActionResult> {
  return runWithData("Unable to delete the DSA problem.", id, async () => {
    const user = await requireUser();
    await deleteDsaProblem(user.id, id);
    return undefined;
  });
}

export async function setDsaProblemStatusAction(
  id: string,
  input: unknown,
): Promise<ActionResult<DsaProblemDetail>> {
  const parsed = dsaStatusUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the solve state before saving.");

  return runWithData("Unable to update the solve state.", id, async () => {
    const user = await requireUser();
    return setDsaProblemStatus(user.id, id, parsed.data, user.timezone ?? "UTC");
  });
}

export async function setDsaRevisionStatusAction(
  id: string,
  input: unknown,
): Promise<ActionResult<DsaRevisionView>> {
  const parsed = dsaRevisionUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the revision update.");

  return runWithData("Unable to update the revision.", undefined, async () => {
    const user = await requireUser();
    return setDsaRevisionStatus(user.id, id, parsed.data, user.timezone ?? "UTC");
  });
}
