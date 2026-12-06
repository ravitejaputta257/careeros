import {
  IMPORT_DRAFT_STATUS_LABELS,
  IMPORT_EXCERPT_LENGTH,
  IMPORT_SOURCE_TYPE_LABEL,
  type ImportDraftStatusValue,
} from "@/features/imports/constants";

export function importStatusLabel(status: string): string {
  return IMPORT_DRAFT_STATUS_LABELS[status as ImportDraftStatusValue] ?? status;
}

export function importSourceTypeLabel(): string {
  return IMPORT_SOURCE_TYPE_LABEL;
}

export function importExcerpt(text: string, max = IMPORT_EXCERPT_LENGTH): string {
  const collapsed = text.replace(/\s+/g, " ").trim();
  if (collapsed.length <= max) return collapsed;
  return `${collapsed.slice(0, max - 1)}…`;
}

export function importDisplayTitle(
  titleHint: string | null,
  companyHint: string | null,
): string {
  const title = titleHint?.trim() || null;
  const company = companyHint?.trim() || null;

  if (title && company) return `${company} — ${title}`.slice(0, 255);
  if (title) return title;
  if (company) return `${company} — Job description`;
  return "Pasted job description";
}
