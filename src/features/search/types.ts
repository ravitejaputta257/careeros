import type { SearchFilterValue, SearchTypeValue } from "@/features/search/constants";

export type GlobalSearchQuery = {
  q: string;
  type: SearchFilterValue;
  page: number;
  pageSize: number;
};

export type GlobalSearchResult = {
  id: string;
  type: SearchTypeValue;
  typeLabel: string;
  title: string;
  subtitle: string;
  snippet: string | null;
  href: string;
  updatedAt: string;
  updatedLabel: string;
};

export type GlobalSearchTypeCount = {
  type: SearchTypeValue;
  label: string;
  count: number;
};

export type GlobalSearchResultList = {
  items: GlobalSearchResult[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: GlobalSearchQuery;
  groups: GlobalSearchTypeCount[];
};
