import {
  COVER_LETTER_PROMPT_KEY,
  COVER_LETTER_PROMPT_VERSION,
  COVER_LETTER_SYSTEM_PROMPT,
  COVER_LETTER_USER_PROMPT_TEMPLATE,
} from "@/features/cover-letter/constants";
import {
  generateCoverLetterDeterministically,
  type CoverLetterInput,
} from "@/features/cover-letter/generator";
import {
  coverLetterPayloadSchema,
  type CoverLetterPayload,
} from "@/features/cover-letter/schemas";
import {
  DETERMINISTIC_PROVIDER_KEY,
  DETERMINISTIC_PROVIDER_NAME,
  HTTP_PROVIDER_KEY,
  HTTP_PROVIDER_NAME,
} from "@/features/resume-analysis/constants";
import { getServerEnv } from "@/lib/env";
import {
  parseModelContent,
  type AnalysisProviderMetadata,
} from "@/server/resume-analysis/ai-gateway";

export type CoverLetterProviderMetadata = AnalysisProviderMetadata;

export type CoverLetterGatewayResult = {
  payload: CoverLetterPayload;
  provider: CoverLetterProviderMetadata;
  usage: { inputTokens: number; outputTokens: number };
};

type HttpProviderResponse = {
  choices?: Array<{ message?: { content?: unknown } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

function deterministicResult(
  input: CoverLetterInput,
  fallbackReason?: string,
): CoverLetterGatewayResult {
  const payload = coverLetterPayloadSchema.parse(generateCoverLetterDeterministically(input));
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

function allowedSourceIds(input: CoverLetterInput): Set<string> {
  const ids = new Set<string>([
    input.resume.selectedVersion.id,
    ...input.resume.sections.filter((section) => section.visible).map((section) => section.id),
  ]);
  if (input.targetRole) {
    ids.add(input.targetRole.id);
    for (const skill of input.targetRole.skills) ids.add(skill.skillId);
  }
  if (input.application) ids.add(input.application.id);
  if (input.jobDescription && input.jobDescriptionSourceId) ids.add(input.jobDescriptionSourceId);
  if (input.notes && input.noteSourceId) ids.add(input.noteSourceId);
  return ids;
}

function sanitizePayload(payload: CoverLetterPayload, allowed: Set<string>): CoverLetterPayload {
  const cleanIds = (ids: string[]) => [...new Set(ids.filter((id) => allowed.has(id)))];
  return {
    ...payload,
    sources: payload.sources.filter((source) => allowed.has(source.id)),
    claims: payload.claims.map((claim) => ({ ...claim, sourceIds: cleanIds(claim.sourceIds) })),
    uncertainties: payload.uncertainties.map((item) => ({
      ...item,
      sourceIds: cleanIds(item.sourceIds),
    })),
  };
}

async function httpResult(input: CoverLetterInput): Promise<CoverLetterGatewayResult> {
  const env = getServerEnv();
  if (!env.AI_PROVIDER_BASE_URL || !env.AI_PROVIDER_API_KEY) {
    return deterministicResult(input, "HTTP provider configuration is incomplete.");
  }

  const userPayload = {
    schema: "CoverLetterPayload v1",
    instruction: COVER_LETTER_USER_PROMPT_TEMPLATE,
    promptVersion: `${COVER_LETTER_PROMPT_KEY}@${COVER_LETTER_PROMPT_VERSION}`,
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
      application: input.application,
      jobDescription: input.jobDescription,
      notes: input.notes,
      preferences: { tone: input.tone, length: input.length },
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
        { role: "system", content: COVER_LETTER_SYSTEM_PROMPT },
        { role: "user", content: JSON.stringify(userPayload) },
      ],
    }),
    signal: AbortSignal.timeout(env.AI_PROVIDER_TIMEOUT_MS),
  });

  if (!response.ok) throw new Error(`Provider returned HTTP ${response.status}`);

  const body = (await response.json()) as HttpProviderResponse;
  const parsed = coverLetterPayloadSchema.safeParse(
    parseModelContent(body.choices?.[0]?.message?.content),
  );
  if (!parsed.success) {
    throw new Error("Provider response did not match the cover letter schema");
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
      outputTokens: body.usage?.completion_tokens ?? Math.ceil(JSON.stringify(parsed.data).length / 4),
    },
  };
}

export async function generateCoverLetter(
  input: CoverLetterInput,
): Promise<CoverLetterGatewayResult> {
  const env = getServerEnv();
  if (env.AI_PROVIDER_MODE === "deterministic") return deterministicResult(input);

  try {
    return await httpResult(input);
  } catch (error) {
    if (process.env.NODE_ENV !== "test") {
      console.warn("[cover-letter] fallback to deterministic provider", {
        message: error instanceof Error ? error.message : "unknown error",
      });
    }
    return deterministicResult(
      input,
      "The configured provider was unavailable; deterministic generation was used.",
    );
  }
}
