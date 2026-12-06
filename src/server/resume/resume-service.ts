import {
  Prisma,
  ResumeVersionStatus,
  type ResumeSectionType,
} from "@prisma/client";
import {
  RESUME_SECTION_LABELS,
  RESUME_TEMPLATES,
  type ResumeSectionTypeValue,
  type ResumeTemplateKey,
  type ResumeVersionStatusValue,
} from "@/features/resume/constants";
import { buildResumeDocument } from "@/features/resume/document";
import { versionStatusLabel, versionStatusVariant } from "@/features/resume/format";
import { checkResumeQuality } from "@/features/resume/quality";
import { toResumeQuery } from "@/features/resume/query";
import {
  resumeSectionContentInputSchema,
  resumeSectionContentSchemas,
  type CreateResumeValues,
  type ResumeListQueryInput,
  type ResumeSectionContentInput,
  type ResumeSectionUpdateValues,
  type SectionReorderInput,
  type UpdateResumeValues,
  type VersionCreateValues,
  type VersionStatusValues,
  type VersionUpdateValues,
} from "@/features/resume/schemas";
import type {
  ProfileDetail,
  ProfileLinkItem,
} from "@/features/profile/types";
import type {
  ResumeDetail,
  ResumeListItem,
  ResumeList,
  ResumeSectionItem,
  ResumeTemplateItem,
  ResumeVersionItem,
} from "@/features/resume/types";
import { formatDateTime } from "@/lib/date";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";
import { zodFieldErrors } from "@/lib/validation";
import { getProfileDetail } from "@/server/profile/profile-service";
import {
  ensurePersonalWorkspace,
  getAccessibleWorkspaces,
  type WorkspaceOwner,
} from "@/server/workspaces/workspace-service";
import { resumeContentFingerprint } from "@/server/resume/resume-fingerprint";
import { renderResumePdf } from "@/server/resume/resume-pdf";

export type ResumeOwner = WorkspaceOwner;

type SectionSeed = {
  type: ResumeSectionTypeValue;
  title: string;
  content: ResumeSectionContentInput;
  sortOrder: number;
  visible: boolean;
};

type TemplateConfig = {
  density?: unknown;
};

function nullableText(value: string | undefined | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function jsonInput(value: ResumeSectionContentInput): Prisma.InputJsonValue {
  return value as unknown as Prisma.InputJsonValue;
}

function readContent(value: Prisma.JsonValue): ResumeSectionContentInput {
  const parsed = resumeSectionContentInputSchema.safeParse(value);
  return parsed.success ? parsed.data : {};
}

function contentSourceKey(content: ResumeSectionContentInput): string | undefined {
  return content.source?.kind === "profile" ? content.source.key : undefined;
}

function validateContent(
  type: ResumeSectionTypeValue,
  content: ResumeSectionContentInput,
): void {
  const parsed = resumeSectionContentSchemas[type].safeParse(content);
  if (!parsed.success) throw new ValidationError(zodFieldErrors(parsed.error));
}

async function ensureTemplates(): Promise<void> {
  await Promise.all(
    (Object.keys(RESUME_TEMPLATES) as ResumeTemplateKey[]).map(async (key) => {
      const template = RESUME_TEMPLATES[key];
      await prisma.resumeTemplate.upsert({
        where: { key },
        create: {
          key,
          name: template.name,
          category: template.category,
          config: template.config as unknown as Prisma.InputJsonValue,
          isActive: true,
          isPremium: false,
        },
        update: {
          name: template.name,
          category: template.category,
          config: template.config as unknown as Prisma.InputJsonValue,
          isActive: true,
          isPremium: false,
        },
      });
    }),
  );
}

async function requireTemplate(key: ResumeTemplateKey) {
  await ensureTemplates();
  const template = await prisma.resumeTemplate.findUnique({ where: { key } });
  if (!template || !template.isActive) throw new NotFoundError("Resume template not found.");
  return template;
}

function templateDensity(config: unknown): "comfortable" | "compact" {
  const density = (config as TemplateConfig | null)?.density;
  return density === "compact" ? "compact" : "comfortable";
}

async function accessibleTenantIds(userId: string): Promise<string[]> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  return tenantIds;
}

