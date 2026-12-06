import type {
  ResourceTypeValue,
  RoadmapRoleFilter,
  RoadmapStatusValue,
  RoadmapTaskTypeValue,
  TaskStatusValue,
} from "@/features/roadmap/constants";

export type RoadmapBadgeVariant =
  | "default"
  | "secondary"
  | "success"
  | "warning"
  | "destructive"
  | "outline";

export type RoadmapProgressSummary = {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  blockedTasks: number;
  skippedTasks: number;
  notStartedTasks: number;
  progressPercent: number;
};

export type RoadmapView = {
  id: string;
  roleKey: string;
  roleLabel: string;
  description: string;
  status: RoadmapStatusValue;
  statusLabel: string;
  statusVariant: RoadmapBadgeVariant;
  startedLabel: string | null;
  completedLabel: string | null;
  progress: RoadmapProgressSummary;
  createdLabel: string;
  updatedLabel: string;
};

export type RoadmapResourceView = {
  id: string;
  taskId: string;
  title: string;
  url: string;
  type: ResourceTypeValue;
  typeLabel: string;
  description: string | null;
  rating: number | null;
  isBookmark: boolean;
  createdLabel: string;
};

export type RoadmapTaskView = {
  id: string;
  milestoneId: string;
  title: string;
  description: string | null;
  type: RoadmapTaskTypeValue;
  typeLabel: string;
  sortOrder: number;
  estimatedMinutes: number | null;
  isRequired: boolean;
  status: TaskStatusValue;
  statusLabel: string;
  statusVariant: RoadmapBadgeVariant;
  notes: string;
  resources: RoadmapResourceView[];
};

export type RoadmapMilestoneView = {
  id: string;
  roadmapId: string;
  title: string;
  description: string | null;
  sortOrder: number;
  estimatedDays: number | null;
  status: TaskStatusValue;
  statusLabel: string;
  statusVariant: RoadmapBadgeVariant;
  notes: string;
  taskCounts: Pick<
    RoadmapProgressSummary,
    "totalTasks" | "completedTasks" | "inProgressTasks" | "blockedTasks" | "skippedTasks" | "notStartedTasks"
  >;
  tasks: RoadmapTaskView[];
};

export type RoadmapDetail = RoadmapView & {
  milestones: RoadmapMilestoneView[];
};

export type RoadmapList = {
  items: RoadmapView[];
  role: RoadmapRoleFilter;
};

export type RoadmapProgressResult = {
  id: string;
  roadmapId: string;
  status: TaskStatusValue;
  statusLabel: string;
  statusVariant: RoadmapBadgeVariant;
  notes: string;
  completedAtIso: string | null;
};

export type RoadmapStatusResult = RoadmapView;
