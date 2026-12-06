import { AIJobType, Prisma, PromptTemplateStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type AiProviderMetadata = {
  key: string;
  name: string;
  model: string;
  mode: "deterministic" | "http";
  fallbackReason?: string;
};

export type AiPromptDefinition = {
  key: string;
  version: number;
  type: AIJobType;
  name: string;
  description: string;
  systemPrompt: string;
  userPromptTemplate: string;
};

export function aiJsonInput(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

async function ensureProvider(provider: AiProviderMetadata): Promise<string> {
  const config = aiJsonInput({
    mode: provider.mode,
    usesExternalData: provider.mode === "http",
    usedForModelTraining: false,
  });

  const record = await prisma.aIProvider.upsert({
    where: { key: provider.key },
    create: {
      key: provider.key,
      name: provider.name,
      model: provider.model,
      status: "ACTIVE",
      config,
      costPerInputTokenUsd: new Prisma.Decimal(0),
      costPerOutputTokenUsd: new Prisma.Decimal(0),
    },
    update: {
      name: provider.name,
      model: provider.model,
      status: "ACTIVE",
      config,
    },
    select: { id: true },
  });
  return record.id;
}

export async function ensureAiInfrastructure(
  provider: AiProviderMetadata,
  prompt: AiPromptDefinition,
): Promise<{ providerId: string; promptVersionId: string }> {
  const providerId = await ensureProvider(provider);
  const template = await prisma.promptTemplate.upsert({
    where: { key: prompt.key },
    create: {
      key: prompt.key,
      name: prompt.name,
      type: prompt.type,
      status: PromptTemplateStatus.ACTIVE,
      description: prompt.description,
    },
    update: {
      name: prompt.name,
      type: prompt.type,
      status: PromptTemplateStatus.ACTIVE,
      description: prompt.description,
    },
    select: { id: true },
  });

  const existing = await prisma.promptVersion.findFirst({
    where: { templateId: template.id, version: prompt.version },
    select: { id: true },
  });

  let promptVersionId: string;
  if (existing) {
    await prisma.$transaction(async (tx) => {
      await tx.promptVersion.updateMany({
        where: { templateId: template.id, id: { not: existing.id }, isActive: true },
        data: { isActive: false },
      });
      await tx.promptVersion.update({
        where: { id: existing.id },
        data: {
          systemPrompt: prompt.systemPrompt,
          userPromptTemplate: prompt.userPromptTemplate,
          modelParameters: aiJsonInput({ temperature: 0 }),
          isActive: true,
        },
      });
    });
    promptVersionId = existing.id;
  } else {
    await prisma.promptVersion.updateMany({
      where: { templateId: template.id, isActive: true },
      data: { isActive: false },
    });
    const created = await prisma.promptVersion.create({
      data: {
        templateId: template.id,
        version: prompt.version,
        systemPrompt: prompt.systemPrompt,
        userPromptTemplate: prompt.userPromptTemplate,
        modelParameters: aiJsonInput({ temperature: 0 }),
        isActive: true,
      },
      select: { id: true },
    });
    promptVersionId = created.id;
  }

  return { providerId, promptVersionId };
}