async function findOwnedResume(userId: string, id: string, tenantIds?: string[]) {
  if (!isUuid(id)) return null;
  const scope = tenantIds ?? (await accessibleTenantIds(userId));

  return prisma.resume.findFirst({
    where: { id, userId, tenantId: { in: scope }, deletedAt: null },
    include: {
      template: true,
      versions: {
        orderBy: { versionNumber: "desc" },
        include: { _count: { select: { sections: true } } },
      },
      _count: { select: { versions: true } },
    },
  });
}

async function requireOwnedResume(userId: string, id: string, tenantIds?: string[]) {
  const resume = await findOwnedResume(userId, id, tenantIds);
  if (!resume) throw new NotFoundError("Resume not found.");
  return resume;
}

async function requireVersion(
  userId: string,
  resumeId: string,
  versionId: string,
  editable = false,
) {
  if (!isUuid(versionId)) throw new NotFoundError("Resume version not found.");
  const resume = await requireOwnedResume(userId, resumeId);
  const version = resume.versions.find((item) => item.id === versionId);
  if (!version) throw new NotFoundError("Resume version not found.");
  if (editable && (version.isLocked || version.status === ResumeVersionStatus.SUBMITTED)) {
    throw new ConflictError("Submitted or locked versions cannot be edited. Duplicate it first.");
  }
  return { resume, version };
}

function snapshotFromProfile(profile: ProfileDetail): Prisma.InputJsonValue {
  return {
    headline: profile.headline,
    summary: profile.summary,
    location: profile.location,
    website: profile.website,
    linkedinUrl: profile.linkedinUrl,
    githubUrl: profile.githubUrl,
    education: profile.education,
    experiences: profile.experiences,
    projects: profile.projects,
    skills: profile.skills,
    certifications: profile.certifications,
    links: profile.links,
    capturedAt: new Date().toISOString(),
  } as unknown as Prisma.InputJsonValue;
}

function linkSeeds(profile: ProfileDetail): SectionSeed | null {
  const links: ProfileLinkItem[] = [...profile.links];
  const builtIns: Array<{ label: string; url: string }> = [
    { label: "Website", url: profile.website },
    { label: "LinkedIn", url: profile.linkedinUrl },
    { label: "GitHub", url: profile.githubUrl },
  ];

  for (const builtIn of builtIns) {
    if (!builtIn.url) continue;
    if (links.some((link) => link.url === builtIn.url)) continue;
    links.push({ ...builtIn, id: builtIn.label, type: null, isPublic: true, sortOrder: links.length });
  }

  if (links.length === 0) return null;
  return {
    type: "LINKS",
    title: "Links",
    content: {
      items: links.map((link) => ({ label: link.label, url: link.url })),
      source: { kind: "profile", key: "links" },
    },
    sortOrder: 60,
    visible: true,
  };
}

