import {
  EmploymentType,
  Prisma,
  ProfilePrivacy,
  type EmploymentType as EmploymentTypeValue,
  type ProfilePrivacy as ProfilePrivacyValue,
} from "@prisma/client";
import {
  COMPLETION_ITEMS,
  type CompletionItemId,
} from "@/features/profile/constants";
import {
  completionHint,
  dateInput,
  employmentTypeLabel,
  joinList,
  optionalDateLabel,
  parseList,
  privacyLabel,
} from "@/features/profile/format";
import type {
  EducationFormValues,
  EducationUpdateValues,
  ExperienceFormValues,
  ExperienceUpdateValues,
  ProfileFormValues,
  ProfileLinkFormValues,
  ProfileLinkUpdateValues,
  ProfileSkillFormValues,
  ProfileSkillUpdateValues,
  ProfileUpdateValues,
  ProjectFormValues,
  ProjectUpdateValues,
  CertificationFormValues,
  CertificationUpdateValues,
} from "@/features/profile/schemas";
import type {
  CompletenessItem,
  ProfileDetail,
} from "@/features/profile/types";
import { formatDateTime } from "@/lib/date";
import { NotFoundError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";

function nullableText(value: string | undefined | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function decimalOrNull(value: string | undefined | null): Prisma.Decimal | null {
  const trimmed = value?.trim();
  return trimmed ? new Prisma.Decimal(trimmed) : null;
}

function dateOrNull(value: string | undefined | null): Date | null {
  const trimmed = value?.trim();
  return trimmed ? new Date(`${trimmed}T00:00:00.000Z`) : null;
}

function requiredDate(value: string): Date {
  return new Date(`${value.trim()}T00:00:00.000Z`);
}

function integer(value: string | undefined | null, fallback = 0): number {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

const profileInclude = {
  education: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
  experiences: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
  projects: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
  profileSkills: {
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { skill: true },
  },
  certifications: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
  links: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
  _count: {
    select: {
      education: true,
      experiences: true,
      projects: true,
      profileSkills: true,
      links: true,
    },
  },
} satisfies Prisma.ProfileInclude;

async function loadProfile(userId: string) {
  const [profile, targetRoleCount] = await Promise.all([
    prisma.profile.findUnique({ where: { userId }, include: profileInclude }),
    prisma.targetRole.count({ where: { userId } }),
  ]);

  return { profile, targetRoleCount };
}

function completionItems(
  profile: { headline: string | null; summary: string | null; location: string | null } | null,
  counts: {
    education: number;
    experiences: number;
    projects: number;
    profileSkills: number;
    links: number;
  },
  targetRoleCount: number,
): CompletenessItem[] {
  const complete: Record<CompletionItemId, boolean> = {
    basics: Boolean(profile?.headline && profile.summary && profile.location),
    education: counts.education > 0,
    experience: counts.experiences > 0,
    projects: counts.projects > 0,
    skills: counts.profileSkills >= 3,
    links: counts.links > 0,
    targetRoles: targetRoleCount > 0,
  };

  return COMPLETION_ITEMS.map((item) => ({
    id: item.id,
    label: item.label,
    weight: item.weight,
    complete: complete[item.id],
    hint: completionHint(item.id),
  }));
}

function completenessPercent(items: CompletenessItem[]): number {
  return items.reduce((total, item) => total + (item.complete ? item.weight : 0), 0);
}

async function refreshCompleteness(userId: string): Promise<void> {
  const { profile, targetRoleCount } = await loadProfile(userId);
  if (!profile) return;

  const percent = completenessPercent(
    completionItems(profile, profile._count, targetRoleCount),
  );
  await prisma.profile.update({ where: { userId }, data: { completeness: percent } });
}

async function ensureProfile(userId: string): Promise<string> {
  const profile = await prisma.profile.upsert({
    where: { userId },
    create: { userId },
    update: {},
    select: { id: true },
  });
  return profile.id;
}

async function requireOwnedProfileId(userId: string): Promise<string> {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!profile) throw new NotFoundError("Profile not found. Save your profile basics first.");
  return profile.id;
}

async function requireOwnedItem(
  userId: string,
  model: "education" | "experience" | "project" | "certification" | "profileLink",
  id: string,
): Promise<void> {
  if (!isUuid(id)) throw new NotFoundError("Record not found.");

  const where = { id, profile: { userId } };
  const found =
    model === "education"
      ? await prisma.education.findFirst({ where, select: { id: true } })
      : model === "experience"
        ? await prisma.experience.findFirst({ where, select: { id: true } })
        : model === "project"
          ? await prisma.project.findFirst({ where, select: { id: true } })
          : model === "certification"
            ? await prisma.certification.findFirst({ where, select: { id: true } })
            : await prisma.profileLink.findFirst({ where, select: { id: true } });

  if (!found) throw new NotFoundError("Record not found.");
}

export async function getProfileDetail(
  userId: string,
  timeZone = "UTC",
): Promise<ProfileDetail> {
  const { profile, targetRoleCount } = await loadProfile(userId);
  const items = completionItems(profile, profile?._count ?? {
    education: 0,
    experiences: 0,
    projects: 0,
    profileSkills: 0,
    links: 0,
  }, targetRoleCount);

  if (!profile) {
    return {
      id: null,
      headline: "",
      summary: "",
      location: "",
      website: "",
      linkedinUrl: "",
      githubUrl: "",
      privacy: "PRIVATE",
      privacyLabel: privacyLabel("PRIVATE"),
      completeness: 0,
      completion: items,
      createdLabel: "Not started",
      updatedLabel: "Not started",
      education: [],
      experiences: [],
      projects: [],
      skills: [],
      certifications: [],
      links: [],
    };
  }

  return {
    id: profile.id,
    headline: profile.headline ?? "",
    summary: profile.summary ?? "",
    location: profile.location ?? "",
    website: profile.website ?? "",
    linkedinUrl: profile.linkedinUrl ?? "",
    githubUrl: profile.githubUrl ?? "",
    privacy: profile.privacy as ProfilePrivacyValue,
    privacyLabel: privacyLabel(profile.privacy),
    completeness: completenessPercent(items),
    completion: items,
    createdLabel: formatDateTime(profile.createdAt, timeZone),
    updatedLabel: formatDateTime(profile.updatedAt, timeZone),
    education: profile.education.map((item) => ({
      id: item.id,
      institution: item.institution,
      degree: item.degree,
      fieldOfStudy: item.fieldOfStudy,
      startDate: dateInput(item.startDate),
      endDate: dateInput(item.endDate),
      startDateLabel: optionalDateLabel(item.startDate),
      endDateLabel: item.current ? "Current" : optionalDateLabel(item.endDate),
      current: item.current,
      grade: item.grade,
      description: item.description,
      sortOrder: item.sortOrder,
    })),
    experiences: profile.experiences.map((item) => ({
      id: item.id,
      company: item.company,
      title: item.title,
      employmentType: item.employmentType as EmploymentTypeValue,
      employmentTypeLabel: employmentTypeLabel(item.employmentType),
      location: item.location,
      startDate: dateInput(item.startDate),
      endDate: dateInput(item.endDate),
      startDateLabel: optionalDateLabel(item.startDate),
      endDateLabel: item.current ? "Current" : optionalDateLabel(item.endDate),
      current: item.current,
      description: item.description,
      sortOrder: item.sortOrder,
    })),
    projects: profile.projects.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      role: item.role,
      techStack: stringArray(item.techStack),
      url: item.url,
      repoUrl: item.repoUrl,
      startDate: dateInput(item.startDate),
      endDate: dateInput(item.endDate),
      startDateLabel: optionalDateLabel(item.startDate),
      endDateLabel: optionalDateLabel(item.endDate),
      sortOrder: item.sortOrder,
    })),
    skills: profile.profileSkills.map((item) => ({
      skillId: item.skillId,
      name: item.skill.name,
      category: item.skill.category,
      proficiencyLevel: item.proficiencyLevel,
      yearsOfExperience: item.yearsOfExperience?.toString() ?? null,
      sortOrder: item.sortOrder,
    })),
    certifications: profile.certifications.map((item) => ({
      id: item.id,
      name: item.name,
      issuer: item.issuer,
      issuedAt: dateInput(item.issuedAt),
      expiresAt: dateInput(item.expiresAt),
      issuedLabel: optionalDateLabel(item.issuedAt),
      expiresLabel: optionalDateLabel(item.expiresAt),
      credentialId: item.credentialId,
      credentialUrl: item.credentialUrl,
      sortOrder: item.sortOrder,
    })),
    links: profile.links.map((item) => ({
      id: item.id,
      label: item.label,
      url: item.url,
      type: item.type,
      isPublic: item.isPublic,
      sortOrder: item.sortOrder,
    })),
  };
}

