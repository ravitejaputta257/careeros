import type {
  ApplicationOrderValue,
  ApplicationSortValue,
  ApplicationStageValue,
  ApplicationViewValue,
} from "@/features/applications/constants";
import type { ActionResult as SharedActionResult } from "@/types/action";

export type ActionResult<T = undefined> = SharedActionResult<T>;

export type ApplicationListQuery = {
  q: string;
  stage: ApplicationStageValue | "ALL";
  view: ApplicationViewValue;
  sort: ApplicationSortValue;
  order: ApplicationOrderValue;
  page: number;
  pageSize: number;
};

export type ApplicationListItem = {
  id: string;
  company: string;
  title: string;
  stage: ApplicationStageValue;
  stageLabel: string;
  sourceLabel: string;
  location: string | null;
  appliedLabel: string;
  updatedLabel: string;
  salaryLabel: string | null;
  archived: boolean;
};

export type ApplicationList = {
  items: ApplicationListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: ApplicationListQuery;
};

export type ApplicationTimelineItem = {
  id: string;
  type: string;
  typeLabel: string;
  fromStageLabel: string | null;
  toStageLabel: string | null;
  note: string | null;
  occurredAt: string;
  occurredLabel: string;
};

export type ApplicationDetail = {
  id: string;
  companyName: string;
  title: string;
  stage: ApplicationStageValue;
  stageLabel: string;
  outcome: string;
  outcomeLabel: string;
  source: string;
  sourceLabel: string;
  sourceUrl: string | null;
  location: string | null;
  workMode: string | null;
  salaryMin: string | null;
  salaryMax: string | null;
  currency: string;
  salaryLabel: string | null;
  description: string | null;
  appliedAt: string | null;
  appliedLabel: string;
  priority: number;
  archived: boolean;
  createdLabel: string;
  updatedLabel: string;
  timeline: ApplicationTimelineItem[];
};
