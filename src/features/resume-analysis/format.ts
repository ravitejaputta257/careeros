import type { AIArtifactStatus } from "@prisma/client";
import { SUGGESTION_STATUS_LABELS, SUGGESTION_STATUS_VARIANTS } from "@/features/resume-analysis/constants";
import type { SuggestionStatus } from "@/features/resume-analysis/constants";

export function analysisStatusLabel(status: AIArtifactStatus): string {
  switch (status) {
    case "READY":
      return "Ready";
    case "NEEDS_REVIEW":
      return "Needs review";
    case "ACCEPTED":
      return "Accepted";
    case "REJECTED":
      return "Rejected";
    case "EXPIRED":
      return "Expired";
    case "FAILED":
      return "Failed";
    default:
      return "Draft";
  }
}

export function suggestionStatusLabel(status: SuggestionStatus): string {
  return SUGGESTION_STATUS_LABELS[status];
}

export function suggestionStatusVariant(status: SuggestionStatus) {
  return SUGGESTION_STATUS_VARIANTS[status];
}

export function providerLabel(content: {
  provider: { name: string; model: string; mode: "deterministic" | "http" };
}): string {
  const mode = content.provider.mode === "deterministic" ? "local rules" : "configured provider";
  return `${content.provider.name} · ${mode}`;
}