function profileSectionSeeds(profile: ProfileDetail, profileVersion: string): SectionSeed[] {
  const seeds: SectionSeed[] = [];

  if (profile.summary) {
    seeds.push({
      type: "SUMMARY",
      title: "Summary",
      content: { text: profile.summary, source: { kind: "profile", key: "summary" } },
      sortOrder: 0,
      visible: true,
    });
  }

  if (profile.experiences.length) {
    seeds.push({
      type: "EXPERIENCE",
      title: "Experience",
      content: {
        items: profile.experiences.map((item) => ({
          company: item.company,
          title: item.title,
          location: item.location ?? "",
          startDate: item.startDate,
          endDate: item.current ? "" : item.endDate,
          current: item.current,
          bullets: item.description ?? "",
        })),
        source: { kind: "profile", key: "experiences" },
      },
      sortOrder: 10,
      visible: true,
    });
  }

  if (profile.education.length) {
    seeds.push({
      type: "EDUCATION",
      title: "Education",
      content: {
        items: profile.education.map((item) => ({
          institution: item.institution,
          degree: item.degree ?? "",
          fieldOfStudy: item.fieldOfStudy ?? "",
          startDate: item.startDate,
          endDate: item.current ? "" : item.endDate,
          current: item.current,
          grade: item.grade ?? "",
          description: item.description ?? "",
        })),
        source: { kind: "profile", key: "education" },
      },
      sortOrder: 20,
      visible: true,
    });
  }

  if (profile.projects.length) {
    seeds.push({
      type: "PROJECTS",
      title: "Projects",
      content: {
        items: profile.projects.map((item) => ({
          name: item.name,
          role: item.role ?? "",
          techStack: item.techStack.join(", "),
          url: item.url ?? "",
          repoUrl: item.repoUrl ?? "",
          startDate: item.startDate,
          endDate: item.endDate,
          description: item.description ?? "",
          bullets: "",
        })),
        source: { kind: "profile", key: "projects" },
      },
      sortOrder: 30,
      visible: true,
    });
  }

  if (profile.skills.length) {
    seeds.push({
      type: "SKILLS",
      title: "Skills",
      content: {
        items: profile.skills.map((item) => ({
          name: item.name,
          category: item.category ?? "",
          level: item.proficiencyLevel === null ? "" : String(item.proficiencyLevel),
        })),
        source: { kind: "profile", key: "skills" },
      },
      sortOrder: 40,
      visible: true,
    });
  }

  if (profile.certifications.length) {
    seeds.push({
      type: "CERTIFICATIONS",
      title: "Certifications",
      content: {
        items: profile.certifications.map((item) => ({
          name: item.name,
          issuer: item.issuer ?? "",
          issuedAt: item.issuedAt,
          expiresAt: item.expiresAt,
          credentialId: item.credentialId ?? "",
          credentialUrl: item.credentialUrl ?? "",
        })),
        source: { kind: "profile", key: "certifications" },
      },
      sortOrder: 50,
      visible: true,
    });
  }

  const links = linkSeeds(profile);
  if (links) seeds.push(links);

  return seeds.map((seed) => {
    const key = `${profileVersion}:${seed.type.toLowerCase()}`;
    const content: ResumeSectionContentInput = {
      ...seed.content,
      source: { kind: "profile", key },
    };
    const fingerprint = resumeContentFingerprint(content, seed.type);

    return {
      ...seed,
      content: {
        ...content,
        source: { kind: "profile" as const, key, fingerprint },
      },
    };
  });
}

async function createProfileSections(
  tx: Prisma.TransactionClient,
  versionId: string,
  seeds: SectionSeed[],
): Promise<void> {
  for (const seed of seeds) {
    validateContent(seed.type, seed.content);
    await tx.resumeSection.create({
      data: {
        resumeVersionId: versionId,
        type: seed.type as ResumeSectionType,
        title: seed.title,
        content: jsonInput(seed.content),
        sortOrder: seed.sortOrder,
        visible: seed.visible,
      },
    });
  }
}

function identityFromSnapshot(
  snapshot: Prisma.JsonValue,
  fallback: { headline: string; location: string; email: string },
) {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) return fallback;
  const value = snapshot as Record<string, unknown>;
  return {
    headline: typeof value.headline === "string" ? value.headline : fallback.headline,
    location: typeof value.location === "string" ? value.location : fallback.location,
    email: fallback.email,
  };
}

type SectionRow = {
  id: string;
  type: ResumeSectionType;
  title: string | null;
  content: Prisma.JsonValue;
  sortOrder: number;
  visible: boolean;
};

type VersionRow = {
  id: string;
  versionNumber: number;
  label: string | null;
  status: ResumeVersionStatus;
  isLocked: boolean;
  updatedAt: Date;
  _count: { sections: number };
};

function mapSection(row: SectionRow): ResumeSectionItem {
  const content = readContent(row.content);
  const type = row.type as ResumeSectionTypeValue;
  return {
    id: row.id,
    type,
    typeLabel: RESUME_SECTION_LABELS[type],
    title: row.title ?? RESUME_SECTION_LABELS[type],
    content,
    sortOrder: row.sortOrder,
    visible: row.visible,
    sourceLabel: content.source?.kind === "profile" ? "Profile" : "Manual",
    editable: true,
  };
}

function mapVersion(row: VersionRow, timeZone = "UTC"): ResumeVersionItem {
  const status = row.status as ResumeVersionStatusValue;
  return {
    id: row.id,
    versionNumber: row.versionNumber,
    label: row.label || `Version ${row.versionNumber}`,
    status,
    statusLabel: versionStatusLabel(status),
    statusVariant: versionStatusVariant(status),
    isLocked: row.isLocked,
    sectionCount: row._count.sections,
    updatedLabel: formatDateTime(row.updatedAt, timeZone),
  };
}