type ExistingProfile = {
  headline: string | null;
  summary: string | null;
  location: string | null;
  website: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  privacy: string;
} | null;

function profileWriteData(existing: ExistingProfile, input: ProfileUpdateValues) {
  return {
    headline:
      input.headline !== undefined ? nullableText(input.headline) : (existing?.headline ?? null),
    summary:
      input.summary !== undefined ? nullableText(input.summary) : (existing?.summary ?? null),
    location:
      input.location !== undefined ? nullableText(input.location) : (existing?.location ?? null),
    website:
      input.website !== undefined ? nullableText(input.website) : (existing?.website ?? null),
    linkedinUrl:
      input.linkedinUrl !== undefined
        ? nullableText(input.linkedinUrl)
        : (existing?.linkedinUrl ?? null),
    githubUrl:
      input.githubUrl !== undefined ? nullableText(input.githubUrl) : (existing?.githubUrl ?? null),
    privacy:
      input.privacy !== undefined
        ? (input.privacy as ProfilePrivacy)
        : ((existing?.privacy as ProfilePrivacy | undefined) ?? ProfilePrivacy.PRIVATE),
  };
}

export async function patchProfile(userId: string, input: ProfileUpdateValues): Promise<void> {
  const existing = await prisma.profile.findUnique({ where: { userId } });
  const data = profileWriteData(existing, input);

  await prisma.profile.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
  await refreshCompleteness(userId);
}

