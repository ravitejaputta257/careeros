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
  Prisma,
  UsageFeature,
  type AIArtifactStatus as AIArtifactStatusValue,
} from "@prisma/client";
import {
  ANALYSIS_PROMPT_KEY,
  ANALYSIS_PROMPT_VERSION,
  ANALYSIS_SYSTEM_PROMPT,
  ANALYSIS_USER_PROMPT_TEMPLATE,
} from "@/features/resume-analysis/constants";
import {
  analysisStatusLabel,
  providerLabel,
} from "@/features/resume-analysis/format";
import {
  analysisContentSchema,
  type AnalysisFeedbackValues,
  type AnalysisRequestValues,
  type ResumeAnalysisContent,
  type SaveSuggestionValues,
  type SuggestionStateUpdateValues,
} from "@/features/resume-analysis/schemas";
import type {
  ResumeAnalysisDetail,
  ResumeAnalysisListItem,
  ResumeAnalysisList,
} from "@/features/resume-analysis/types";
import type { ResumeSectionContentInput } from "@/features/resume/schemas";
import type { ResumeSectionItem } from "@/features/resume/types";
import { formatDateTime } from "@/lib/date";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";
import { aiJsonInput, ensureAiInfrastructure } from "@/server/ai/infrastructure";
import { analyzeResume } from "@/server/resume-analysis/ai-gateway";
import { getResumeVersionDetail } from "@/server/resume/resume-service";
import { getTargetRoleDetail } from "@/server/profile/target-role-service";
import { getAccessibleWorkspaces } from "@/server/workspaces/workspace-service";

type ResumeScope = { id: string; tenantId: string };

