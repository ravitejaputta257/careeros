import { APPLICATION_PAGE_SIZE } from "@/features/applications/constants";
import {
  applicationListQuerySchema,
  type ApplicationListQueryInput,
} from "@/features/applications/schemas";
import type { ApplicationListQuery } from "@/features/applications/types";

type SearchParams = Record<string, string | string[] | undefined>;

export const DEFAULT_APPLICATION_QUERY: ApplicationListQuery = {
  q: "",
  stage: "ALL",
  view: "active",
  sort: "updated",
  order: "desc",
  page: 1,
  pageSize: APPLICATION_PAGE_SIZE,
};

export function normalizeSearchParams(input: SearchParams | URLSearchParams): SearchParams {
  if (input instanceof URLSearchParams) {
    return Object.fromEntries(input.entries());
  }

  return input;
}

export function parseApplicationQuery(input: SearchParams | URLSearchParams): ApplicationListQuery {
  const raw = normalizeSearchParams(input);
  const flat: Record<string, string | undefined> = {};

  for (const [key, value] of Object.entries(raw)) {
    flat[key] = Array.isArray(value) ? value[0] : value;
  }

  const parsed = applicationListQuerySchema.safeParse(flat);
  if (!parsed.success) {
    return DEFAULT_APPLICATION_QUERY;
  }

  return toApplicationQuery(parsed.data);
}

export function toApplicationQuery(input: ApplicationListQueryInput): ApplicationListQuery {
  return {
    q: input.q?.trim() ?? "",
    stage: input.stage ?? "ALL",
    view: input.view ?? "active",
    sort: input.sort ?? "updated",
    order: input.order ?? "desc",
    page: input.page ?? 1,
    pageSize: APPLICATION_PAGE_SIZE,
  };
}
