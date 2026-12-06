import {
  RESUME_SECTION_LABELS,
  RESUME_VERSION_STATUS_LABELS,
  RESUME_VERSION_STATUS_VARIANTS,
  type ResumeSectionTypeValue,
  type ResumeVersionStatusValue,
} from "@/features/resume/constants";

export function sectionLabel(type: ResumeSectionTypeValue): string {
  return RESUME_SECTION_LABELS[type];
}

export function versionStatusLabel(status: ResumeVersionStatusValue): string {
  return RESUME_VERSION_STATUS_LABELS[status];
}

export function versionStatusVariant(
  status: ResumeVersionStatusValue,
): "default" | "success" | "warning" | "outline" {
  return RESUME_VERSION_STATUS_VARIANTS[status];
}

export function splitLines(value: unknown): string[] {
  if (typeof value !== "string") return [];
  return value
    .split("\n")
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

export function splitList(value: unknown): string[] {
  if (typeof value !== "string") return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function textValue(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function boolValue(value: unknown): boolean {
  return value === true;
}

export function dateRange(start: unknown, end: unknown, current: unknown): string {
  const from = textValue(start);
  const to = current === true ? "Present" : textValue(end);
  if (from && to) return `${from} — ${to}`;
  return from || to || "";
}

export function truncate(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max).trimEnd()}…`;
}
