import type {
  ImportDraftStatusValue,
  ImportOrder,
  ImportSort,
  ImportStatusFilter,
} from "@/features/imports/constants";

export type ImportDraftListItem = {
  id: string;
  title: string;
  company: string | null;
  status: ImportDraftStatusValue;
  statusLabel: string;
  sourceTypeLabel: string;
  charCount: number;
  excerpt: string;
  createdLabel: string;
  updatedLabel: string;
  applicationId: string | null;
};

export type ImportDraftView = ImportDraftListItem & {
  text: string;
  titleHint: string | null;
  companyHint: string | null;
  sourceUrl: string | null;
  error: string | null;
};

export type ImportDraftList = {
  items: ImportDraftListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  status: ImportStatusFilter;
  q: string | null;
  sort: ImportSort;
  order: ImportOrder;
};
