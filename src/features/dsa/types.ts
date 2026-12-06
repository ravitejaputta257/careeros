import type {
  DsaDifficultyValue,
  DsaPlatformValue,
  DsaRevisionStatusValue,
  DsaStatusValue,
} from "@/features/dsa/constants";
import type {
  DsaProblemListQueryValues,
  DsaRevisionListQueryValues,
} from "@/features/dsa/schemas";

export type DsaBadgeVariant =
  | "default"
  | "secondary"
  | "success"
  | "warning"
  | "destructive"
  | "outline";

export type DsaTopicView = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  sortOrder: number;
};

export type DsaProblemListItem = {
  id: string;
  title: string;
  platform: DsaPlatformValue;
  platformLabel: string;
  externalId: string | null;
  url: string | null;
  difficulty: DsaDifficultyValue;
  difficultyLabel: string;
  difficultyVariant: DsaBadgeVariant;
  status: DsaStatusValue;
  statusLabel: string;
  statusVariant: DsaBadgeVariant;
  pattern: string | null;
  topics: DsaTopicView[];
  notes: string;
  hint: string;
  notesSavedAt: string | null;
  solvedAtIso: string | null;
  solvedLabel: string | null;
  nextReviewDateIso: string | null;
  nextReviewLabel: string | null;
  createdLabel: string;
  updatedLabel: string;
  updatedAtIso: string;
};

export type DsaProblemDetail = DsaProblemListItem;

export type DsaProblemList = {
  items: DsaProblemListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: DsaProblemListQueryValues;
};

export type DsaProblemListWithProgress = DsaProblemList & {
  progress: DsaTopicProgress[];
};

export type DsaRevisionView = {
  id: string;
  problemId: string;
  title: string;
  dueAtIso: string;
  dueLabel: string;
  status: DsaRevisionStatusValue;
  statusLabel: string;
  statusVariant: DsaBadgeVariant;
  intervalDays: number;
  overdue: boolean;
};

export type DsaRevisionList = {
  items: DsaRevisionView[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: DsaRevisionListQueryValues;
};

export type DsaTopicProgress = {
  topicKey: string;
  topicName: string;
  total: number;
  counts: Record<DsaStatusValue, number>;
  solvedCount: number;
  progressPercent: number;
};

export type DsaFilterOptions = {
  topics: DsaTopicView[];
};
