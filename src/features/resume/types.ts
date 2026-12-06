import type {
  ResumeOrderValue,
  ResumeSectionTypeValue,
  ResumeSortValue,
  ResumeTemplateKey,
  ResumeVersionStatusValue,
} from "@/features/resume/constants";
import type { ResumeSectionContentInput, ResumeListQueryInput } from "@/features/resume/schemas";

export type ResumeTemplateItem = {
  key: ResumeTemplateKey;
  name: string;
  description: string;
  category: string;
  isPremium: boolean;
  density: "comfortable" | "compact";
};

export type ResumeListQuery = ResumeListQueryInput & {
  q: string;
  sort: ResumeSortValue;
  order: ResumeOrderValue;
  page: number;
  pageSize: number;
};

export type ResumeListItem = {
  id: string;
  name: string;
  templateName: string;
  isDefault: boolean;
  versionCount: number;
  activeVersionLabel: string | null;
  updatedLabel: string;
};

export type ResumeList = {
  items: ResumeListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: ResumeListQuery;
};

export type ResumeVersionItem = {
  id: string;
  versionNumber: number;
  label: string;
  status: ResumeVersionStatusValue;
  statusLabel: string;
  statusVariant: "default" | "success" | "warning" | "outline";
  isLocked: boolean;
  sectionCount: number;
  updatedLabel: string;
};

export type ResumeSectionItem = {
  id: string;
  type: ResumeSectionTypeValue;
  typeLabel: string;
  title: string;
  content: ResumeSectionContentInput;
  sortOrder: number;
  visible: boolean;
  sourceLabel: string;
  editable: boolean;
};

export type ResumeDocumentBlock = {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  dateLabel?: string;
  detail?: string;
  bullets?: string[];
  tags?: string[];
  url?: string;
};

export type ResumeDocumentSection = {
  id: string;
  type: ResumeSectionTypeValue;
  title: string;
  blocks: ResumeDocumentBlock[];
};

export type ResumeDocument = {
  id: string;
  name: string;
  headline: string;
  summary: string;
  location: string;
  email: string;
  links: Array<{ label: string; url: string }>;
  templateKey: ResumeTemplateKey;
  templateName: string;
  density: "comfortable" | "compact";
  sections: ResumeDocumentSection[];
};

export type QualityFinding = {
  id: string;
  severity: "warning" | "info";
  message: string;
  sectionId?: string;
};

export type ResumeVersionDetail = ResumeVersionItem & {
  sourceProfileSnapshot: unknown;
};

export type ResumeDetail = {
  id: string;
  name: string;
  templateKey: ResumeTemplateKey;
  templateName: string;
  isDefault: boolean;
  createdLabel: string;
  updatedLabel: string;
  versions: ResumeVersionItem[];
  selectedVersion: ResumeVersionDetail;
  sections: ResumeSectionItem[];
  document: ResumeDocument;
  quality: QualityFinding[];
  canEdit: boolean;
};
