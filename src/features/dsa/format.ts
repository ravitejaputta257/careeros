import {
  DSA_DIFFICULTY_LABELS,
  DSA_DIFFICULTY_VARIANTS,
  DSA_PLATFORM_LABELS,
  DSA_REVISION_STATUS_LABELS,
  DSA_REVISION_STATUS_VARIANTS,
  DSA_STATUS_LABELS,
  DSA_STATUS_VARIANTS,
} from "@/features/dsa/constants";
import type {
  DsaDifficultyValue,
  DsaPlatformValue,
  DsaRevisionStatusValue,
  DsaStatusValue,
} from "@/features/dsa/constants";
import {
  dsaNotesEnvelopeSchema,
  type DsaNotesEnvelope,
} from "@/features/dsa/schemas";
import { formatDateOnly } from "@/lib/date";
import { humanizeEnum } from "@/lib/format";
import type { DsaBadgeVariant } from "@/features/dsa/types";

export function dsaPlatformLabel(platform: string): string {
  return platform in DSA_PLATFORM_LABELS
    ? DSA_PLATFORM_LABELS[platform as DsaPlatformValue]
    : humanizeEnum(platform);
}

export function dsaDifficultyLabel(difficulty: string): string {
  return difficulty in DSA_DIFFICULTY_LABELS
    ? DSA_DIFFICULTY_LABELS[difficulty as DsaDifficultyValue]
    : humanizeEnum(difficulty);
}

export function dsaDifficultyVariant(difficulty: string): DsaBadgeVariant {
  return difficulty in DSA_DIFFICULTY_VARIANTS
    ? DSA_DIFFICULTY_VARIANTS[difficulty as DsaDifficultyValue]
    : "outline";
}

export function dsaStatusLabel(status: string): string {
  return status in DSA_STATUS_LABELS
    ? DSA_STATUS_LABELS[status as DsaStatusValue]
    : humanizeEnum(status);
}

export function dsaStatusVariant(status: string): DsaBadgeVariant {
  return status in DSA_STATUS_VARIANTS
    ? DSA_STATUS_VARIANTS[status as DsaStatusValue]
    : "outline";
}

export function dsaRevisionStatusLabel(status: string): string {
  return status in DSA_REVISION_STATUS_LABELS
    ? DSA_REVISION_STATUS_LABELS[status as DsaRevisionStatusValue]
    : humanizeEnum(status);
}

export function dsaRevisionStatusVariant(status: string): DsaBadgeVariant {
  return status in DSA_REVISION_STATUS_VARIANTS
    ? DSA_REVISION_STATUS_VARIANTS[status as DsaRevisionStatusValue]
    : "outline";
}

export function parseDsaNotes(raw: string | null | undefined): DsaNotesEnvelope {
  if (!raw) {
    return { schemaVersion: "1", notes: "", hint: "", savedAt: undefined };
  }

  try {
    const parsed = dsaNotesEnvelopeSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Fall through to the readable legacy text case below.
  }

  return { schemaVersion: "1", notes: raw, hint: "", savedAt: undefined };
}

export function formatOptionalDateOnly(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return formatDateOnly(value);
}
