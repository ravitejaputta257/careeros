import { createHash } from "node:crypto";
import type { ResumeSectionTypeValue } from "@/features/resume/constants";
import type { ResumeSectionContentInput } from "@/features/resume/schemas";

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right));
    return Object.fromEntries(entries.map(([key, item]) => [key, canonical(item)]));
  }
  return value;
}

export function resumeContentFingerprint(
  content: ResumeSectionContentInput,
  type: ResumeSectionTypeValue,
): string {
  const { source: _source, ...body } = content;
  return createHash("sha256")
    .update(JSON.stringify({ type, body: canonical(body) }))
    .digest("hex");
}
