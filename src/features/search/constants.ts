export const SEARCH_TYPES = [
  "APPLICATION",
  "RESUME",
  "NOTE",
  "ROADMAP",
  "DSA_PROBLEM",
] as const;

export const SEARCH_FILTERS = ["ALL", ...SEARCH_TYPES] as const;

export type SearchTypeValue = (typeof SEARCH_TYPES)[number];
export type SearchFilterValue = (typeof SEARCH_FILTERS)[number];

export const SEARCH_PAGE_SIZE = 20;
export const SEARCH_MAX_PAGE = 100;
export const SEARCH_MIN_QUERY_LENGTH = 2;
export const SEARCH_MAX_QUERY_LENGTH = 120;
export const SEARCH_FETCH_LIMIT = SEARCH_MAX_PAGE * SEARCH_PAGE_SIZE;

export const SEARCH_TYPE_LABELS: Record<SearchTypeValue, string> = {
  APPLICATION: "Application",
  RESUME: "Resume",
  NOTE: "Note",
  ROADMAP: "Roadmap item",
  DSA_PROBLEM: "DSA problem",
};

export const SEARCH_FILTER_LABELS: Record<SearchFilterValue, string> = {
  ALL: "All records",
  ...SEARCH_TYPE_LABELS,
};