export async function listResumeTemplates(): Promise<ResumeTemplateItem[]> {
  await ensureTemplates();
  const rows = await prisma.resumeTemplate.findMany({
    where: { isActive: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return rows.map((row) => ({
    key: row.key as ResumeTemplateKey,
    name: row.name,
    description: RESUME_TEMPLATES[row.key as ResumeTemplateKey]?.description ?? "",
    category: row.category ?? "ATS",
    isPremium: row.isPremium,
    density: templateDensity(row.config),
  }));
}

export async function listResumes(
  userId: string,
  queryInput: ResumeListQueryInput,
  timeZone = "UTC",
): Promise<ResumeList> {
  const query = toResumeQuery(queryInput);
  const tenantIds = await accessibleTenantIds(userId);
  const skip = (query.page - 1) * query.pageSize;

  const where: Prisma.ResumeWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    deletedAt: null,
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: "insensitive" } },
            { template: { name: { contains: query.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.ResumeOrderByWithRelationInput[] =
    query.sort === "name"
      ? [{ name: query.order }, { updatedAt: "desc" }]
      : query.sort === "created"
        ? [{ createdAt: query.order }]
        : [{ updatedAt: query.order }];

  const [total, rows] = await Promise.all([
    prisma.resume.count({ where }),
    prisma.resume.findMany({
      where,
      select: {
        id: true,
        name: true,
        isDefault: true,
        updatedAt: true,
        template: { select: { name: true } },
        versions: {
          where: { status: ResumeVersionStatus.ACTIVE },
          take: 1,
          select: { label: true, versionNumber: true },
        },
        _count: { select: { versions: true } },
      },
      orderBy,
      skip,
      take: query.pageSize,
    }),
  ]);

  const items: ResumeListItem[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    templateName: row.template?.name ?? "Standard ATS",
    isDefault: row.isDefault,
    versionCount: row._count.versions,
    activeVersionLabel: row.versions[0]
      ? row.versions[0].label || `Version ${row.versions[0].versionNumber}`
      : null,
    updatedLabel: formatDateTime(row.updatedAt, timeZone),
  }));

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    query,
  };
}

export async function createResume(
  owner: ResumeOwner,
  input: CreateResumeValues,
  timeZone = "UTC",
): Promise<string> {
  const workspace = await ensurePersonalWorkspace(owner);
  const template = await requireTemplate(input.templateKey);

  if (input.isDefault) {
    await prisma.resume.updateMany({
      where: { userId: owner.id, isDefault: true, deletedAt: null },
      data: { isDefault: false },
    });
  }

  const profile = input.startFromProfile
    ? await getProfileDetail(owner.id, timeZone)
    : null;
  const seeds = profile ? profileSectionSeeds(profile, "v1") : [];
  const snapshot = profile ? snapshotFromProfile(profile) : Prisma.JsonNull;

  return prisma.$transaction(async (tx) => {
    const resume = await tx.resume.create({
      data: {
        tenantId: workspace.id,
        userId: owner.id,
        templateId: template.id,
        name: input.name.trim(),
        isDefault: input.isDefault,
      },
      select: { id: true },
    });

    const version = await tx.resumeVersion.create({
      data: {
        resumeId: resume.id,
        versionNumber: 1,
        label: "Initial draft",
        status: ResumeVersionStatus.DRAFT,
        sourceProfileSnapshot: snapshot,
      },
      select: { id: true },
    });

    await createProfileSections(tx, version.id, seeds);
    return resume.id;
  });
}

export async function getResumeDetail(
  userId: string,
  resumeId: string,
  timeZone = "UTC",
  versionId?: string,
): Promise<ResumeDetail | null> {
  const resume = await findOwnedResume(userId, resumeId);
  if (!resume) return null;

  const selected =
    (versionId ? resume.versions.find((item) => item.id === versionId) : null) ??
    resume.versions[0];
  if (!selected) return null;

  const [sectionRows, user] = await Promise.all([
    prisma.resumeSection.findMany({
      where: { resumeVersionId: selected.id },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { email: true } }),
  ]);

  const sections = sectionRows.map(mapSection);
  const editable = !selected.isLocked && selected.status !== ResumeVersionStatus.SUBMITTED;
  for (const section of sections) section.editable = editable;

  const snapshotIdentity = identityFromSnapshot(selected.sourceProfileSnapshot, {
    headline: "",
    location: "",
    email: user?.email ?? "",
  });

  const document = buildResumeDocument({
    id: resume.id,
    name: resume.name,
    templateKey: (resume.template?.key ?? "standard") as ResumeTemplateKey,
    templateName: resume.template?.name ?? "Standard ATS",
    density: templateDensity(resume.template?.config ?? null),
    identity: snapshotIdentity,
    sections,
  });

  return {
    id: resume.id,
    name: resume.name,
    templateKey: (resume.template?.key ?? "standard") as ResumeTemplateKey,
    templateName: resume.template?.name ?? "Standard ATS",
    isDefault: resume.isDefault,
    createdLabel: formatDateTime(resume.createdAt, timeZone),
    updatedLabel: formatDateTime(resume.updatedAt, timeZone),
    versions: resume.versions.map((row) => mapVersion(row, timeZone)),
    selectedVersion: {
      ...mapVersion(selected, timeZone),
      sourceProfileSnapshot: selected.sourceProfileSnapshot,
    },
    sections,
    document,
    quality: checkResumeQuality(document, sections),
    canEdit: editable,
  };
}

export async function getResumeVersionDetail(
  userId: string,
  resumeId: string,
  versionId: string,
  timeZone = "UTC",
): Promise<ResumeDetail | null> {
  const detail = await getResumeDetail(userId, resumeId, timeZone, versionId);
  if (!detail || detail.selectedVersion.id !== versionId) return null;
  return detail;
}

export async function getResumeSection(
  userId: string,
  resumeId: string,
  versionId: string,
  sectionId: string,
  timeZone = "UTC",
): Promise<ResumeSectionItem | null> {
  const detail = await getResumeVersionDetail(userId, resumeId, versionId, timeZone);
  if (!detail || !isUuid(sectionId)) return null;
  return detail.sections.find((section) => section.id === sectionId) ?? null;
}

export async function updateResume(
  userId: string,
  resumeId: string,
  input: UpdateResumeValues,
): Promise<void> {
  const resume = await requireOwnedResume(userId, resumeId);
  const templateId = input.templateKey ? (await requireTemplate(input.templateKey)).id : resume.templateId;

  await prisma.$transaction(async (tx) => {
    if (input.isDefault === true) {
      await tx.resume.updateMany({
        where: { userId, isDefault: true, deletedAt: null, id: { not: resumeId } },
        data: { isDefault: false },
      });
    }

    await tx.resume.update({
      where: { id: resumeId },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(templateId !== undefined ? { templateId } : {}),
        ...(input.isDefault !== undefined ? { isDefault: input.isDefault } : {}),
      },
    });
  });
}

