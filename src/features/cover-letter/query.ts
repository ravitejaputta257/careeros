import {
  COVER_LETTER_STATUSES,
  type CoverLetterStatusValue,
} from "@/features/cover-letter/constants";
import {
  coverLetterListQuerySchema,
  type CoverLetterListQueryValues,
} from "@/features/cover-letter/schemas";

type RawQuery = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function status(value: string | undefined): CoverLetterStatusValue | "ALL" {
  if (!value) return "ALL";
  return COVER_LETTER_STATUSES.includes(value as CoverLetterStatusValue)
    ? (value as CoverLetterStatusValue)
    : "ALL";
}

export function parseCoverLetterQuery(query: RawQuery): CoverLetterListQueryValues {
  const parsed = coverLetterListQuerySchema.parse({
    q: first(query.q) ?? "",
    status: status(first(query.status)),
    page: first(query.page) ? Number(first(query.page)) : 1,
    pageSize: 10,
  });
  return parsed;
}

export function coverLetterQueryHref(
  query: CoverLetterListQueryValues,
  patch: Partial<CoverLetterListQueryValues> = {},
): string {
  const next = { ...query, ...patch };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.status !== "ALL") params.set("status", next.status);
  if (next.page !== 1) params.set("page", String(next.page));
  const search = params.toString();
  return search ? `/cover-letters?${search}` : "/cover-letters";
}
