import type {
  AnalysisCategory,
  AnalysisSeverity,
  AnalysisSourceType,
  SuggestionStatus,
} from "@/features/resume-analysis/constants";
import type { ResumeAnalysisContent } from "@/features/resume-analysis/schemas";
import type { AIFeedbackType } from "@prisma/client";

export type AnalysisSourceView = {
  id: string;
  sourceType: AnalysisSourceType;
  label: string;
  excerpt: string;
};

export type AnalysisScoreView = {
  id: string;
  label: string;
  score: number;
  rationale: string;
  sourceIds: string[];
};

export type AnalysisFindingView = {
  id: string;
  category: AnalysisCategory;
  severity: AnalysisSeverity;
  title: string;
  detail: string;
  sourceIds: string[];
};

export type AnalysisSuggestionView = {
  id: string;
  category: AnalysisCategory;
  priority: "high" | "medium" | "low";
  title: string;
  recommendation: string;
  rationale: string;
  originalText?: string;
  suggestedText?: string;
  requiresVerification: boolean;
  sourceIds: string[];
  targetSectionId?: string;
  targetField?: "text" | "bullets" | "skills";
  state: SuggestionStatus;
  editedText?: string;
  note?: string;
};

export type AnalysisUncertaintyView = {
  id: string;
  message: string;
  sourceIds: string[];
};

export type AnalysisFeedbackView = {
  id: string;
  type: AIFeedbackType;
  rating: number | null;
  comment: string | null;
  createdLabel: string;
};

export type ResumeAnalysisListItem = {
  id: string;
  title: string;
  versionId: string;
  statusLabel: string;
  headline: string;
  providerLabel: string;
  findingCount: number;
  suggestionCount: number;
  highPriorityCount: number;
  createdLabel: string;
  updatedLabel: string;
  targetRoleTitle: string | null;
  jobDescriptionProvided: boolean;
};

export type ResumeAnalysisDetail = {
  id: string;
  resumeId: string;
  versionId: string;
  title: string;
  statusLabel: string;
  createdLabel: string;
  updatedLabel: string;
  content: ResumeAnalysisContent;
  sources: AnalysisSourceView[];
  feedback: AnalysisFeedbackView[];
};

export type ResumeAnalysisList = {
  items: ResumeAnalysisListItem[];
  total: number;
};
