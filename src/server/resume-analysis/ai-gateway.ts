import {
  ANALYSIS_PROMPT_KEY,
  ANALYSIS_PROMPT_VERSION,
  ANALYSIS_SYSTEM_PROMPT,
  ANALYSIS_USER_PROMPT_TEMPLATE,
  DETERMINISTIC_PROVIDER_KEY,
  DETERMINISTIC_PROVIDER_NAME,
  HTTP_PROVIDER_KEY,
  HTTP_PROVIDER_NAME,
} from "@/features/resume-analysis/constants";
import { analyzeResumeDeterministically, type AnalysisInput } from "@/features/resume-analysis/analyzer";
import {
  analysisPayloadSchema,
  type AnalysisPayload,
} from "@/features/resume-analysis/schemas";
import { getServerEnv } from "@/lib/env";
import type { AiProviderMetadata } from "@/server/ai/infrastructure";

export type AnalysisProviderMetadata = AiProviderMetadata;

export type AnalysisGatewayResult = {
  payload: AnalysisPayload;
  provider: AnalysisProviderMetadata;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
};

type HttpProviderResponse = {
  choices?: Array<{ message?: { content?: unknown } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

function deterministicResult(input: AnalysisInput, fallbackReason?: string): AnalysisGatewayResult {
  const payload = analysisPayloadSchema.parse(analyzeResumeDeterministically(input));
  return {
    payload,
    provider: {
      key: DETERMINISTIC_PROVIDER_KEY,
      name: DETERMINISTIC_PROVIDER_NAME,
      model: DETERMINISTIC_PROVIDER_KEY,
      mode: "deterministic",
      ...(fallbackReason ? { fallbackReason: fallbackReason.slice(0, 500) } : {}),
    },
    usage: {
      inputTokens: Math.ceil(JSON.stringify(input).length / 4),
      outputTokens: Math.ceil(JSON.stringify(payload).length / 4),
    },
  };
}

function allowedSourceIds(input: AnalysisInput): Set<string> {
  const ids = new Set<string>([
    input.resume.selectedVersion.id,
    ...input.resume.sections.filter((section) => section.visible).map((section) => section.id),
  ]);
  if (input.targetRole) {
    ids.add(input.targetRole.id);
    for (const skill of input.targetRole.skills) ids.add(skill.skillId);
  }
  if (input.jobDescriptionSourceId) ids.add(input.jobDescriptionSourceId);
  return ids;
}

function sanitizePayload(payload: AnalysisPayload, allowed: Set<string>): AnalysisPayload {
  const cleanIds = (ids: string[]) => [...new Set(ids.filter((id) => allowed.has(id)))];
  return {
    ...payload,
    sources: payload.sources.filter((source) => allowed.has(source.id)),
    scores: payload.scores.map((score) => ({ ...score, sourceIds: cleanIds(score.sourceIds) })),
    findings: payload.findings.map((finding) => ({
      ...finding,
      sourceIds: cleanIds(finding.sourceIds),
    })),
    suggestions: payload.suggestions.map((suggestion) => ({
      ...suggestion,
      sourceIds: cleanIds(suggestion.sourceIds),
    })),
    uncertainties: payload.uncertainties.map((uncertainty) => ({
      ...uncertainty,
      sourceIds: cleanIds(uncertainty.sourceIds),
    })),
  };
}

export function parseModelContent(content: unknown): unknown {
  if (typeof content === "string") {
    const fenced = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    try {
      return JSON.parse(fenced?.[1] ?? content);
    } catch {
      return null;
    }
  }
  return content ?? null;
}

async function httpResult(input: AnalysisInput): Promise<AnalysisGatewayResult> {
  const env = getServerEnv();
  if (!env.AI_PROVIDER_BASE_URL || !env.AI_PROVIDER_API_KEY) {
    return deterministicResult(input, "HTTP provider configuration is incomplete.");
  }

  const systemPrompt = ANALYSIS_SYSTEM_PROMPT;

  const userPayload = {
    schema: "ResumeAnalysisPayload v1",
    instruction: ANALYSIS_USER_PROMPT_TEMPLATE,
    promptVersion: `${ANALYSIS_PROMPT_KEY}@${ANALYSIS_PROMPT_VERSION}`,
    sourceFacts: {
      resume: input.resume.document,
      sections: input.resume.sections
        .filter((section) => section.visible)
        .map((section) => ({
          id: section.id,
          title: section.title,
          type: section.type,
          content: section.content,
        })),
      targetRole: input.targetRole,
      jobDescription: input.jobDescription,
      notes: input.notes,
      sources: input.resume.selectedVersion.id,
    },
  };

  const response = await fetch(env.AI_PROVIDER_BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.AI_PROVIDER_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.AI_PROVIDER_MODEL,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(userPayload) },
      ],
    }),
    signal: AbortSignal.timeout(env.AI_PROVIDER_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Provider returned HTTP ${response.status}`);
  }

  const body = (await response.json()) as HttpProviderResponse;
  const content = body.choices?.[0]?.message?.content;
  const parsed = analysisPayloadSchema.safeParse(parseModelContent(content));
  if (!parsed.success) {
    throw new Error("Provider response did not match the analysis schema");
  }

  return {
    payload: sanitizePayload(parsed.data, allowedSourceIds(input)),
    provider: {
      key: HTTP_PROVIDER_KEY,
      name: HTTP_PROVIDER_NAME,
      model: env.AI_PROVIDER_MODEL,
      mode: "http",
    },
    usage: {
      inputTokens: body.usage?.prompt_tokens ?? Math.ceil(JSON.stringify(userPayload).length / 4),
      outputTokens:
        body.usage?.completion_tokens ?? Math.ceil(JSON.stringify(parsed.data).length / 4),
    },
  };
}

export async function analyzeResume(input: AnalysisInput): Promise<AnalysisGatewayResult> {
  const env = getServerEnv();
  if (env.AI_PROVIDER_MODE === "deterministic") return deterministicResult(input);

  try {
    return await httpResult(input);
  } catch (error) {
    if (process.env.NODE_ENV !== "test") {
      console.warn("[resume-analysis] fallback to deterministic provider", {
        message: error instanceof Error ? error.message : "unknown error",
      });
    }
    return deterministicResult(input, "The configured provider was unavailable; deterministic analysis was used.");
  }
}
