"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  applicationFromImportSchema,
  importDraftCreateSchema,
  importDraftStatusUpdateSchema,
} from "@/features/imports/schemas";
import type { ImportDraftView } from "@/features/imports/types";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import {
  createApplicationFromImport,
  createImport,
  setImportStatus,
} from "@/server/imports/import-service";
import { revalidateImportPaths } from "@/server/imports/imports-revalidation";
import type { ActionResult } from "@/types/action";

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

function invalid(error: z.ZodError, fallback: string): ActionResult<never> {
  return { ok: false, error: zodFieldErrors(error)[0]?.message ?? fallback };
}

export async function createImportDraftAction(
  input: unknown,
): Promise<ActionResult<ImportDraftView>> {
  const parsed = importDraftCreateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the pasted job description.");

  try {
    const user = await requireUser();
    const draft = await createImport(user, parsed.data, user.timezone ?? "UTC");
    revalidateImportPaths(draft.id);
    return { ok: true, data: draft };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to save the import draft.") };
  }
}

export async function setImportDraftStatusAction(
  id: string,
  input: unknown,
): Promise<ActionResult<ImportDraftView>> {
  const parsed = importDraftStatusUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Choose a valid review action.");

  try {
    const user = await requireUser();
    const draft = await setImportStatus(user.id, id, parsed.data, user.timezone ?? "UTC");
    revalidateImportPaths(id);
    return { ok: true, data: draft };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to update the import draft.") };
  }
}

export async function createApplicationFromImportAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = applicationFromImportSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the application details.");

  try {
    const user = await requireUser();
    const applicationId = await createApplicationFromImport(user, id, parsed.data);
    revalidateImportPaths(id);
    revalidatePath("/applications");
    revalidatePath(`/applications/${applicationId}`);
    return { ok: true, data: { id: applicationId } };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to create the application.") };
  }
}
