import type { NextRequest } from "next/server";
import type { z } from "zod";
import { uuidSchema } from "@/features/profile/schemas";
import type { ProfileDetail } from "@/features/profile/types";
import { NotFoundError, UnauthorizedError, ValidationError } from "@/lib/errors";
import { created, errorResponse, noContent, ok } from "@/lib/http";
import { createRequestId } from "@/lib/request-id";
import { zodFieldErrors } from "@/lib/validation";
import { getAuthSession } from "@/server/auth/session";
import {
  deleteCertification,
  deleteEducation,
  deleteExperience,
  deleteProfileLink,
  deleteProject,
  getProfileDetail,
  removeProfileSkill,
  saveCertification,
  saveEducation,
  saveExperience,
  saveProfileLink,
  saveProfileSkill,
  saveProject,
  patchProfile,
} from "@/server/profile/profile-service";
import { revalidateProfilePaths } from "@/server/profile/profile-revalidation";
import {
  certificationFormSchema,
  certificationUpdateSchema,
  educationFormSchema,
  educationUpdateSchema,
  experienceFormSchema,
  experienceUpdateSchema,
  profileLinkFormSchema,
  profileLinkUpdateSchema,
  profileSkillFormSchema,
  profileSkillUpdateSchema,
  profileUpdateSchema,
  projectFormSchema,
  projectUpdateSchema,
} from "@/features/profile/schemas";
import type {
  CertificationFormValues,
  CertificationUpdateValues,
  EducationFormValues,
  EducationUpdateValues,
  ExperienceFormValues,
  ExperienceUpdateValues,
  ProfileLinkFormValues,
  ProfileLinkUpdateValues,
  ProfileSkillFormValues,
  ProfileSkillUpdateValues,
  ProfileUpdateValues,
  ProjectFormValues,
  ProjectUpdateValues,
} from "@/features/profile/schemas";

type ArraySectionKey =
  | "education"
  | "experiences"
  | "projects"
  | "skills"
  | "certifications"
  | "links";

type SectionConfig<K extends ArraySectionKey> = {
  section: K;
  label: string;
  createSchema: z.ZodTypeAny;
  updateSchema: z.ZodTypeAny;
  save: (userId: string, id: string | null, input: never) => Promise<string>;
  remove: (userId: string, id: string) => Promise<void>;
};

async function requireApiUser() {
  const session = await getAuthSession();
  if (!session?.user) throw new UnauthorizedError();
  return session.user;
}

function readBody(request: NextRequest): Promise<unknown> {
  return request.json().catch(() => null);
}

function itemId(value: unknown): string | undefined {
  const record = value as { id?: unknown; skillId?: unknown };
  if (typeof record.id === "string") return record.id;
  if (typeof record.skillId === "string") return record.skillId;
  return undefined;
}

function findItem<K extends ArraySectionKey>(
  detail: ProfileDetail,
  section: K,
  id: string,
): ProfileDetail[K][number] | undefined {
  const items = detail[section] as unknown as Array<ProfileDetail[K][number]>;
  return items.find((item) => itemId(item) === id);
}

function validateId(id: string, label: string): void {
  if (!uuidSchema.safeParse(id).success) {
    throw new ValidationError([{ field: "id", message: `${label} ID must be a UUID.` }]);
  }
}

export function createCollectionHandlers<K extends ArraySectionKey>(config: SectionConfig<K>) {
  const GET = async (request: NextRequest) => {
    const requestId = createRequestId();

    try {
      const user = await requireApiUser();
      const detail = await getProfileDetail(user.id, user.timezone ?? "UTC");
      return ok({ items: detail[config.section] }, { requestId });
    } catch (error) {
      return errorResponse(error, { requestId });
    }
  };

  const POST = async (request: NextRequest) => {
    const requestId = createRequestId();

    try {
      const user = await requireApiUser();
      const parsed = config.createSchema.safeParse(await readBody(request));
      if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));

      const id = await config.save(user.id, null, parsed.data as never);
      revalidateProfilePaths();

      const detail = await getProfileDetail(user.id, user.timezone ?? "UTC");
      const item = findItem(detail, config.section, id);
      if (!item) throw new NotFoundError(`${config.label} not found after creation.`);

      return created(item, { requestId });
    } catch (error) {
      return errorResponse(error, { requestId });
    }
  };

  return { GET, POST };
}

