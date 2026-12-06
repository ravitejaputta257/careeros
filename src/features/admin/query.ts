import {
  adminUserListQuerySchema,
  auditListQuerySchema,
  supportCaseListQuerySchema,
  type AdminUserListQueryValues,
  type AuditListQueryValues,
  type SupportCaseListQueryValues,
} from "@/features/admin/schemas";

type RawQuery = Record<string, string | string[] | undefined>;

type QuerySchema<T> = {
  safeParse(
    data: unknown,
  ): { success: true; data: T } | { success: false; error: unknown };
  parse(data: unknown): T;
};

function normalize(raw: RawQuery): Record<string, string> {
  const values: Record<string, string> = {};

  for (const [key, value] of Object.entries(raw)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first === "string" && first.trim().length > 0) {
      values[key] = first;
    }
  }

  return values;
}

function parseWithDefaults<T>(schema: QuerySchema<T>, raw: RawQuery): T {
  const parsed = schema.safeParse(normalize(raw));
  return parsed.success ? parsed.data : schema.parse({});
}

export function parseAdminUserQuery(raw: RawQuery): AdminUserListQueryValues {
  return parseWithDefaults(adminUserListQuerySchema, raw);
}

export function parseAdminAuditQuery(raw: RawQuery): AuditListQueryValues {
  return parseWithDefaults(auditListQuerySchema, raw);
}

export function parseAdminSupportQuery(raw: RawQuery): SupportCaseListQueryValues {
  return parseWithDefaults(supportCaseListQuerySchema, raw);
}

export function adminHref(
  path: string,
  params: Record<string, string | number | null | undefined>,
): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined) continue;
    const text = String(value).trim();
    if (text.length > 0) search.set(key, text);
  }

  const query = search.toString();
  return query ? `${path}?${query}` : path;
}
