import type {
  InterviewDifficultyValue,
  InterviewSessionModeValue,
  InterviewSessionStatusValue,
} from "@/features/interview/constants";
import type {
  InterviewQuestionSetListQueryValues,
  InterviewRubricEnvelope,
  InterviewSessionListQueryValues,
  InterviewStarFields,
} from "@/features/interview/schemas";

export type InterviewBadgeVariant = "default" | "success" | "warning" | "destructive" | "outline";

export type InterviewQuestionView = {
  id: string;
  prompt: string;
  category: string;
  difficulty: InterviewDifficultyValue;
  difficultyLabel: string;
  difficultyVariant: InterviewBadgeVariant;
  tags: string[];
};

export type QuestionSetListItem = {
  id: string;
  name: string;
  roleName: string;
  category: string;
  roleLabel: string;
  questionCount: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
  topics: string[];
  updatedLabel: string;
};

export type QuestionSetDetail = QuestionSetListItem & {
  questions: InterviewQuestionView[];
};

export type QuestionSetList = {
  items: QuestionSetListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: InterviewQuestionSetListQueryValues;
};

export type InterviewFilterOptions = {
  roles: string[];
  topics: string[];
};

export type InterviewFeedbackView = {
  id: string;
  overallScore: number;
  rubric: InterviewRubricEnvelope;
  createdLabel: string;
};

export type InterviewAnswerView = {
  id: string;
  prompt: string;
  star: InterviewStarFields | null;
  answer: string;
  timeSpentSec: number;
  updatedLabel: string;
  feedback: InterviewFeedbackView | null;
};

export type InterviewSessionListItem = {
  id: string;
  title: string;
  status: InterviewSessionStatusValue;
  statusLabel: string;
  statusVariant: InterviewBadgeVariant;
  mode: InterviewSessionModeValue;
  modeLabel: string;
  applicationTitle: string | null;
  questionSetName: string | null;
  questionCount: number;
  answeredCount: number;
  assessedCount: number;
  createdLabel: string;
  updatedLabel: string;
};

export type InterviewSessionDetail = InterviewSessionListItem & {
  applicationId: string | null;
  questionSetId: string | null;
  durationSec: number;
  startedAtIso: string | null;
  answers: InterviewAnswerView[];
  safetyReminder: string;
};

export type InterviewSessionList = {
  items: InterviewSessionListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: InterviewSessionListQueryValues;
};

export type InterviewApplicationOption = {
  id: string;
  label: string;
};
