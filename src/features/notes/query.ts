import {
  noteListQuerySchema,
  type NoteListQueryValues,
} from "@/features/notes/schemas";

type RawQuery = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export const noteKeys = {
  all: ["notes"] as const,
  folders: ["notes", "folders"] as const,
  tags: ["notes", "tags"] as const,
  linkTargets: (type: string) => ["notes", "link-targets", type] as const,
};

export function parseNoteQuery(query: RawQuery): NoteListQueryValues {
  return noteListQuerySchema.parse({
    view: first(query.view) ?? "all",
    folderId: first(query.folderId) || undefined,
    unfiled: first(query.unfiled),
    tag: first(query.tag) || undefined,
    q: first(query.q) || undefined,
    sort: first(query.sort) ?? "updated",
    order: first(query.order) ?? "desc",
    page: first(query.page) ?? "1",
  });
}

export function noteQueryHref(overrides: Partial<NoteListQueryValues> = {}): string {
  const params = new URLSearchParams();
  const values: NoteListQueryValues = {
    view: "all",
    unfiled: false,
    sort: "updated",
    order: "desc",
    page: 1,
    ...overrides,
  };

  if (values.view !== "all") params.set("view", values.view);
  if (values.folderId) params.set("folderId", values.folderId);
  if (values.unfiled) params.set("unfiled", "true");
  if (values.tag) params.set("tag", values.tag);
  if (values.q) params.set("q", values.q);
  if (values.sort !== "updated") params.set("sort", values.sort);
  if (values.order !== "desc") params.set("order", values.order);
  if (values.page > 1) params.set("page", String(values.page));

  const query = params.toString();
  return query ? `/notes?${query}` : "/notes";
}
