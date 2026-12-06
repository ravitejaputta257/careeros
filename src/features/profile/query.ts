import {
  TARGET_ROLE_ACTIVE_FILTERS,
  TARGET_ROLE_ORDERS,
  TARGET_ROLE_PAGE_SIZE,
  TARGET_ROLE_SORTS,
} from "@/features/profile/constants";
import type { TargetRoleListQueryInput } from "@/features/profile/schemas";
import type { TargetRoleListQuery } from "@/features/profile/types";

export const DEFAULT_TARGET_ROLE_QUERY: TargetRoleListQuery = {
  q: "",
  active: "all",
  sort: "updated",
  order: "desc",
  page: 1,
  pageSize: TARGET_ROLE_PAGE_SIZE,
};

export function normalizeSearchParams(
  value: URLSearchParams | Record<string, string | string[] | undefined>,
): Record<string, string> {
  const entries = value instanceof URLSearchParams ? value.entries() : Object.entries(value);
  const normalized: Record<string, string> = {};

  for (const [key, raw] of entries) {
    const item = Array.isArray(raw) ? raw[0] : raw;
    if (typeof item === "string" && item.length > 0) normalized[key] = item;
  }

  return normalized;
}

export function toTargetRoleQuery(input: Partial<TargetRoleListQueryInput>): TargetRoleListQuery {
  return {
    q: input.q?.trim() ?? DEFAULT_TARGET_ROLE_QUERY.q,
    active: input.active ?? DEFAULT_TARGET_ROLE_QUERY.active,
    sort: input.sort ?? DEFAULT_TARGET_ROLE_QUERY.sort,
    order: input.order ?? DEFAULT_TARGET_ROLE_QUERY.order,
    page: input.page ?? DEFAULT_TARGET_ROLE_QUERY.page,
    pageSize: TARGET_ROLE_PAGE_SIZE,
  };
}

export function parseTargetRoleQuery(
  value: URLSearchParams | Record<string, string | string[] | undefined>,
): TargetRoleListQuery {
  return toTargetRoleQuery(normalizeSearchParams(value));
}

export function targetRoleHref(
  query: TargetRoleListQuery,
  overrides: Partial<TargetRoleListQuery> = {},
): string {
  const next = { ...query, ...overrides };
  const params = new URLSearchParams();

  if (next.q) params.set("q", next.q);
  if (next.active !== "all") params.set("active", next.active);
  if (next.sort !== "updated") params.set("sort", next.sort);
  if (next.order !== "desc") params.set("order", next.order);
  if (next.page !== 1) params.set("page", String(next.page));

  const search = params.toString();
  return `/target-roles${search ? `?${search}` : ""}`;
}

export function isTargetRoleActiveFilter(value: string): value is (typeof TARGET_ROLE_ACTIVE_FILTERS)[number] {
  return TARGET_ROLE_ACTIVE_FILTERS.includes(value as (typeof TARGET_ROLE_ACTIVE_FILTERS)[number]);
}

export function isTargetRoleSort(value: string): value is (typeof TARGET_ROLE_SORTS)[number] {
  return TARGET_ROLE_SORTS.includes(value as (typeof TARGET_ROLE_SORTS)[number]);
}

export function isTargetRoleOrder(value: string): value is (typeof TARGET_ROLE_ORDERS)[number] {
  return TARGET_ROLE_ORDERS.includes(value as (typeof TARGET_ROLE_ORDERS)[number]);
}
