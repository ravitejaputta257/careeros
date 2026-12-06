export type DashboardMetricId =
  | "totalApplications"
  | "activeApplications"
  | "upcomingInterviews"
  | "solvedProblems"
  | "completedRoadmapTasks";

export type DashboardMetric = {
  id: DashboardMetricId;
  label: string;
  value: number;
  hint: string;
};

export type DashboardStage = {
  stage: string;
  label: string;
  count: number;
};

export type RecentApplication = {
  id: string;
  company: string;
  title: string;
  stage: string;
  stageLabel: string;
  appliedLabel: string;
  updatedLabel: string;
};

export type DashboardActionKind = "interview" | "calendar" | "revision";

export type DashboardAction = {
  id: string;
  kind: DashboardActionKind;
  title: string;
  detail: string;
  dueLabel: string;
  dueAt: string;
  href?: string;
  roleId?: string | null;
};

export type ActivityPoint = {
  date: string;
  label: string;
  count: number;
};

export type DashboardWorkspace = {
  id: string;
  name: string;
  typeLabel: string;
};

export type DashboardSnapshot = {
  generatedAt: string;
  workspace: DashboardWorkspace | null;
  metrics: DashboardMetric[];
  pipeline: DashboardStage[];
  recentApplications: RecentApplication[];
  nextActions: DashboardAction[];
  activity: ActivityPoint[];
  activityTotal: number;
};