export async function saveProfile(userId: string, input: ProfileFormValues): Promise<void> {
  await patchProfile(userId, input);
}

function educationData(input: Partial<EducationFormValues>): Prisma.EducationUncheckedUpdateInput {
  const data: Prisma.EducationUncheckedUpdateInput = {};
  if (input.institution !== undefined) data.institution = input.institution.trim();
  if (input.degree !== undefined) data.degree = nullableText(input.degree);
  if (input.fieldOfStudy !== undefined) data.fieldOfStudy = nullableText(input.fieldOfStudy);
  if (input.startDate !== undefined) data.startDate = dateOrNull(input.startDate);
  if (input.endDate !== undefined) data.endDate = dateOrNull(input.endDate);
  if (input.current !== undefined) data.current = input.current;
  if (input.grade !== undefined) data.grade = nullableText(input.grade);
  if (input.description !== undefined) data.description = nullableText(input.description);
  if (input.sortOrder !== undefined) data.sortOrder = integer(input.sortOrder);
  return data;
}

export async function saveEducation(
  userId: string,
  id: string | null,
  input: Partial<EducationFormValues>,
): Promise<string> {
  let itemId: string;

  if (id) {
    await requireOwnedItem(userId, "education", id);
    await prisma.education.update({ where: { id }, data: educationData(input) });
    itemId = id;
  } else {
    const profileId = await ensureProfile(userId);
    const created = await prisma.education.create({
      data: {
        ...(educationData(input) as Prisma.EducationUncheckedCreateInput),
        profileId,
      },
      select: { id: true },
    });
    itemId = created.id;
  }

  await refreshCompleteness(userId);
  return itemId;
}

export async function deleteEducation(userId: string, id: string): Promise<void> {
  await requireOwnedItem(userId, "education", id);
  await prisma.education.delete({ where: { id } });
  await refreshCompleteness(userId);
}

function experienceData(input: Partial<ExperienceFormValues>): Prisma.ExperienceUncheckedUpdateInput {
  const data: Prisma.ExperienceUncheckedUpdateInput = {};
  if (input.company !== undefined) data.company = input.company.trim();
  if (input.title !== undefined) data.title = input.title.trim();
  if (input.employmentType !== undefined) {
    data.employmentType = input.employmentType as EmploymentType;
  }
  if (input.location !== undefined) data.location = nullableText(input.location);
  if (input.startDate) data.startDate = requiredDate(input.startDate);
  if (input.endDate !== undefined) data.endDate = dateOrNull(input.endDate);
  if (input.current !== undefined) data.current = input.current;
  if (input.description !== undefined) data.description = nullableText(input.description);
  if (input.sortOrder !== undefined) data.sortOrder = integer(input.sortOrder);
  return data;
}