export async function softDeleteResume(userId: string, resumeId: string): Promise<void> {
  await requireOwnedResume(userId, resumeId);
  await prisma.resume.update({
    where: { id: resumeId },
    data: { deletedAt: new Date(), isDefault: false },
  });
}

export async function createVersion(
  userId: string,
  resumeId: string,
  input: VersionCreateValues,
): Promise<string> {
  const resume = await requireOwnedResume(userId, resumeId);
  const nextNumber = Math.max(0, ...resume.versions.map((version) => version.versionNumber)) + 1;
  const status = input.status === "ACTIVE" ? ResumeVersionStatus.ACTIVE : ResumeVersionStatus.DRAFT;

  return prisma.$transaction(async (tx) => {
    if (status === ResumeVersionStatus.ACTIVE) {
      await tx.resumeVersion.updateMany({
        where: { resumeId, status: ResumeVersionStatus.ACTIVE },
        data: { status: ResumeVersionStatus.DRAFT },
      });
    }

    const version = await tx.resumeVersion.create({
      data: {
        resumeId,
        versionNumber: nextNumber,
        label: nullableText(input.label) ?? `Version ${nextNumber}`,
        status,
      },
      select: { id: true },
    });
    return version.id;
  });
}

export async function duplicateVersion(
  userId: string,
  resumeId: string,
  versionId: string,
  label?: string,
): Promise<string> {
  const { resume, version } = await requireVersion(userId, resumeId, versionId);

  const nextNumber = Math.max(0, ...resume.versions.map((item) => item.versionNumber)) + 1;
  const sourceSections = await prisma.resumeSection.findMany({
    where: { resumeVersionId: versionId },
    orderBy: [{ sortOrder: "asc" }],
  });

  return prisma.$transaction(async (tx) => {
    const copy = await tx.resumeVersion.create({
      data: {
        resumeId,
        versionNumber: nextNumber,
        label: nullableText(label) ?? `${version.label || `Version ${version.versionNumber}`} copy`,
        status: ResumeVersionStatus.DRAFT,
        isLocked: false,
        sourceProfileSnapshot: version.sourceProfileSnapshot ?? Prisma.JsonNull,
      },
      select: { id: true },
    });

    for (const section of sourceSections) {
      await tx.resumeSection.create({
        data: {
          resumeVersionId: copy.id,
          type: section.type,
          title: section.title,
          content: jsonInput(readContent(section.content)),
          sortOrder: section.sortOrder,
          visible: section.visible,
        },
      });
    }

    return copy.id;
  });
}

