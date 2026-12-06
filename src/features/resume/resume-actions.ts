"use server";

import { z } from "zod";
import {
  createResumeSchema,
  resumeSectionCreateSchema,
  resumeSectionUpdateSchema,
  sectionReorderSchema,
  updateResumeSchema,
  versionCreateSchema,
  versionStatusSchema,
  versionUpdateSchema,
} from "@/features/resume/schemas";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import {
  createResume,
  createSection,
  createVersion,
  deleteSection,
  deleteVersion,
  duplicateVersion,
  patchSection,
  reorderSections,
  setVersionStatus,
  softDeleteResume,
  syncVersionFromProfile,
  updateResume,
  updateVersion,
  type ResumeOwner,
} from "@/server/resume/resume-service";
import { revalidateResumePaths } from "@/server/resume/resume-revalidation";
import type { ActionResult } from "@/types/action";

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

async function run(
  fallback: string,
  resumeId: string | undefined,
  task: () => Promise<void>,
): Promise<ActionResult> {
  try {
    await task();
    revalidateResumePaths(resumeId);
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: readError(error, fallback) };
  }
}

async function runWithData<T>(
  fallback: string,
  resumeId: string | undefined,
  task: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const data = await task();
    revalidateResumePaths(resumeId);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: readError(error, fallback) };
  }
}

function invalid(error: z.ZodError, fallback: string): ActionResult<never> {
  return { ok: false, error: zodFieldErrors(error)[0]?.message ?? fallback };
}

async function owner(): Promise<ResumeOwner> {
  const user = await requireUser();
  return { id: user.id, name: user.name ?? null, email: user.email };
}

export async function createResumeAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = createResumeSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the resume details.");

  return runWithData("Unable to create the resume.", undefined, async () => {
    const id = await createResume(await owner(), parsed.data);
    return { id };
  });
}

export async function updateResumeAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = updateResumeSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the resume details.");

  return runWithData("Unable to update the resume.", id, async () => {
    const user = await requireUser();
    await updateResume(user.id, id, parsed.data);
    return { id };
  });
}

export async function deleteResumeAction(id: string): Promise<ActionResult> {
  return run("Unable to delete the resume.", id, async () => {
    const user = await requireUser();
    await softDeleteResume(user.id, id);
  });
}

export async function createVersionAction(
  resumeId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = versionCreateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the version details.");

  return runWithData("Unable to create the version.", resumeId, async () => {
    const user = await requireUser();
    const id = await createVersion(user.id, resumeId, parsed.data);
    return { id };
  });
}

export async function duplicateVersionAction(
  resumeId: string,
  versionId: string,
): Promise<ActionResult<{ id: string }>> {
  return runWithData("Unable to duplicate the version.", resumeId, async () => {
    const user = await requireUser();
    const id = await duplicateVersion(user.id, resumeId, versionId);
    return { id };
  });
}

export async function renameVersionAction(
  resumeId: string,
  versionId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = versionUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the version label.");

  return run("Unable to rename the version.", resumeId, async () => {
    const user = await requireUser();
    await updateVersion(user.id, resumeId, versionId, parsed.data);
  });
}

export async function setVersionStatusAction(
  resumeId: string,
  versionId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = versionStatusSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Choose a valid version status.");

  return run("Unable to update the version status.", resumeId, async () => {
    const user = await requireUser();
    await setVersionStatus(user.id, resumeId, versionId, parsed.data);
  });
}

export async function deleteVersionAction(
  resumeId: string,
  versionId: string,
): Promise<ActionResult> {
  return run("Unable to delete the version.", resumeId, async () => {
    const user = await requireUser();
    await deleteVersion(user.id, resumeId, versionId);
  });
}

export async function syncVersionAction(
  resumeId: string,
  versionId: string,
): Promise<ActionResult> {
  return run("Unable to sync the version from your profile.", resumeId, async () => {
    const user = await requireUser();
    await syncVersionFromProfile(user.id, resumeId, versionId, user.timezone ?? "UTC");
  });
}

export async function saveResumeSectionAction(
  resumeId: string,
  versionId: string,
  sectionId: string | null,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const schema = sectionId ? resumeSectionUpdateSchema : resumeSectionCreateSchema;
  const parsed = schema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the section details.");

  return runWithData("Unable to save the section.", resumeId, async () => {
    const user = await requireUser();
    if (sectionId) {
      await patchSection(user.id, resumeId, versionId, sectionId, parsed.data as never);
      return { id: sectionId };
    }

    const data = parsed.data as z.infer<typeof resumeSectionCreateSchema>;
    const id = await createSection(
      user.id,
      resumeId,
      versionId,
      data.type,
      data.title,
      data.content,
      data.visible,
      data.sortOrder,
    );
    return { id };
  });
}

export async function deleteResumeSectionAction(
  resumeId: string,
  versionId: string,
  sectionId: string,
): Promise<ActionResult> {
  return run("Unable to delete the section.", resumeId, async () => {
    const user = await requireUser();
    await deleteSection(user.id, resumeId, versionId, sectionId);
  });
}

export async function reorderResumeSectionsAction(
  resumeId: string,
  versionId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = sectionReorderSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the section order.");

  return run("Unable to reorder sections.", resumeId, async () => {
    const user = await requireUser();
    await reorderSections(user.id, resumeId, versionId, parsed.data);
  });
}
