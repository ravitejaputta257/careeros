"use server";

import { z } from "zod";
import {
  certificationFormSchema,
  educationFormSchema,
  experienceFormSchema,
  profileFormSchema,
  profileLinkFormSchema,
  profileSkillFormSchema,
  projectFormSchema,
  targetRoleFormSchema,
} from "@/features/profile/schemas";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import { revalidateProfilePaths } from "@/server/profile/profile-revalidation";
import {
  deleteCertification,
  deleteEducation,
  deleteExperience,
  deleteProfileLink,
  deleteProject,
  removeProfileSkill,
  saveCertification,
  saveEducation,
  saveExperience,
  saveProfile,
  saveProfileLink,
  saveProfileSkill,
  saveProject,
} from "@/server/profile/profile-service";
import {
  createTargetRole,
  deleteTargetRole,
  setTargetRoleActive,
  updateTargetRole,
} from "@/server/profile/target-role-service";
import type { ActionResult } from "@/types/action";

const activeSchema = z.boolean();

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

async function run(fallback: string, task: () => Promise<void>): Promise<ActionResult> {
  try {
    await task();
    revalidateProfilePaths();
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: readError(error, fallback) };
  }
}

async function runWithData<T>(
  fallback: string,
  task: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const data = await task();
    revalidateProfilePaths();
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: readError(error, fallback) };
  }
}

function invalid(error: z.ZodError, fallback: string): ActionResult<never> {
  return { ok: false, error: zodFieldErrors(error)[0]?.message ?? fallback };
}

export async function saveProfileAction(input: unknown): Promise<ActionResult> {
  const parsed = profileFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the profile details.");

  return run("Unable to save the profile.", async () => {
    const user = await requireUser();
    await saveProfile(user.id, parsed.data);
  });
}

export async function saveEducationAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  const parsed = educationFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the education details.");

  return run("Unable to save the education entry.", async () => {
    const user = await requireUser();
    await saveEducation(user.id, id, parsed.data);
  });
}

export async function deleteEducationAction(id: string): Promise<ActionResult> {
  return run("Unable to delete the education entry.", async () => {
    const user = await requireUser();
    await deleteEducation(user.id, id);
  });
}

export async function saveExperienceAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  const parsed = experienceFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the experience details.");

  return run("Unable to save the experience entry.", async () => {
    const user = await requireUser();
    await saveExperience(user.id, id, parsed.data);
  });
}

export async function deleteExperienceAction(id: string): Promise<ActionResult> {
  return run("Unable to delete the experience entry.", async () => {
    const user = await requireUser();
    await deleteExperience(user.id, id);
  });
}

export async function saveProjectAction(id: string | null, input: unknown): Promise<ActionResult> {
  const parsed = projectFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the project details.");

  return run("Unable to save the project.", async () => {
    const user = await requireUser();
    await saveProject(user.id, id, parsed.data);
  });
}

export async function deleteProjectAction(id: string): Promise<ActionResult> {
  return run("Unable to delete the project.", async () => {
    const user = await requireUser();
    await deleteProject(user.id, id);
  });
}

export async function saveProfileSkillAction(
  skillId: string | null,
  input: unknown,
): Promise<ActionResult> {
  const parsed = profileSkillFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the skill details.");

  return run("Unable to save the skill.", async () => {
    const user = await requireUser();
    await saveProfileSkill(user.id, skillId, parsed.data);
  });
}

export async function removeProfileSkillAction(skillId: string): Promise<ActionResult> {
  return run("Unable to remove the skill.", async () => {
    const user = await requireUser();
    await removeProfileSkill(user.id, skillId);
  });
}

export async function saveCertificationAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  const parsed = certificationFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the certification details.");

  return run("Unable to save the certification.", async () => {
    const user = await requireUser();
    await saveCertification(user.id, id, parsed.data);
  });
}

export async function deleteCertificationAction(id: string): Promise<ActionResult> {
  return run("Unable to delete the certification.", async () => {
    const user = await requireUser();
    await deleteCertification(user.id, id);
  });
}

export async function saveProfileLinkAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  const parsed = profileLinkFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the link details.");

  return run("Unable to save the link.", async () => {
    const user = await requireUser();
    await saveProfileLink(user.id, id, parsed.data);
  });
}

export async function deleteProfileLinkAction(id: string): Promise<ActionResult> {
  return run("Unable to delete the link.", async () => {
    const user = await requireUser();
    await deleteProfileLink(user.id, id);
  });
}

export async function createTargetRoleAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = targetRoleFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the target role details.");

  return runWithData("Unable to create the target role.", async () => {
    const user = await requireUser();
    const id = await createTargetRole(user.id, parsed.data);
    return { id };
  });
}

export async function updateTargetRoleAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = targetRoleFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the target role details.");

  return runWithData("Unable to update the target role.", async () => {
    const user = await requireUser();
    await updateTargetRole(user.id, id, parsed.data);
    return { id };
  });
}

export async function deleteTargetRoleAction(id: string): Promise<ActionResult> {
  return run("Unable to delete the target role.", async () => {
    const user = await requireUser();
    await deleteTargetRole(user.id, id);
  });
}

export async function setTargetRoleActiveAction(
  id: string,
  isActive: unknown,
): Promise<ActionResult> {
  const parsed = activeSchema.safeParse(isActive);
  if (!parsed.success) return { ok: false, error: "Choose a valid active state." };

  return run("Unable to update the target role.", async () => {
    const user = await requireUser();
    await setTargetRoleActive(user.id, id, parsed.data);
  });
}