export function createItemHandlers<K extends ArraySectionKey>(config: SectionConfig<K>) {
  const GET = async (_request: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const requestId = createRequestId();

    try {
      const user = await requireApiUser();
      const { id } = await context.params;
      validateId(id, config.label);

      const detail = await getProfileDetail(user.id, user.timezone ?? "UTC");
      const item = findItem(detail, config.section, id);
      if (!item) throw new NotFoundError(`${config.label} not found.`);

      return ok(item, { requestId });
    } catch (error) {
      return errorResponse(error, { requestId });
    }
  };

  const PATCH = async (request: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const requestId = createRequestId();

    try {
      const user = await requireApiUser();
      const { id } = await context.params;
      validateId(id, config.label);

      const body = await readBody(request);
      const parsed = config.updateSchema.safeParse(body);
      if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));
      if (
        typeof body !== "object" ||
        body === null ||
        Object.keys(body as Record<string, unknown>).length === 0
      ) {
        throw new ValidationError([{ field: "body", message: "No fields were provided to update." }]);
      }

      await config.save(user.id, id, parsed.data as never);
      revalidateProfilePaths();

      const detail = await getProfileDetail(user.id, user.timezone ?? "UTC");
      const item = findItem(detail, config.section, id);
      if (!item) throw new NotFoundError(`${config.label} not found after update.`);

      return ok(item, { requestId });
    } catch (error) {
      return errorResponse(error, { requestId });
    }
  };

  const DELETE = async (_request: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const requestId = createRequestId();

    try {
      const user = await requireApiUser();
      const { id } = await context.params;
      validateId(id, config.label);

      await config.remove(user.id, id);
      revalidateProfilePaths();
      return noContent();
    } catch (error) {
      return errorResponse(error, { requestId });
    }
  };

  return { GET, PATCH, DELETE };
}

type SaveHandler<TInput> = (userId: string, id: string | null, input: TInput) => Promise<string>;

function sectionConfig<K extends ArraySectionKey, TCreate, TUpdate>(options: {
  section: K;
  label: string;
  createSchema: z.ZodType<TCreate>;
  updateSchema: z.ZodType<TUpdate>;
  save: SaveHandler<TCreate | TUpdate>;
  remove: (userId: string, id: string) => Promise<void>;
}): SectionConfig<K> {
  return {
    section: options.section,
    label: options.label,
    createSchema: options.createSchema,
    updateSchema: options.updateSchema,
    save: (userId, id, input) => options.save(userId, id, input as TCreate | TUpdate),
    remove: options.remove,
  };
}

export const educationSectionConfig = sectionConfig({
  section: "education",
  label: "Education entry",
  createSchema: educationFormSchema,
  updateSchema: educationUpdateSchema,
  save: (userId, id, input) =>
    saveEducation(userId, id, input as EducationFormValues | EducationUpdateValues),
  remove: deleteEducation,
});

export const experienceSectionConfig = sectionConfig({
  section: "experiences",
  label: "Experience entry",
  createSchema: experienceFormSchema,
  updateSchema: experienceUpdateSchema,
  save: (userId, id, input) =>
    saveExperience(userId, id, input as ExperienceFormValues | ExperienceUpdateValues),
  remove: deleteExperience,
});

export const projectSectionConfig = sectionConfig({
  section: "projects",
  label: "Project",
  createSchema: projectFormSchema,
  updateSchema: projectUpdateSchema,
  save: (userId, id, input) =>
    saveProject(userId, id, input as ProjectFormValues | ProjectUpdateValues),
  remove: deleteProject,
});

export const skillSectionConfig = sectionConfig({
  section: "skills",
  label: "Skill",
  createSchema: profileSkillFormSchema,
  updateSchema: profileSkillUpdateSchema,
  save: (userId, id, input) =>
    saveProfileSkill(userId, id, input as ProfileSkillFormValues | ProfileSkillUpdateValues),
  remove: removeProfileSkill,
});

export const certificationSectionConfig = sectionConfig({
  section: "certifications",
  label: "Certification",
  createSchema: certificationFormSchema,
  updateSchema: certificationUpdateSchema,
  save: (userId, id, input) =>
    saveCertification(userId, id, input as CertificationFormValues | CertificationUpdateValues),
  remove: deleteCertification,
});

export const linkSectionConfig = sectionConfig({
  section: "links",
  label: "Profile link",
  createSchema: profileLinkFormSchema,
  updateSchema: profileLinkUpdateSchema,
  save: (userId, id, input) =>
    saveProfileLink(userId, id, input as ProfileLinkFormValues | ProfileLinkUpdateValues),
  remove: deleteProfileLink,
});

export async function handleProfileGet(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const user = await requireApiUser();
    const detail = await getProfileDetail(user.id, user.timezone ?? "UTC");
    return ok(detail, { requestId });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}

export async function handleProfilePatch(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const user = await requireApiUser();
    const body = await readBody(request);
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));
    if (
      typeof body !== "object" ||
      body === null ||
      Object.keys(body as Record<string, unknown>).length === 0
    ) {
      throw new ValidationError([{ field: "body", message: "No fields were provided to update." }]);
    }

    await patchProfile(user.id, parsed.data as ProfileUpdateValues);
    revalidateProfilePaths();

    const detail = await getProfileDetail(user.id, user.timezone ?? "UTC");
    return ok(detail, { requestId });
  } catch (error) {
    return errorResponse(error, { requestId });
  }
}
