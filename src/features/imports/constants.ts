export const IMPORT_TEXT_MAX = 20000;
export const IMPORT_FIELD_MAX = 255;
export const IMPORT_URL_MAX = 2048;
export const IMPORT_APPLICATION_DESCRIPTION_MAX = 4000;
export const IMPORT_PAGE_SIZE = 20;
export const IMPORT_EXCERPT_LENGTH = 160;

export const IMPORT_DRAFT_STATUSES = [
  "PENDING",
  "REVIEW_CONFIRMED",
  "REJECTED",
  "FAILED",
] as const;

export const IMPORT_STATUS_FILTERS = ["ALL", ...IMPORT_DRAFT_STATUSES] as const;
export const IMPORT_SORTS = ["updated", "created", "title"] as const;
export const IMPORT_ORDERS = ["asc", "desc"] as const;

export const IMPORT_DRAFT_STATUS_LABELS: Record<ImportDraftStatusValue, string> = {
  PENDING: "Awaiting review",
  REVIEW_CONFIRMED: "Confirmed",
  REJECTED: "Rejected",
  FAILED: "Failed",
};

export const IMPORT_STATUS_FILTER_LABELS: Record<ImportStatusFilter, string> = {
  ALL: "All drafts",
  ...IMPORT_DRAFT_STATUS_LABELS,
};

export const IMPORT_SORT_LABELS: Record<ImportSort, string> = {
  updated: "Last updated",
  created: "Created",
  title: "Title",
};

export const IMPORT_ORDER_LABELS: Record<ImportOrder, string> = {
  desc: "Descending",
  asc: "Ascending",
};

export const IMPORT_SOURCE_TYPE_LABEL = "Job description";

export const IMPORT_UNTRUSTED_TEXT_NOTICE =
  "Pasted text is untrusted plain text. CareerOS stores it only when you save, displays it as text, and never treats it as instructions, code, or a command.";

export const IMPORT_APPLICATION_NOTICE =
  "Only the short summary you enter is copied to the application. The complete pasted text stays in this import draft.";

export type ImportDraftStatusValue = (typeof IMPORT_DRAFT_STATUSES)[number];
export type ImportStatusFilter = (typeof IMPORT_STATUS_FILTERS)[number];
export type ImportSort = (typeof IMPORT_SORTS)[number];
export type ImportOrder = (typeof IMPORT_ORDERS)[number];
