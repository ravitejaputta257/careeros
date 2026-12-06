import {
  SEARCH_PAGE_SIZE,
  type SearchFilterValue,
} from "@/features/search/constants";
import {
  globalSearchQuerySchema,
  type GlobalSearchQueryInput,
} from "@/features/search/schemas";
import type { GlobalSearchQuery } from "@/features/search/types";

type RawQuery = Record<string, string | string[] | undefined>;

export const DEFAULT_GLOBAL_SEARCH_QUERY: GlobalSearchQuery = {
  q: "",
  type: "ALL",
  page: 1,
  pageSize: SEARCH_PAGE_SIZE,
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function normalizeSearchQuery(input: RawQuery | URLSearchParams): RawQuery {
  if (input instanceof URLSearchParams) {
    return Object.fromEntries(input.entries());
  }
  return input;
}

export function toGlobalSearchQuery(input: GlobalSearchQueryInput): GlobalSearchQuery {
  return {
    q: input.q,
    type: input.type ?? "ALL",
    page: input.page ?? 1,
    pageSize: SEARCH_PAGE_SIZE,
  };
}

export function parseGlobalSearchQuery(
  input: RawQuery | URLSearchParams,
): { query: GlobalSearchQuery; invalid: boolean } {
  const raw = normalizeSearchQuery(input);
  const parsed = globalSearchQuerySchema.safeParse({
    q: first(raw.q),
    type: first(raw.type),
    page: first(raw.page) ? Number(first(raw.page)) : undefined,
  });

  if (!parsed.success) {
    return { query: DEFAULT_GLOBAL_SEARCH_QUERY, invalid: true };
  }

  return { query: toGlobalSearchQuery(parsed.data), invalid: false };
}

export function searchQueryHref(
  query: GlobalSearchQuery,
  patch: Partial<GlobalSearchQuery> = {},
): string {
  const next = { ...query, ...patch };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.type !== "ALL") params.set("type", next.type as SearchFilterValue);
  if (next.page !== 1) params.set("page", String(next.page));

  const search = params.toString();
  return search ? `/search?${search}` : "/search";
}
