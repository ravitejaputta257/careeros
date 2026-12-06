"use server";

import { revalidatePath } from "next/cache";
import {
  addApplicationNote,
  changeApplicationStage,
  createApplication,
  softDeleteApplication,
  updateApplication,
  type ApplicationOwner,
} from "@/server/applications/application-service";
import { requireUser, type AuthUser } from "@/server/auth/session";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import {
  applicationFormSchema,
  applicationNoteSchema,
  applicationStageSchema,
  applicationUpdateSchema,
} from "@/features/applications/schemas";
import type { ActionResult } from "@/features/applications/types";

function ownerFromUser(user: AuthUser): ApplicationOwner {
  return { id: user.id, name: user.name ?? null, email: user.email };
}

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

function revalidateApplicationPaths(id?: string): void {
  revalidatePath("/applications", "layout");
  revalidatePath("/dashboard", "layout");
  if (id) revalidatePath(`/applications/${id}`);
}

export async function createApplicationAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = applicationFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: zodFieldErrors(parsed.error)[0]?.message ?? "Check the form." };
  }

  try {
    const id = await createApplication(ownerFromUser(await requireUser()), parsed.data);
    revalidateApplicationPaths(id);
    return { ok: true, data: { id } };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to create the application.") };
  }
}

export async function updateApplicationAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = applicationUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: zodFieldErrors(parsed.error)[0]?.message ?? "Check the form." };
  }

  try {
    const updatedId = await updateApplication(ownerFromUser(await requireUser()), id, parsed.data);
    revalidateApplicationPaths(updatedId);
    return { ok: true, data: { id: updatedId } };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to update the application.") };
  }
}

export async function changeStageAction(
  id: string,
  stage: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = applicationStageSchema.safeParse({ stage });
  if (!parsed.success) {
    return { ok: false, error: "Choose a valid stage." };
  }

  try {
    const updatedId = await changeApplicationStage(
      ownerFromUser(await requireUser()),
      id,
      parsed.data.stage,
    );
    revalidateApplicationPaths(updatedId);
    return { ok: true, data: { id: updatedId } };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to change the stage.") };
  }
}

export async function addNoteAction(id: string, note: unknown): Promise<ActionResult> {
  const parsed = applicationNoteSchema.safeParse({ note });
  if (!parsed.success) {
    return { ok: false, error: zodFieldErrors(parsed.error)[0]?.message ?? "Note is invalid." };
  }

  try {
    await addApplicationNote(ownerFromUser(await requireUser()), id, parsed.data.note);
    revalidateApplicationPaths(id);
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to add the note.") };
  }
}

export async function deleteApplicationAction(id: string): Promise<ActionResult> {
  try {
    await softDeleteApplication(ownerFromUser(await requireUser()), id);
    revalidateApplicationPaths(id);
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to delete the application.") };
  }
}
