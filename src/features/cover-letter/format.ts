import {
  COVER_LETTER_LENGTH_LABELS,
  COVER_LETTER_STATUS_LABELS,
  COVER_LETTER_STATUS_VARIANTS,
  COVER_LETTER_TONE_LABELS,
  type CoverLetterBadgeVariant,
  type CoverLetterLengthValue,
  type CoverLetterStatusValue,
  type CoverLetterToneValue,
} from "@/features/cover-letter/constants";
import type { CoverLetterContent } from "@/features/cover-letter/schemas";
import { humanizeEnum } from "@/lib/format";

export function coverLetterStatusLabel(status: string): string {
  return status in COVER_LETTER_STATUS_LABELS
    ? COVER_LETTER_STATUS_LABELS[status as CoverLetterStatusValue]
    : humanizeEnum(status);
}

export function coverLetterStatusVariant(status: string): CoverLetterBadgeVariant {
  return status in COVER_LETTER_STATUS_VARIANTS
    ? COVER_LETTER_STATUS_VARIANTS[status as CoverLetterStatusValue]
    : "outline";
}

export function coverLetterToneLabel(tone: string): string {
  return tone in COVER_LETTER_TONE_LABELS
    ? COVER_LETTER_TONE_LABELS[tone as CoverLetterToneValue]
    : humanizeEnum(tone);
}

export function coverLetterLengthLabel(length: string): string {
  return length in COVER_LETTER_LENGTH_LABELS
    ? COVER_LETTER_LENGTH_LABELS[length as CoverLetterLengthValue]
    : humanizeEnum(length);
}

export function providerLabel(content: Pick<CoverLetterContent, "provider">): string {
  return content.provider.fallbackReason ? `${content.provider.name} · fallback` : content.provider.name;
}
