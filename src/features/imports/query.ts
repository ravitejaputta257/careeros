import {
  importDraftListQuerySchema,
  type ImportDraftListQueryValues,
} from "@/features/imports/schemas";

type RawQuery = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseImportQuery(query: RawQuery): ImportDraftListQueryValues {
  return importDraftListQuerySchema.parse({
    status: first(query.status) || "ALL",
    q: first(query.q) || undefined,
    sort: first(query.sort) || "updated",
    order: first(query.order) || "desc",
    page: first(query.page) || "1",
  });
}

export function importQueryHref(overrides: Partial<ImportDraftListQueryValues> = {}): string {
  const params = new URLSearchParams();
  const values: ImportDraftListQueryValues = {
    status: "ALL",
    sort: "updated",
    order: "desc",
    page: 1,
    ...overrides,
  };

  if (values.status !== "ALL") params.set("status", values.status);
  if (values.q) params.set("q", values.q);
  if (values.sort !== "updated") params.set("sort", values.sort);
  if (values.order !== "desc") params.set("order", values.order);
  if (values.page > 1) params.set("page", String(values.page));

  const query = params.toString();
  return query ? `/imports?${query}` : "/imports";
}
