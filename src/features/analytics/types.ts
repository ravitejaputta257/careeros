import type { AnalyticsRangeValue } from "@/features/analytics/constants";
import type { DashboardAction, DashboardWorkspace } from "@/features/dashboard/types";

export type AnalyticsRange = AnalyticsRangeValue;

export type AnalyticsQueryValues = {
  range: AnalyticsRange;
  roleId: string;
};

export type AnalyticsRoleOption = {
  id: string;
  label: string;
  active: boolean;
};

export type AnalyticsWindow = {
  range: AnalyticsRange;
  label: string;
  bucket: "day" | "week" | "month";
  start: string | null;
  end: string;
};

export type AnalyticsPoint = {
  date: string;
  label: string;
  count: number;
};

export type AnalyticsBucket = {
  id: string;
  label: string;
  count: number;
  percent: number;
  responded?: number;
  rate?: number;
};

export type AnalyticsResponseCounts = {
  eligible: number;
  responded: number;
  noResponse: number;
  rejected: number;
  rate: number;
};

export type AnalyticsResponseSummary = AnalyticsResponseCounts & {
  formula: string;
  explanation: string;
};

export type AnalyticsSkillItem = {
  id: string;
  name: string;
  documented: boolean;
};

export type AnalyticsSkillProgress = {
  roleLabel: string;
  total: number;
  documented: number;
  percent: number;
  items: AnalyticsSkillItem[];
  note: string;
};

export type AnalyticsRoadmapItem = {
  id: string;
  label: string;
  totalTasks: number;
  completedTasks: number;
  percent: number;
};

export type AnalyticsRoadmapProgress = {
  totalTasks: number;
  completedTasks: number;
  percent: number;
  items: AnalyticsRoadmapItem[];
  note: string;
};

export type AnalyticsSummary = {
  applications: number;
  eligible: number;
  responded: number;
  noResponse: number;
  rejected: number;
  documentedSkills: number;
  completedRoadmapTasks: number;
};

export type AnalyticsSnapshot = {
  generatedAt: string;
  workspace: DashboardWorkspace | null;
  window: AnalyticsWindow;
  filters: {
    rangeLabel: string;
    roleLabel: string;
  };
  roles: AnalyticsRoleOption[];
  summary: AnalyticsSummary;
  applicationsOverTime: AnalyticsPoint[];
  stageDistribution: AnalyticsBucket[];
  sourceEffectiveness: AnalyticsBucket[];
  response: AnalyticsResponseSummary;
  skillProgress: AnalyticsSkillProgress;
  roadmapProgress: AnalyticsRoadmapProgress;
  upcomingActions: DashboardAction[];
  notes: string[];
};