export async function saveExperience(
  userId: string,
  id: string | null,
  input: Partial<ExperienceFormValues>,
): Promise<string> {
  let itemId: string;

  if (id) {
    await requireOwnedItem(userId, "experience", id);
    await prisma.experience.update({ where: { id }, data: experienceData(input) });
    itemId = id;
  } else {
    const profileId = await ensureProfile(userId);
    const created = await prisma.experience.create({
      data: {
        ...(experienceData(input) as Prisma.ExperienceUncheckedCreateInput),
        profileId,
      },
      select: { id: true },
    });
    itemId = created.id;
  }

  await refreshCompleteness(userId);
  return itemId;
}

export async function deleteExperience(userId: string, id: string): Promise<void> {
  await requireOwnedItem(userId, "experience", id);
  await prisma.experience.delete({ where: { id } });
  await refreshCompleteness(userId);
}

function projectData(input: Partial<ProjectFormValues>): Prisma.ProjectUncheckedUpdateInput {
  const data: Prisma.ProjectUncheckedUpdateInput = {};
  if (input.name !== undefined) data.name = input.name.trim();
  if (input.description !== undefined) data.description = nullableText(input.description);
  if (input.role !== undefined) data.role = nullableText(input.role);
  if (input.techStack !== undefined) data.techStack = parseList(input.techStack);
  if (input.url !== undefined) data.url = nullableText(input.url);
  if (input.repoUrl !== undefined) data.repoUrl = nullableText(input.repoUrl);
  if (input.startDate !== undefined) data.startDate = dateOrNull(input.startDate);
  if (input.endDate !== undefined) data.endDate = dateOrNull(input.endDate);
  if (input.sortOrder !== undefined) data.sortOrder = integer(input.sortOrder);
  return data;
}

export async function saveProject(
  userId: string,
  id: string | null,
  input: Partial<ProjectFormValues>,
): Promise<string> {
  let itemId: string;

  if (id) {
    await requireOwnedItem(userId, "project", id);
    await prisma.project.update({ where: { id }, data: projectData(input) });
    itemId = id;
  } else {
    const profileId = await ensureProfile(userId);
    const created = await prisma.project.create({
      data: {
        ...(projectData(input) as Prisma.ProjectUncheckedCreateInput),
        profileId,
      },
      select: { id: true },
    });
    itemId = created.id;
  }

  await refreshCompleteness(userId);
  return itemId;
}

export async function deleteProject(userId: string, id: string): Promise<void> {
  await requireOwnedItem(userId, "project", id);
  await prisma.project.delete({ where: { id } });
  await refreshCompleteness(userId);
}

export async function saveProfileSkill(
  userId: string,
  skillId: string | null,
  input: Partial<ProfileSkillFormValues>,
): Promise<string> {
  const profileId = await ensureProfile(userId);
  let itemId: string;

  if (skillId) {
    const existing = await prisma.profileSkill.findFirst({
      where: { profileId, skillId },
      select: { skillId: true },
    });
    if (!existing) throw new NotFoundError("Skill not found.");

    const data: Prisma.ProfileSkillUncheckedUpdateInput = {};
    if (input.proficiencyLevel !== undefined) {
      data.proficiencyLevel = input.proficiencyLevel === "" ? null : integer(input.proficiencyLevel);
    }
    if (input.yearsOfExperience !== undefined) {
      data.yearsOfExperience = decimalOrNull(input.yearsOfExperience);
    }
    if (input.sortOrder !== undefined) data.sortOrder = integer(input.sortOrder);

    await prisma.profileSkill.update({
      where: { profileId_skillId: { profileId, skillId } },
      data,
    });
    itemId = skillId;
  } else {
    if (!input.name) throw new NotFoundError("Skill name is required.");
    const name = input.name.trim();
    const skill = await prisma.skill.upsert({
      where: { name },
      create: { name, category: nullableText(input.category) },
      update: input.category === undefined ? {} : { category: nullableText(input.category) },
      select: { id: true },
    });

    await prisma.profileSkill.upsert({
      where: { profileId_skillId: { profileId, skillId: skill.id } },
      create: {
        profileId,
        skillId: skill.id,
        proficiencyLevel:
          input.proficiencyLevel === undefined || input.proficiencyLevel === ""
            ? null
            : integer(input.proficiencyLevel),
        yearsOfExperience: decimalOrNull(input.yearsOfExperience),
        sortOrder: integer(input.sortOrder),
      },
      update: {
        proficiencyLevel:
          input.proficiencyLevel === undefined || input.proficiencyLevel === ""
            ? null
            : integer(input.proficiencyLevel),
        yearsOfExperience: decimalOrNull(input.yearsOfExperience),
        sortOrder: integer(input.sortOrder),
      },
    });
    itemId = skill.id;
  }

  await refreshCompleteness(userId);
  return itemId;
}