export async function updateVersion(
  userId: string,
  resumeId: string,
  versionId: string,
  input: VersionUpdateValues,
): Promise<void> {
  const { version } = await requireVersion(userId, resumeId, versionId, true);
  await prisma.resumeVersion.update({
    where: { id: versionId },
    data: {
      label: nullableText(input.label) ?? version.label ?? `Version ${version.versionNumber}`,
    },
  });
}

export async function setVersionStatus(
  userId: string,
  resumeId: string,
  versionId: string,
  input: VersionStatusValues,
): Promise<void> {
  const { version } = await requireVersion(userId, resumeId, versionId);
  const status = input.status as ResumeVersionStatusValue;

  if (version.isLocked && status !== "ARCHIVED") {
    throw new ConflictError("Unlock a version by duplicating it before changing its status.");
  }

  await prisma.$transaction(async (tx) => {
    if (status === "ACTIVE") {
      await tx.resumeVersion.updateMany({
        where: { resumeId, status: ResumeVersionStatus.ACTIVE, id: { not: versionId } },
        data: { status: ResumeVersionStatus.DRAFT },
      });
    }

    await tx.resumeVersion.update({
      where: { id: versionId },
      data: {
        status: status as ResumeVersionStatus,
        isLocked: status === "SUBMITTED" ? true : version.isLocked,
      },
    });
  });
}

export async function deleteVersion(
  userId: string,
  resumeId: string,
  versionId: string,
): Promise<void> {
  const resume = await requireOwnedResume(userId, resumeId);
  await requireVersion(userId, resumeId, versionId, true);
  if (resume._count.versions <= 1) {
    throw new ConflictError("A resume must keep at least one version.");
  }
  await prisma.resumeVersion.delete({ where: { id: versionId } });
}

export async function syncVersionFromProfile(
  userId: string,
  resumeId: string,
  versionId: string,
  timeZone = "UTC",
): Promise<void> {
  await requireVersion(userId, resumeId, versionId, true);
  const profile = await getProfileDetail(userId, timeZone);
  const seeds = profileSectionSeeds(profile, `v${Date.now()}`);
  const existing = await prisma.resumeSection.findMany({ where: { resumeVersionId: versionId } });

  await prisma.$transaction(async (tx) => {
    for (const seed of seeds) {
      const match = existing.find((row) => {
        const content = readContent(row.content);
        return (
          content.source?.kind === "profile" &&
          contentSourceKey(content)?.endsWith(`:${seed.type.toLowerCase()}`)
        );
      });

      if (match) {
        const current = readContent(match.content);
        const storedFingerprint = current.source?.fingerprint;
        const actualFingerprint = resumeContentFingerprint(current, seed.type);
        if (storedFingerprint === actualFingerprint) {
          await tx.resumeSection.update({
            where: { id: match.id },
            data: { content: jsonInput(seed.content) },
          });
        }
      } else {
        await tx.resumeSection.create({
          data: {
            resumeVersionId: versionId,
            type: seed.type as ResumeSectionType,
            title: seed.title,
            content: jsonInput(seed.content),
            sortOrder: seed.sortOrder,
            visible: seed.visible,
          },
        });
      }
    }

    await tx.resumeVersion.update({
      where: { id: versionId },
      data: { sourceProfileSnapshot: snapshotFromProfile(profile) },
    });
  });
}