function readContent(value: Prisma.JsonValue): ResumeAnalysisContent {
  const parsed = analysisContentSchema.safeParse(value);
  if (!parsed.success) throw new Error("Stored analysis content is invalid.");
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

async function requireArtifact(userId: string, resumeId: string, analysisId: string) {
  const scope = await requireResumeScope(userId, resumeId);
  if (!isUuid(analysisId)) throw new NotFoundError("Analysis not found.");

  const artifact = await prisma.aIArtifact.findFirst({
    where: {
      id: analysisId,
      userId,
      tenantId: scope.tenantId,
      type: AIArtifactType.RESUME_ANALYSIS,
      deletedAt: null,
      content: { path: ["target", "resumeId"], equals: scope.id },
    },
    include: {
      sources: { orderBy: { createdAt: "asc" } },
      feedback: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!artifact) throw new NotFoundError("Analysis not found.");
  return { artifact, scope };
}

function versionFingerprint(sections: ResumeSectionItem[]): string {
  const canonical = sections
    .map((section) => ({
      id: section.id,
      type: section.type,
      title: section.title,
      visible: section.visible,
      content: section.content,
    }))
    .sort((left, right) => left.id.localeCompare(right.id));
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

function analysisTitle(targetRoleTitle: string | undefined, hasJobDescription: boolean): string {
  if (targetRoleTitle) return `Analysis · ${targetRoleTitle}`.slice(0, 255);
  return hasJobDescription ? "Analysis · Job description" : "Resume analysis";
}

export async function requestAnalysis(
  userId: string,
  resumeId: string,
  input: AnalysisRequestValues,
  timeZone = "UTC",
): Promise<string> {
  const scope = await requireResumeScope(userId, resumeId);
  const detail = await getResumeVersionDetail(
    userId,
    resumeId,
    input.versionId,
    timeZone,
  );
  if (!detail) throw new NotFoundError("Resume version not found.");

  const targetRole = input.targetRoleId
    ? await getTargetRoleDetail(userId, input.targetRoleId, timeZone)
    : null;
  if (input.targetRoleId && !targetRole) throw new NotFoundError("Target role not found.");

  const result = await analyzeResume({
    resume: detail,
    targetRole,
    jobDescription: input.jobDescription ?? "",
    notes: input.notes ?? "",
    jobDescriptionSourceId: input.jobDescription ? randomUUID() : null,
  });

  const generatedAt = new Date();
  const content = analysisContentSchema.parse({
    ...result.payload,
    schemaVersion: "1",
    target: {
      resumeId: scope.id,
      versionId: input.versionId,
      ...(input.targetRoleId ? { targetRoleId: input.targetRoleId } : {}),
      ...(targetRole ? { targetRoleTitle: targetRole.title } : {}),
      jobDescriptionProvided: Boolean(input.jobDescription),
      ...(input.notes ? { notes: input.notes } : {}),
    },
    generatedAt: generatedAt.toISOString(),
    provider: result.provider,
    prompt: { key: ANALYSIS_PROMPT_KEY, version: ANALYSIS_PROMPT_VERSION },
    suggestionStates: {},
  });

  const { providerId, promptVersionId } = await ensureAiInfrastructure(result.provider, {
    key: ANALYSIS_PROMPT_KEY,
    version: ANALYSIS_PROMPT_VERSION,
    type: AIJobType.RESUME_ANALYSIS,
    name: "Resume analysis rules",
    description: "Evidence-first, provider-neutral resume analysis instructions.",
    systemPrompt: ANALYSIS_SYSTEM_PROMPT,
    userPromptTemplate: ANALYSIS_USER_PROMPT_TEMPLATE,
  });
  const inputJson = aiJsonInput({
    resumeId: scope.id,
    versionId: input.versionId,
    versionFingerprint: versionFingerprint(detail.sections),
    targetRoleId: input.targetRoleId ?? null,
    jobDescriptionLength: input.jobDescription?.length ?? 0,
    notesLength: input.notes?.length ?? 0,
    prompt: { key: ANALYSIS_PROMPT_KEY, version: ANALYSIS_PROMPT_VERSION },
  });

  return prisma.$transaction(async (tx) => {
    const backgroundJob = await tx.backgroundJob.create({
      data: {
        tenantId: scope.tenantId,
        userId,
        type: BackgroundJobType.AI_ANALYSIS,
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
        type: AIJobType.RESUME_ANALYSIS,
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
        type: AIArtifactType.RESUME_ANALYSIS,
        status: AIArtifactStatus.NEEDS_REVIEW,
        title: analysisTitle(targetRole?.title, Boolean(input.jobDescription)),
        content: aiJsonInput(content),
        contentText: content.summary.overview,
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

    await tx.aIUsageRecord.create({
      data: {
        tenantId: scope.tenantId,
        userId,
        jobId: job.id,
        feature: UsageFeature.AI_ANALYSIS,
        providerId,
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        costUsd: new Prisma.Decimal(0),
        occurredAt: generatedAt,
      },
    });

    return artifact.id;
  });
}

function mapListItem(
  artifact: {
    id: string;
    status: AIArtifactStatusValue;
    content: Prisma.JsonValue;
    createdAt: Date;
    updatedAt: Date;
  },
  timeZone: string,
): ResumeAnalysisListItem {
  const content = readContent(artifact.content);
  return {
    id: artifact.id,
    title: `Resume analysis · ${content.target.targetRoleTitle ?? "Job description"}`,
    versionId: content.target.versionId,
    statusLabel: analysisStatusLabel(artifact.status),
    headline: content.summary.headline,
    providerLabel: providerLabel(content),
    findingCount: content.findings.length,
    suggestionCount: content.suggestions.length,
    highPriorityCount: content.suggestions.filter(
      (suggestion) => suggestion.priority === "high",
    ).length,
    createdLabel: formatDateTime(artifact.createdAt, timeZone),
    updatedLabel: formatDateTime(artifact.updatedAt, timeZone),
    targetRoleTitle: content.target.targetRoleTitle ?? null,
    jobDescriptionProvided: content.target.jobDescriptionProvided,
  };
}

export async function listResumeAnalyses(
  userId: string,
  resumeId: string,
  timeZone = "UTC",
  versionId?: string,
): Promise<ResumeAnalysisList> {
  const scope = await requireResumeScope(userId, resumeId);
  const where: Prisma.AIArtifactWhereInput = {
    userId,
    tenantId: scope.tenantId,
    type: AIArtifactType.RESUME_ANALYSIS,
    deletedAt: null,
    ...(versionId && isUuid(versionId)
      ? { content: { path: ["target", "versionId"], equals: versionId } }
      : { content: { path: ["target", "resumeId"], equals: scope.id } }),
  };

  const rows = await prisma.aIArtifact.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true, content: true, createdAt: true, updatedAt: true },
  });

  return { items: rows.map((row) => mapListItem(row, timeZone)), total: rows.length };
}

export async function getResumeAnalysis(
  userId: string,
  resumeId: string,
  analysisId: string,
  timeZone = "UTC",
): Promise<ResumeAnalysisDetail | null> {
  const { artifact } = await requireArtifact(userId, resumeId, analysisId);
  const content = readContent(artifact.content);

  return {
    id: artifact.id,
    resumeId,
    versionId: content.target.versionId,
    title: `Resume analysis · ${content.target.targetRoleTitle ?? "Job description"}`,
    statusLabel: analysisStatusLabel(artifact.status),
    createdLabel: formatDateTime(artifact.createdAt, timeZone),
    updatedLabel: formatDateTime(artifact.updatedAt, timeZone),
    content,
    sources: artifact.sources.map((source) => ({
      id: source.sourceId,
      sourceType: source.sourceType,
      label: source.label ?? "",
      excerpt: source.excerpt ?? "",
    })),
    feedback: artifact.feedback.map((item) => ({
      id: item.id,
      type: item.type,
      rating: item.rating,
      comment: item.comment,
      createdLabel: formatDateTime(item.createdAt, timeZone),
    })),
  };
}

function feedbackTypeForStatus(
  status: SuggestionStateUpdateValues["status"],
): AIFeedbackType | null {
  if (status === "ACCEPTED") return AIFeedbackType.ACCEPT;
  if (status === "EDITED") return AIFeedbackType.EDIT;
  if (status === "IGNORED") return AIFeedbackType.REJECT;
  return null;
}

export async function setSuggestionState(
  userId: string,
  resumeId: string,
  analysisId: string,
  suggestionId: string,
  input: SuggestionStateUpdateValues,
  timeZone = "UTC",
): Promise<ResumeAnalysisDetail> {
  const { artifact } = await requireArtifact(userId, resumeId, analysisId);
  const content = readContent(artifact.content);
  if (!content.suggestions.some((suggestion) => suggestion.id === suggestionId)) {
    throw new NotFoundError("Suggestion not found.");
  }

  const updated: ResumeAnalysisContent = {
    ...content,
    suggestionStates: {
      ...content.suggestionStates,
      [suggestionId]: {
        status: input.status,
        ...(input.editedText ? { editedText: input.editedText } : {}),
        ...(input.note ? { note: input.note } : {}),
        updatedAt: new Date().toISOString(),
      },
    },
  };

  const feedbackType = feedbackTypeForStatus(input.status);
  await prisma.$transaction(async (tx) => {
    await tx.aIArtifact.update({
      where: { id: artifact.id },
      data: { content: aiJsonInput(updated) },
    });
    if (feedbackType) {
      await tx.aIFeedback.create({
        data: {
          artifactId: artifact.id,
          userId,
          type: feedbackType,
          ...(input.editedText ? { comment: input.editedText } : {}),
          ...(input.note ? { comment: input.note } : {}),
        },
      });
    }
  });

  const detail = await getResumeAnalysis(userId, resumeId, analysisId, timeZone);
  if (!detail) throw new NotFoundError("Analysis not found.");
  return detail;
}

function contentString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function applySuggestionText(
  section: ResumeSectionItem,
  text: string,
  originalText?: string,
): ResumeSectionContentInput {
  if (section.type === "SUMMARY" || section.type === "CUSTOM") {
    return { ...section.content, text };
  }

  if (section.type === "SKILLS") {
    const items = Array.isArray(section.content.items)
      ? [...(section.content.items as Array<Record<string, string | boolean>>)]
      : [];
    items.push({ name: text, category: "", level: "" });
    return { ...section.content, items };
  }

  if (section.type === "EXPERIENCE" || section.type === "PROJECTS") {
    const items = Array.isArray(section.content.items)
      ? (section.content.items as Array<Record<string, string | boolean>>).map((item) => ({
          ...item,
        }))
      : [];
    const first = items[0];
    if (!first) {
      throw new ValidationError([
        { field: "sectionId", message: "Add an entry to this section before saving a bullet." },
      ]);
    }
    const existing = contentString(first.bullets);
    const lines = existing.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const match = originalText?.trim();
    const replaceIndex = match ? lines.findIndex((line) => line === match) : -1;
    if (replaceIndex >= 0) lines[replaceIndex] = text;
    else lines.push(text);
    first.bullets = lines.join("\n");
    return { ...section.content, items };
  }

  throw new ValidationError([
    { field: "sectionId", message: "This section type cannot receive a saved suggestion." },
  ]);
}

export async function saveSuggestionToResume(
  userId: string,
  resumeId: string,
  analysisId: string,
  suggestionId: string,
  input: SaveSuggestionValues,
  timeZone = "UTC",
): Promise<ResumeAnalysisDetail> {
  const { artifact } = await requireArtifact(userId, resumeId, analysisId);
  const content = readContent(artifact.content);
  const suggestion = content.suggestions.find((item) => item.id === suggestionId);
  if (!suggestion) throw new NotFoundError("Suggestion not found.");

  const detail = await getResumeVersionDetail(
    userId,
    resumeId,
    content.target.versionId,
    timeZone,
  );
  if (!detail) throw new NotFoundError("Resume version not found.");
  if (!detail.canEdit) {
    throw new ConflictError("This version is locked. Duplicate it before saving suggestions.");
  }

  const section = detail.sections.find((item) => item.id === input.sectionId);
  if (!section) throw new NotFoundError("Resume section not found.");

  if (suggestion.targetField === "text" && !["SUMMARY", "CUSTOM"].includes(section.type)) {
    throw new ValidationError([
      { field: "sectionId", message: "Choose a text section for this suggestion." },
    ]);
  }
  if (suggestion.targetField === "skills" && section.type !== "SKILLS") {
    throw new ValidationError([
      { field: "sectionId", message: "Choose the skills section for this suggestion." },
    ]);
  }
  if (
    suggestion.targetField === "bullets" &&
    !["EXPERIENCE", "PROJECTS"].includes(section.type)
  ) {
    throw new ValidationError([
      { field: "sectionId", message: "Choose an experience or project section for this suggestion." },
    ]);
  }

  const text = (input.text?.trim() || suggestion.suggestedText?.trim() || "").slice(0, 4000);
  if (!text) {
    throw new ValidationError([
      { field: "text", message: "Enter the exact text you want to save." },
    ]);
  }
  if (suggestion.requiresVerification && !input.verified) {
    throw new ValidationError([
      {
        field: "verified",
        message: "Confirm that you checked this text against your own evidence.",
      },
    ]);
  }

  const savedAt = new Date();
  const updatedContent = applySuggestionText(section, text, suggestion.originalText);
  const nextAnalysis: ResumeAnalysisContent = {
    ...content,
    suggestionStates: {
      ...content.suggestionStates,
      [suggestionId]: {
        status: "SAVED",
        editedText: text,
        updatedAt: savedAt.toISOString(),
      },
    },
  };

  await prisma.$transaction(async (tx) => {
    await tx.resumeSection.update({
      where: { id: section.id },
      data: { content: aiJsonInput(updatedContent) },
    });
    await tx.resumeVersion.update({
      where: { id: detail.selectedVersion.id },
      data: { updatedAt: savedAt },
    });
    await tx.aIArtifact.update({
      where: { id: artifact.id },
      data: { content: aiJsonInput(nextAnalysis) },
    });
    await tx.aIFeedback.create({
      data: {
        artifactId: artifact.id,
        userId,
        type: AIFeedbackType.ACCEPT,
        comment: `Saved to resume section ${section.id}`,
      },
    });
  });

  const saved = await getResumeAnalysis(userId, resumeId, analysisId, timeZone);
  if (!saved) throw new NotFoundError("Analysis not found.");
  return saved;
}

export async function submitAnalysisFeedback(
  userId: string,
  resumeId: string,
  analysisId: string,
  input: AnalysisFeedbackValues,
  timeZone = "UTC",
): Promise<ResumeAnalysisDetail> {
  const { artifact } = await requireArtifact(userId, resumeId, analysisId);
  await prisma.aIFeedback.create({
    data: {
      artifactId: artifact.id,
      userId,
      type: AIFeedbackType.RATE,
      rating: input.rating,
      ...(input.comment ? { comment: input.comment } : {}),
    },
  });

  const detail = await getResumeAnalysis(userId, resumeId, analysisId, timeZone);
  if (!detail) throw new NotFoundError("Analysis not found.");
  return detail;
}
