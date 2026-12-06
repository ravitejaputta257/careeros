import { salaryDisplay } from "@/features/applications/format";
import type { CompletionItemId } from "@/features/profile/constants";
import { dateKey } from "@/lib/date";
import { humanizeEnum } from "@/lib/format";

export function privacyLabel(value: string): string {
  return humanizeEnum(value);
}

export function employmentTypeLabel(value: string): string {
  return humanizeEnum(value);
}

export function targetRoleSalaryLabel(
  min: string | null,
  max: string | null,
  currency: string,
): string | null {
  return salaryDisplay(min, max, currency);
}

export function dateInput(value: Date | null | undefined): string {
  return value ? dateKey(value) : "";
}

export function optionalDateLabel(value: Date | null | undefined): string {
  return value ? dateKey(value) : "Not set";
}

export function parseList(value: string, limit = 20): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of value.split(",")) {
    const trimmed = item.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length === limit) break;
  }

  return result;
}

export function joinList(values: string[] | null | undefined): string {
  return (values ?? []).join(", ");
}

export function completionMessage(percent: number): string {
  return percent === 100
    ? "All suggested profile areas are complete."
    : `${percent}% of suggested profile areas are complete.`;
}

export function completionHint(id: CompletionItemId): string {
  const hints: Record<CompletionItemId, string> = {
    basics: "Add a headline, summary, and location.",
    education: "Add at least one education entry.",
    experience: "Add at least one role or internship.",
    projects: "Add at least one project.",
    skills: "Add at least three skills.",
    links: "Add at least one professional link.",
    targetRoles: "Add at least one target role.",
  };

  return hints[id];
}
