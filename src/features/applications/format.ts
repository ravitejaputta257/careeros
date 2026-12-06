import type { BadgeProps } from "@/components/ui/badge";
import type { ApplicationStageValue } from "@/features/applications/constants";
import type { ApplicationListQuery } from "@/features/applications/types";
import { dateKey } from "@/lib/date";
import { humanizeEnum } from "@/lib/format";

type BadgeVariant = NonNullable<BadgeProps["variant"]>;

const stageVariants: Record<ApplicationStageValue, BadgeVariant> = {
  SAVED: "secondary",
  APPLIED: "default",
  SCREENING: "default",
  ASSESSMENT: "warning",
  INTERVIEW: "warning",
  OFFER: "success",
  REJECTED: "destructive",
  WITHDRAWN: "outline",
  CLOSED: "outline",
};

export function stageLabel(stage: string): string {
  return humanizeEnum(stage);
}

export function sourceLabel(source: string): string {
  return humanizeEnum(source);
}

export function eventLabel(type: string): string {
  return humanizeEnum(type);
}

export function stageBadgeVariant(stage: string): BadgeVariant {
  return stageVariants[stage as ApplicationStageValue] ?? "secondary";
}

export function appliedAtInput(value: Date | null): string {
  return value ? dateKey(value) : "";
}

export function salaryDisplay(
  min: string | null,
  max: string | null,
  currency: string,
): string | null {
  if (!min && !max) return null;

  const format = (value: string) => {
    const amount = Number(value);
    try {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
    }
  };

  if (min && max) return `${format(min)} – ${format(max)}`;
  return format((min ?? max) as string);
}

export function applicationHref(
  query: ApplicationListQuery,
  overrides: Partial<ApplicationListQuery> = {},
): string {
  const next = { ...query, ...overrides };
  const params = new URLSearchParams();

  if (next.q) params.set("q", next.q);
  if (next.stage !== "ALL") params.set("stage", next.stage);
  if (next.view !== "active") params.set("view", next.view);
  if (next.sort !== "updated") params.set("sort", next.sort);
  if (next.order !== "desc") params.set("order", next.order);
  if (next.page !== 1) params.set("page", String(next.page));

  const search = params.toString();
  return `/applications${search ? `?${search}` : ""}`;
}
