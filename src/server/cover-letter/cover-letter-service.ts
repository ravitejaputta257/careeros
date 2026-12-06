import { createHash, randomUUID } from "node:crypto";
import {
  AIArtifactSourceType,
  AIArtifactStatus,
  AIArtifactType,
  AIFeedbackType,
  AIJobStatus,
  AIJobType,
  BackgroundJobStatus,
  BackgroundJobType,
  CoverLetterStatus,
  CoverLetterTone,
  Prisma,
  UsageFeature,
} from "@prisma/client";
import {
  COVER_LETTER_PROMPT_KEY,
  COVER_LETTER_PROMPT_VERSION,
  COVER_LETTER_SYSTEM_PROMPT,
  COVER_LETTER_USER_PROMPT_TEMPLATE,
  COVER_LETTER_VERIFICATION_REMINDER,
} from "@/features/cover-letter/constants";
import {
  coverLetterLengthLabel,
  coverLetterStatusLabel,
  coverLetterStatusVariant,
  coverLetterToneLabel,
  providerLabel,
} from "@/features/cover-letter/format";
import {
  coverLetterContentSchema,
  type CoverLetterContent,
  type CoverLetterFeedbackValues,
  type CoverLetterGenerationValues,
  type CoverLetterListQueryValues,
  type CoverLetterStatusUpdateValues,
  type CoverLetterTitleUpdateValues,
  type CoverLetterVersionSaveValues,
} from "@/features/cover-letter/schemas";
import type {
  CoverLetterApplicationOption,
  CoverLetterDetail,
  CoverLetterListItem,
  CoverLetterList,
  CoverLetterResumeVersionOption,
} from "@/features/cover-letter/types";
import { getApplicationDetail } from "@/server/applications/application-service";
import { aiJsonInput, ensureAiInfrastructure } from "@/server/ai/infrastructure";
import { generateCoverLetter } from "@/server/cover-letter/ai-gateway";
import { humanizeEnum } from "@/lib/format";
import { formatDateTime } from "@/lib/date";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";
import { getTargetRoleDetail } from "@/server/profile/target-role-service";
import { getResumeVersionDetail } from "@/server/resume/resume-service";
import type { ResumeDetail } from "@/features/resume/types";
import { getAccessibleWorkspaces } from "@/server/workspaces/workspace-service";

type ResumeScope = { id: string; tenantId: string };

function readContent(value: Prisma.JsonValue): CoverLetterContent {
  const parsed = coverLetterContentSchema.safeParse(value);
  if (!parsed.success) throw new Error("Stored cover letter content is invalid.");
  return parsed.data;
}

async function requireResumeScope(userId: string, resumeId: string): Promise<ResumeScope> {
  if (!isUuid(resumeId)) throw new NotFoundError("Resume not found.");
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, userId, tenantId: { in: tenantIds }, deletedAt: null },
    select: { id: true, tenantId: true },
  });
  if (!resume) throw new NotFoundError("Resume not found.");
  return resume;
}