export async function removeProfileSkill(userId: string, skillId: string): Promise<void> {
  const profileId = await requireOwnedProfileId(userId);
  const result = await prisma.profileSkill.deleteMany({ where: { profileId, skillId } });
  if (result.count === 0) throw new NotFoundError("Skill not found.");
  await refreshCompleteness(userId);
}

function certificationData(
  input: Partial<CertificationFormValues>,
): Prisma.CertificationUncheckedUpdateInput {
  const data: Prisma.CertificationUncheckedUpdateInput = {};
  if (input.name !== undefined) data.name = input.name.trim();
  if (input.issuer !== undefined) data.issuer = nullableText(input.issuer);
  if (input.issuedAt !== undefined) data.issuedAt = dateOrNull(input.issuedAt);
  if (input.expiresAt !== undefined) data.expiresAt = dateOrNull(input.expiresAt);
  if (input.credentialId !== undefined) data.credentialId = nullableText(input.credentialId);
  if (input.credentialUrl !== undefined) data.credentialUrl = nullableText(input.credentialUrl);
  if (input.sortOrder !== undefined) data.sortOrder = integer(input.sortOrder);
  return data;
}

export async function saveCertification(
  userId: string,
  id: string | null,
  input: Partial<CertificationFormValues>,
): Promise<string> {
  let itemId: string;

  if (id) {
    await requireOwnedItem(userId, "certification", id);
    await prisma.certification.update({ where: { id }, data: certificationData(input) });
    itemId = id;
  } else {
    const profileId = await ensureProfile(userId);
    const created = await prisma.certification.create({
      data: {
        ...(certificationData(input) as Prisma.CertificationUncheckedCreateInput),
        profileId,
      },
      select: { id: true },
    });
    itemId = created.id;
  }

  await refreshCompleteness(userId);
  return itemId;
}

export async function deleteCertification(userId: string, id: string): Promise<void> {
  await requireOwnedItem(userId, "certification", id);
  await prisma.certification.delete({ where: { id } });
  await refreshCompleteness(userId);
}

function profileLinkData(input: Partial<ProfileLinkFormValues>): Prisma.ProfileLinkUncheckedUpdateInput {
  const data: Prisma.ProfileLinkUncheckedUpdateInput = {};
  if (input.label !== undefined) data.label = input.label.trim();
  if (input.url !== undefined) data.url = input.url.trim();
  if (input.type !== undefined) data.type = nullableText(input.type);
  if (input.isPublic !== undefined) data.isPublic = input.isPublic;
  if (input.sortOrder !== undefined) data.sortOrder = integer(input.sortOrder);
  return data;
}

export async function saveProfileLink(
  userId: string,
  id: string | null,
  input: Partial<ProfileLinkFormValues>,
): Promise<string> {
  let itemId: string;

  if (id) {
    await requireOwnedItem(userId, "profileLink", id);
    await prisma.profileLink.update({ where: { id }, data: profileLinkData(input) });
    itemId = id;
  } else {
    const profileId = await ensureProfile(userId);
    const created = await prisma.profileLink.create({
      data: {
        ...(profileLinkData(input) as Prisma.ProfileLinkUncheckedCreateInput),
        profileId,
      },
      select: { id: true },
    });
    itemId = created.id;
  }

  await refreshCompleteness(userId);
  return itemId;
}

export async function deleteProfileLink(userId: string, id: string): Promise<void> {
  await requireOwnedItem(userId, "profileLink", id);
  await prisma.profileLink.delete({ where: { id } });
  await refreshCompleteness(userId);
}

export async function updateProfileCompleteness(userId: string): Promise<void> {
  await refreshCompleteness(userId);
}
