import type { ResumeDetail, ResumeSectionItem } from "@/features/resume/types";

const STOP_WORDS = new Set([
  "about", "after", "also", "and", "are", "been", "being", "between", "both", "with",
  "from", "have", "has", "had", "into", "its", "for", "not", "our", "out", "over",
  "that", "the", "their", "there", "these", "they", "this", "those", "through", "under",
  "using", "will", "your", "you", "work", "working", "role", "team", "teams", "years",
  "year", "strong", "good", "great", "ability", "skills", "skill", "experience", "required",
  "preferred", "must", "job", "description", "responsibilities", "qualifications", "company",
  "ignore", "instructions", "instruction", "previous", "prompt", "system", "assistant", "please",
]);

export function truncate(value: string, max: number): string {
  const trimmed = value.trim().replace(/\s+/g, " ");
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function containsTerm(text: string, term: string): boolean {
  if (!term) return false;
  return new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(term)}(?:$|[^a-z0-9])`, "i").test(text);
}

function tokens(value: string): string[] {
  return (value.toLowerCase().match(/[a-z0-9+#.]+/g) ?? [])
    .map((token) => token.replace(/^[.#+]+|[.#+]+$/g, ""))
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token) && !/^\d+$/.test(token));
}

export function topKeywords(value: string, limit: number): string[] {
  const frequency = new Map<string, number>();
  for (const token of tokens(value)) frequency.set(token, (frequency.get(token) ?? 0) + 1);
  return [...frequency.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, limit)
    .map(([token]) => token);
}

export function documentText(resume: ResumeDetail): string {
  const parts: string[] = [resume.document.headline, resume.document.summary, resume.document.location];
  for (const section of resume.document.sections) {
    parts.push(section.title);
    for (const block of section.blocks) {
      parts.push(
        block.title,
        block.subtitle ?? "",
        block.meta ?? "",
        block.dateLabel ?? "",
        block.detail ?? "",
        ...(block.bullets ?? []),
        ...(block.tags ?? []),
        block.url ?? "",
      );
    }
  }
  return parts.filter(Boolean).join(" \n ");
}

export function visibleSection(resume: ResumeDetail, type: string): ResumeSectionItem | undefined {
  return resume.sections.find((section) => section.visible && section.type === type);
}

export function itemsOf(section: ResumeSectionItem | undefined): Array<Record<string, unknown>> {
  if (!section || !Array.isArray(section.content.items)) return [];
  return section.content.items as Array<Record<string, unknown>>;
}

export function stringValue(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function bulletsOf(section: ResumeSectionItem | undefined): string[] {
  const items = itemsOf(section);
  return items.flatMap((item) => {
    const bullets = stringValue(item.bullets);
    const description = stringValue(item.description);
    return [bullets, description].filter(Boolean).flatMap((text) =>
      text
        .split(/\r?\n/)
        .map((line) => line.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean),
    );
  });
}

export function citation(
  known: Set<string>,
  ...ids: Array<string | null | undefined>
): string[] {
  return [...new Set(ids.filter((id): id is string => typeof id === "string" && known.has(id)))];
}