export async function createSection(
  userId: string,
  resumeId: string,
  versionId: string,
  type: ResumeSectionTypeValue,
  title: string | undefined,
  content: ResumeSectionContentInput,
  visible: boolean,
  sortOrder?: number,
): Promise<string> {
  await requireVersion(userId, resumeId, versionId, true);
  validateContent(type, content);

  const count = await prisma.resumeSection.count({ where: { resumeVersionId: versionId } });
  const section = await prisma.resumeSection.create({
    data: {
      resumeVersionId: versionId,
      type: type as ResumeSectionType,
      title: nullableText(title) ?? RESUME_SECTION_LABELS[type],
      content: jsonInput(content),
      sortOrder: sortOrder ?? count * 10,
      visible,
    },
    select: { id: true },
  });
  return section.id;
}

export async function patchSection(
  userId: string,
  resumeId: string,
  versionId: string,
  sectionId: string,
  input: ResumeSectionUpdateValues,
): Promise<void> {
  await requireVersion(userId, resumeId, versionId, true);
  if (!isUuid(sectionId)) throw new NotFoundError("Resume section not found.");

  const section = await prisma.resumeSection.findFirst({
    where: { id: sectionId, resumeVersionId: versionId },
  });
  if (!section) throw new NotFoundError("Resume section not found.");

  const nextType = (input.type ?? section.type) as ResumeSectionTypeValue;
  const nextContent = input.content ?? readContent(section.content);
  validateContent(nextType, nextContent);

  await prisma.resumeSection.update({
    where: { id: sectionId },
    data: {
      ...(input.type !== undefined ? { type: input.type as ResumeSectionType } : {}),
      ...(input.title !== undefined ? { title: nullableText(input.title) ?? RESUME_SECTION_LABELS[nextType] } : {}),
      ...(input.content !== undefined ? { content: jsonInput(nextContent) } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.visible !== undefined ? { visible: input.visible } : {}),
    },
  });
}

export async function deleteSection(
  userId: string,
  resumeId: string,
  versionId: string,
  sectionId: string,
): Promise<void> {
  await requireVersion(userId, resumeId, versionId, true);
  if (!isUuid(sectionId)) throw new NotFoundError("Resume section not found.");
  const result = await prisma.resumeSection.deleteMany({
    where: { id: sectionId, resumeVersionId: versionId },
  });
  if (result.count === 0) throw new NotFoundError("Resume section not found.");
}

export async function reorderSections(
  userId: string,
  resumeId: string,
  versionId: string,
  input: SectionReorderInput,
): Promise<void> {
  await requireVersion(userId, resumeId, versionId, true);
  const ids = input.map((item) => item.id);
  const count = await prisma.resumeSection.count({
    where: { id: { in: ids }, resumeVersionId: versionId },
  });
  if (count !== ids.length) throw new NotFoundError("One or more resume sections were not found.");

  await prisma.$transaction(
    input.map((item) =>
      prisma.resumeSection.update({
        where: { id: item.id },
        data: { sortOrder: item.sortOrder },
      }),
    ),
  );
}

export async function requestResumeExport(
  userId: string,
  resumeId: string,
  versionId: string,
  timeZone = "UTC",
): Promise<{ buffer: Buffer; fileName: string }> {
  const detail = await getResumeDetail(userId, resumeId, timeZone, versionId);
  if (!detail || detail.selectedVersion.id !== versionId) {
    throw new NotFoundError("Resume version not found.");
  }

  const exportRow = await prisma.resumeExport.create({
    data: {
      resumeVersionId: versionId,
      userId,
      format: "PDF",
      status: "PROCESSING",
    },
    select: { id: true },
  });

  try {
    const buffer = await renderResumePdf(detail.document);
    await prisma.resumeExport.update({
      where: { id: exportRow.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
    const safeName = detail.name.replace(/[^a-zA-Z0-9-_]+/g, "-").replace(/^-+|-+$/g, "") || "resume";
    return { buffer, fileName: `${safeName}.pdf` };
  } catch (error) {
    await prisma.resumeExport.update({
      where: { id: exportRow.id },
      data: { status: "FAILED", error: error instanceof Error ? error.message : "PDF export failed." },
    });
    throw error;
  }
}
