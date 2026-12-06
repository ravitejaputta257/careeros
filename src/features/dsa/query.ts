import { isDsaDifficulty, isDsaPlatform, isDsaStatus } from "@/features/dsa/schemas";
import {
  dsaProblemListQuerySchema,
  dsaRevisionListQuerySchema,
  type DsaProblemListQueryValues,
  type DsaRevisionListQueryValues,
} from "@/features/dsa/schemas";

type RawQuery = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseDsaProblemQuery(query: RawQuery): DsaProblemListQueryValues {
  return dsaProblemListQuerySchema.parse({
    q: first(query.q) ?? "",
    platform: first(query.platform) ?? "ALL",
    difficulty: first(query.difficulty) ?? "ALL",
    status: first(query.status) ?? "ALL",
    topic: first(query.topic) ?? "ALL",
    due: first(query.due) ?? "ALL",
    page: first(query.page) ?? "1",
    pageSize: first(query.pageSize) ?? "10",
  });
}

export function dsaProblemQueryHref(
  base: DsaProblemListQueryValues,
  overrides: Partial<DsaProblemListQueryValues> = {},
): string {
  const query = { ...base, ...overrides };
  const search = new URLSearchParams();
  if (query.q) search.set("q", query.q);
  if (query.platform !== "ALL") search.set("platform", query.platform);
  if (query.difficulty !== "ALL") search.set("difficulty", query.difficulty);
  if (query.status !== "ALL") search.set("status", query.status);
  if (query.topic !== "ALL") search.set("topic", query.topic);
  if (query.due !== "ALL") search.set("due", query.due);
  if (query.page !== 1) search.set("page", String(query.page));
  if (query.pageSize !== 10) search.set("pageSize", String(query.pageSize));
  const params = search.toString();
  return params ? `/dsa?${params}` : "/dsa";
}

export function parseDsaRevisionQuery(query: RawQuery): DsaRevisionListQueryValues {
  return dsaRevisionListQuerySchema.parse({
    view: first(query.view) ?? "DUE",
    page: first(query.page) ?? "1",
    pageSize: first(query.pageSize) ?? "10",
  });
}

export function dsaRevisionQueryHref(
  base: DsaRevisionListQueryValues,
  overrides: Partial<DsaRevisionListQueryValues> = {},
): string {
  const query = { ...base, ...overrides };
  const search = new URLSearchParams();
  if (query.view !== "DUE") search.set("view", query.view);
  if (query.page !== 1) search.set("page", String(query.page));
  if (query.pageSize !== 10) search.set("pageSize", String(query.pageSize));
  const params = search.toString();
  return params ? `/dsa?${params}` : "/dsa";
}

export function isDsaQueryPlatform(value: string): boolean {
  return value === "ALL" || isDsaPlatform(value);
}

export function isDsaQueryDifficulty(value: string): boolean {
  return value === "ALL" || isDsaDifficulty(value);
}

export function isDsaQueryStatus(value: string): boolean {
  return value === "ALL" || isDsaStatus(value);
}
