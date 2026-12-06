import {
  DEFAULT_RESUME_PAGE_SIZE,
  RESUME_ORDERS,
  RESUME_SORTS,
  type ResumeOrderValue,
  type ResumeSortValue,
} from "@/features/resume/constants";
import type { ResumeListQueryInput } from "@/features/resume/schemas";
import type { ResumeListQuery } from "@/features/resume/types";

type RawQuery = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function toResumeQuery(input: ResumeListQueryInput): ResumeListQuery {
  const sort = RESUME_SORTS.includes(input.sort as ResumeSortValue)
    ? (input.sort as ResumeSortValue)
    : "updated";
  const order = RESUME_ORDERS.includes(input.order as ResumeOrderValue)
    ? (input.order as ResumeOrderValue)
    : "desc";

  return {
    q: input.q ?? "",
    sort,
    order,
    page: input.page ?? 1,
    pageSize: DEFAULT_RESUME_PAGE_SIZE,
  };
}

export function parseResumeQuery(query: RawQuery): ResumeListQuery {
  return toResumeQuery({
    q: first(query.q),
    sort: first(query.sort) as ResumeSortValue | undefined,
    order: first(query.order) as ResumeOrderValue | undefined,
    page: first(query.page) ? Number(first(query.page)) : undefined,
  });
}

export function resumeQueryHref(
  query: ResumeListQuery,
  patch: Partial<ResumeListQuery> = {},
): string {
  const next = { ...query, ...patch };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.sort !== "updated") params.set("sort", next.sort);
  if (next.order !== "desc") params.set("order", next.order);
  if (next.page !== 1) params.set("page", String(next.page));
  const search = params.toString();
  return search ? `/resumes?${search}` : "/resumes";
}