async function requireLetter(userId: string, coverLetterId: string) {
  if (!isUuid(coverLetterId)) throw new NotFoundError("Cover letter not found.");
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const letter = await prisma.coverLetter.findFirst({
    where: { id: coverLetterId, userId, tenantId: { in: tenantIds }, deletedAt: null },
    include: {
      versions: { orderBy: { versionNumber: "desc" } },
      application: { select: { title: true, company: { select: { name: true } } } },
    },
  });
  if (!letter) throw new NotFoundError("Cover letter not found.");

  const artifactId = letter.versions.find((version) => version.aiArtifactId)?.aiArtifactId;
  if (!artifactId) throw new NotFoundError("Cover letter draft not found.");
  const artifact = await prisma.aIArtifact.findFirst({
    where: {
      id: artifactId,
      userId,
      tenantId: letter.tenantId,
      type: AIArtifactType.COVER_LETTER_DRAFT,
      deletedAt: null,
    },
    include: {
      sources: { orderBy: { createdAt: "asc" } },
      feedback: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!artifact) throw new NotFoundError("Cover letter draft not found.");
  return { letter, artifact };
}

function generationFingerprint(
  detail: ResumeDetail,
  input: CoverLetterGenerationValues,
): string {
  const canonical = {
    versionId: detail.selectedVersion.id,
    sections: detail.sections
      .map((section) => ({
        id: section.id,
        type: section.type,
        visible: section.visible,
        content: section.content,
      }))
      .sort((left, right) => left.id.localeCompare(right.id)),
    tone: input.tone,
    length: input.length,
    targetRoleId: input.targetRoleId ?? null,
    applicationId: input.applicationId ?? null,
    jobDescriptionLength: input.jobDescription?.length ?? 0,
    notesLength: input.notes?.length ?? 0,
  };
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

function letterTitle(
  companyName: string | undefined,
  roleTitle: string | undefined,
  hasJobDescription: boolean,
): string {
  if (companyName) return `Cover letter · ${companyName}`.slice(0, 255);
  if (roleTitle) return `Cover letter · ${roleTitle}`.slice(0, 255);
  return hasJobDescription ? "Cover letter · Job description" : "Cover letter";
}

export async function generateCoverLetterForUser(
  userId: string,
  input: CoverLetterGenerationValues,
  timeZone = "UTC",
): Promise<string> {
  const scope = await requireResumeScope(userId, input.resumeId);
  const detail = await getResumeVersionDetail(userId, input.resumeId, input.versionId, timeZone);
  if (!detail) throw new NotFoundError("Resume version not found.");

  const targetRole = input.targetRoleId
    ? await getTargetRoleDetail(userId, input.targetRoleId, timeZone)
    : null;
  if (input.targetRoleId && !targetRole) throw new NotFoundError("Target role not found.");

  let application: {
    id: string;
    companyName: string;
    title: string;
    description: string;
  } | null = null;
  if (input.applicationId) {
    if (!isUuid(input.applicationId)) throw new NotFoundError("Application not found.");
    const [applicationDetail, owned] = await Promise.all([
      getApplicationDetail(userId, input.applicationId, timeZone),
      prisma.application.findFirst({
        where: {
          id: input.applicationId,
          userId,
          tenantId: scope.tenantId,
          deletedAt: null,
        },
        select: { id: true },
      }),
    ]);
    if (!applicationDetail || !owned) throw new NotFoundError("Application not found.");
    application = {
      id: applicationDetail.id,
      companyName: applicationDetail.companyName,
      title: applicationDetail.title,
      description: applicationDetail.description ?? "",
    };
  }

  const result = await generateCoverLetter({
    resume: detail,
    targetRole,
    application,
    jobDescription: input.jobDescription ?? "",
    notes: input.notes ?? "",
    tone: input.tone,
    length: input.length,
    jobDescriptionSourceId: input.jobDescription ? randomUUID() : null,
    noteSourceId: input.notes ? randomUUID() : null,
  });

  const generatedAt = new Date();
  const content = coverLetterContentSchema.parse({
    ...result.payload,
    schemaVersion: "1",
    target: {
      resumeId: scope.id,
      versionId: input.versionId,
      ...(input.applicationId ? { applicationId: input.applicationId } : {}),
      ...(input.targetRoleId ? { targetRoleId: input.targetRoleId } : {}),
      ...(targetRole ? { targetRoleTitle: targetRole.title } : {}),
      ...(application ? { companyName: application.companyName, jobTitle: application.title } : {}),
      jobDescriptionProvided: Boolean(input.jobDescription),
      ...(input.notes ? { notes: input.notes } : {}),
      tone: input.tone,
      length: input.length,
    },
    generatedAt: generatedAt.toISOString(),
    provider: result.provider,
    prompt: { key: COVER_LETTER_PROMPT_KEY, version: COVER_LETTER_PROMPT_VERSION },
    needsVerification: true,
  });

  const { providerId, promptVersionId } = await ensureAiInfrastructure(result.provider, {
    key: COVER_LETTER_PROMPT_KEY,
    version: COVER_LETTER_PROMPT_VERSION,
    type: AIJobType.COVER_LETTER_GENERATION,
    name: "Cover letter generation rules",
    description: "Grounded, provider-neutral cover letter drafting instructions.",
    systemPrompt: COVER_LETTER_SYSTEM_PROMPT,
    userPromptTemplate: COVER_LETTER_USER_PROMPT_TEMPLATE,
  });

  const inputJson = aiJsonInput({
    resumeId: scope.id,
    versionId: input.versionId,
    versionFingerprint: generationFingerprint(detail, input),
    targetRoleId: input.targetRoleId ?? null,
    applicationId: input.applicationId ?? null,
    tone: input.tone,
    length: input.length,
    jobDescriptionLength: input.jobDescription?.length ?? 0,
    notesLength: input.notes?.length ?? 0,
    prompt: { key: COVER_LETTER_PROMPT_KEY, version: COVER_LETTER_PROMPT_VERSION },
  });

  return prisma.$transaction(async (tx) => {
    const backgroundJob = await tx.backgroundJob.create({
      data: {
        tenantId: scope.tenantId,
        userId,
        type: BackgroundJobType.AI_COVER_LETTER,
        status: BackgroundJobStatus.SUCCEEDED,
        payload: inputJson,
        attempts: 1,
        maxAttempts: 3,
        runAt: generatedAt,
        lockedAt: generatedAt,
        completedAt: generatedAt,
      },
      select: { id: true },
    });

    const job = await tx.aIJob.create({
      data: {
        backgroundJobId: backgroundJob.id,
        tenantId: scope.tenantId,
        userId,
        type: AIJobType.COVER_LETTER_GENERATION,
        status: AIJobStatus.SUCCEEDED,
        promptVersionId,
        aiProviderId: providerId,
        inputJson,
        resultJson: aiJsonInput(content),
        startedAt: generatedAt,
        completedAt: generatedAt,
      },
      select: { id: true },
    });

    const artifact = await tx.aIArtifact.create({
      data: {
        tenantId: scope.tenantId,
        userId,
        type: AIArtifactType.COVER_LETTER_DRAFT,
        status: AIArtifactStatus.NEEDS_REVIEW,
        title: letterTitle(application?.companyName, targetRole?.title, Boolean(input.jobDescription)),
        content: aiJsonInput(content),
        contentText: content.body,
        aiJobId: job.id,
        promptVersionId,
        aiProviderId: providerId,
        modelName: result.provider.model,
        sources: {
          create: content.sources.map((source) => ({
            sourceType: source.sourceType as AIArtifactSourceType,
            sourceId: source.id,
            label: source.label,
            excerpt: source.excerpt,
          })),
        },
      },
      select: { id: true },
    });

    const letter = await tx.coverLetter.create({
      data: {
        tenantId: scope.tenantId,
        userId,
        applicationId: input.applicationId ?? null,
        title: letterTitle(application?.companyName, targetRole?.title, Boolean(input.jobDescription)),
        status: CoverLetterStatus.GENERATED,
        versions: {
          create: {
            versionNumber: 1,
            subject: content.subject,
            body: content.body,
            tone: input.tone as CoverLetterTone,
            aiArtifactId: artifact.id,
            isFinal: false,
          },
        },
      },
      select: { id: true },
    });

    await tx.aIUsageRecord.create({
      data: {
        tenantId: scope.tenantId,
        userId,
        jobId: job.id,
        feature: UsageFeature.AI_COVER_LETTER,
        providerId,
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        costUsd: new Prisma.Decimal(0),
        occurredAt: generatedAt,
      },
    });

    return letter.id;
  });
}

function mapListItem(
  item: {
    id: string;
    title: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    application: { title: string; company: { name: string } } | null;
    versions: Array<{
      id: string;
      versionNumber: number;
      isFinal: boolean;
      aiArtifact: { content: Prisma.JsonValue } | null;
    }>;
    _count: { versions: number };
  },
  timeZone: string,
): CoverLetterListItem | null {
  const artifact = item.versions[0]?.aiArtifact;
  if (!artifact) return null;
  const content = readContent(artifact.content);
  return {
    id: item.id,
    title: item.title,
    status: item.status as CoverLetterListItem["status"],
    statusLabel: coverLetterStatusLabel(item.status),
    statusVariant: coverLetterStatusVariant(item.status),
    companyName: content.target.companyName ?? item.application?.company.name ?? null,
    jobTitle: content.target.jobTitle ?? item.application?.title ?? null,
    applicationTitle: item.application
      ? `${item.application.company.name} · ${item.application.title}`
      : null,
    tone: content.target.tone,
    toneLabel: coverLetterToneLabel(content.target.tone),
    length: content.target.length,
    lengthLabel: coverLetterLengthLabel(content.target.length),
    versionCount: item._count.versions,
    finalVersionId: item.versions.find((version) => version.isFinal)?.id ?? null,
    claimCount: content.claims.length,
    placeholderCount: content.claims.filter((claim) => claim.kind === "placeholder").length,
    providerLabel: providerLabel(content),
    createdLabel: formatDateTime(item.createdAt, timeZone),
    updatedLabel: formatDateTime(item.updatedAt, timeZone),
  };
}

export async function listCoverLetters(
  userId: string,
  query: CoverLetterListQueryValues,
  timeZone = "UTC",
): Promise<CoverLetterList> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const where: Prisma.CoverLetterWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    deletedAt: null,
    ...(query.status !== "ALL" ? { status: query.status } : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { versions: { some: { body: { contains: query.q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.coverLetter.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        _count: { select: { versions: true } },
        versions: {
          orderBy: { versionNumber: "desc" },
          include: { aiArtifact: { select: { content: true } } },
        },
        application: { select: { title: true, company: { select: { name: true } } } },
      },
    }),
    prisma.coverLetter.count({ where }),
  ]);

  const items = rows
    .map((row) =>
      mapListItem(
        {
          ...row,
          versions: row.versions.map((version) => ({
            id: version.id,
            versionNumber: version.versionNumber,
            isFinal: version.isFinal,
            aiArtifact: version.aiArtifact,
          })),
        },
        timeZone,
      ),
    )
    .filter((item): item is CoverLetterListItem => item !== null);

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    query,
  };
}

export async function getCoverLetterDetail(
  userId: string,
  coverLetterId: string,
  timeZone = "UTC",
): Promise<CoverLetterDetail | null> {
  const { letter, artifact } = await requireLetter(userId, coverLetterId);
  const content = readContent(artifact.content);

  return {
    id: letter.id,
    title: letter.title,
    status: letter.status as CoverLetterListItem["status"],
    statusLabel: coverLetterStatusLabel(letter.status),
    statusVariant: coverLetterStatusVariant(letter.status),
    companyName: content.target.companyName ?? letter.application?.company.name ?? null,
    jobTitle: content.target.jobTitle ?? letter.application?.title ?? null,
    applicationTitle: letter.application
      ? `${letter.application.company.name} · ${letter.application.title}`
      : null,
    tone: content.target.tone,
    toneLabel: coverLetterToneLabel(content.target.tone),
    length: content.target.length,
    lengthLabel: coverLetterLengthLabel(content.target.length),
    versionCount: letter.versions.length,
    finalVersionId: letter.versions.find((version) => version.isFinal)?.id ?? null,
    claimCount: content.claims.length,
    placeholderCount: content.claims.filter((claim) => claim.kind === "placeholder").length,
    providerLabel: providerLabel(content),
    createdLabel: formatDateTime(letter.createdAt, timeZone),
    updatedLabel: formatDateTime(letter.updatedAt, timeZone),
    resumeId: content.target.resumeId,
    versionId: content.target.versionId,
    applicationId: letter.applicationId,
    targetRoleId: content.target.targetRoleId ?? null,
    targetRoleTitle: content.target.targetRoleTitle ?? null,
    artifactId: artifact.id,
    content,
    sources: artifact.sources.map((source) => ({
      id: source.sourceId,
      sourceType: source.sourceType as CoverLetterDetail["sources"][number]["sourceType"],
      label: source.label ?? "",
      excerpt: source.excerpt ?? "",
    })),
    claims: content.claims,
    uncertainties: content.uncertainties,
    feedback: artifact.feedback.map((item) => ({
      id: item.id,
      type: item.type,
      rating: item.rating,
      comment: item.comment,
      createdLabel: formatDateTime(item.createdAt, timeZone),
    })),
    versions: letter.versions.map((version) => ({
      id: version.id,
      versionNumber: version.versionNumber,
      subject: version.subject,
      body: version.body,
      tone: version.tone as CoverLetterDetail["versions"][number]["tone"],
      toneLabel: coverLetterToneLabel(version.tone),
      isFinal: version.isFinal,
      sourceLabel: version.versionNumber === 1 ? "Generated draft" : "Reviewed draft",
      createdLabel: formatDateTime(version.createdAt, timeZone),
    })),
    safetyReminder: COVER_LETTER_VERIFICATION_REMINDER,
  };
}

export async function saveCoverLetterVersion(
  userId: string,
  coverLetterId: string,
  input: CoverLetterVersionSaveValues,
  timeZone = "UTC",
): Promise<CoverLetterDetail> {
  const { letter, artifact } = await requireLetter(userId, coverLetterId);
  const content = readContent(artifact.content);
  const latestVersion = letter.versions[0];
  if (!latestVersion) throw new ConflictError("Add a draft version before saving another.");
  const changed = latestVersion.body.trim() !== input.body.trim();

  await prisma.$transaction(async (tx) => {
    await tx.coverLetterVersion.create({
      data: {
        coverLetterId: letter.id,
        versionNumber: latestVersion.versionNumber + 1,
        subject: input.subject?.trim() || content.subject,
        body: input.body.trim(),
        tone: content.target.tone as CoverLetterTone,
        aiArtifactId: artifact.id,
        isFinal: false,
      },
    });
    await tx.coverLetter.update({
      where: { id: letter.id },
      data: { status: CoverLetterStatus.REVIEWED },
    });
    await tx.aIFeedback.create({
      data: {
        artifactId: artifact.id,
        userId,
        type: changed ? AIFeedbackType.EDIT : AIFeedbackType.ACCEPT,
        comment: changed ? "Saved a reviewed draft version." : "Reviewed and saved the draft.",
      },
    });
  });

  const detail = await getCoverLetterDetail(userId, coverLetterId, timeZone);
  if (!detail) throw new NotFoundError("Cover letter not found.");
  return detail;
}

export async function setCoverLetterStatus(
  userId: string,
  coverLetterId: string,
  input: CoverLetterStatusUpdateValues,
  timeZone = "UTC",
): Promise<CoverLetterDetail> {
  const { letter, artifact } = await requireLetter(userId, coverLetterId);
  const target = letter.versions[0];
  if (input.status === "FINAL" && !target) {
    throw new ConflictError("Add a draft version before marking a letter final.");
  }

  await prisma.$transaction(async (tx) => {
    if (input.status === "FINAL" && target) {
      await tx.coverLetterVersion.updateMany({
        where: { coverLetterId: letter.id, isFinal: true },
        data: { isFinal: false },
      });
      await tx.coverLetterVersion.update({
        where: { id: target.id },
        data: { isFinal: true },
      });
    } else {
      await tx.coverLetterVersion.updateMany({
        where: { coverLetterId: letter.id, isFinal: true },
        data: { isFinal: false },
      });
    }

    await tx.coverLetter.update({
      where: { id: letter.id },
      data: { status: input.status as CoverLetterStatus },
    });

    await tx.aIFeedback.create({
      data: {
        artifactId: artifact.id,
        userId,
        type: input.status === "FINAL" ? AIFeedbackType.ACCEPT : AIFeedbackType.REJECT,
        comment: `Marked letter ${input.status.toLowerCase()} by user.`,
      },
    });
  });

  const detail = await getCoverLetterDetail(userId, coverLetterId, timeZone);
  if (!detail) throw new NotFoundError("Cover letter not found.");
  return detail;
}

export async function updateCoverLetterTitle(
  userId: string,
  coverLetterId: string,
  input: CoverLetterTitleUpdateValues,
  timeZone = "UTC",
): Promise<CoverLetterDetail> {
  await requireLetter(userId, coverLetterId);
  await prisma.coverLetter.update({
    where: { id: coverLetterId },
    data: { title: input.title },
  });
  const detail = await getCoverLetterDetail(userId, coverLetterId, timeZone);
  if (!detail) throw new NotFoundError("Cover letter not found.");
  return detail;
}

export async function submitCoverLetterFeedback(
  userId: string,
  coverLetterId: string,
  input: CoverLetterFeedbackValues,
  timeZone = "UTC",
): Promise<CoverLetterDetail> {
  const { artifact } = await requireLetter(userId, coverLetterId);
  await prisma.aIFeedback.create({
    data: {
      artifactId: artifact.id,
      userId,
      type: AIFeedbackType.RATE,
      rating: input.rating,
      ...(input.comment ? { comment: input.comment } : {}),
    },
  });
  const detail = await getCoverLetterDetail(userId, coverLetterId, timeZone);
  if (!detail) throw new NotFoundError("Cover letter not found.");
  return detail;
}

export async function listResumeVersionOptions(
  userId: string,
): Promise<CoverLetterResumeVersionOption[]> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const rows = await prisma.resume.findMany({
    where: { userId, tenantId: { in: tenantIds }, deletedAt: null },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      versions: {
        orderBy: { versionNumber: "desc" },
        select: { id: true, versionNumber: true, label: true, status: true, isLocked: true },
      },
    },
  });

  return rows.flatMap((resume) =>
    resume.versions.map((version) => ({
      id: version.id,
      resumeId: resume.id,
      resumeName: resume.name,
      label: `${resume.name} · ${version.label || `Version ${version.versionNumber}`}`,
      versionNumber: version.versionNumber,
      statusLabel: humanizeEnum(version.status),
      isLocked: version.isLocked,
    })),
  );
}

export async function listCoverLetterApplicationOptions(
  userId: string,
): Promise<CoverLetterApplicationOption[]> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const rows = await prisma.application.findMany({
    where: { userId, tenantId: { in: tenantIds }, deletedAt: null, archived: false },
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: { id: true, title: true, company: { select: { name: true } } },
  });
  return rows.map((row) => ({ id: row.id, label: `${row.company.name} · ${row.title}` }));
}

export { COVER_LETTER_VERIFICATION_REMINDER };
