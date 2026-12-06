import type { AIFeedbackType } from "@prisma/client";
import type {
  CoverLetterBadgeVariant,
  CoverLetterClaimKind,
  CoverLetterLengthValue,
  CoverLetterSourceTypeValue,
  CoverLetterStatusValue,
  CoverLetterToneValue,
} from "@/features/cover-letter/constants";
import type { CoverLetterContent, CoverLetterListQueryValues } from "@/features/cover-letter/schemas";

export type CoverLetterSourceView = {
  id: string;
  sourceType: CoverLetterSourceTypeValue;
  label: string;
  excerpt: string;
};

export type CoverLetterClaimView = {
  id: string;
  kind: CoverLetterClaimKind;
  label: string;
  text: string;
  sourceIds: string[];
};

export type CoverLetterUncertaintyView = {
  id: string;
  message: string;
  sourceIds: string[];
};

export type CoverLetterFeedbackView = {
  id: string;
  type: AIFeedbackType;
  rating: number | null;
  comment: string | null;
  createdLabel: string;
};

export type CoverLetterVersionItem = {
  id: string;
  versionNumber: number;
  subject: string | null;
  body: string;
  tone: CoverLetterToneValue;
  toneLabel: string;
  isFinal: boolean;
  sourceLabel: string;
  createdLabel: string;
};

export type CoverLetterListItem = {
  id: string;
  title: string;
  status: CoverLetterStatusValue;
  statusLabel: string;
  statusVariant: CoverLetterBadgeVariant;
  companyName: string | null;
  jobTitle: string | null;
  applicationTitle: string | null;
  tone: CoverLetterToneValue;
  toneLabel: string;
  length: CoverLetterLengthValue;
  lengthLabel: string;
  versionCount: number;
  finalVersionId: string | null;
  claimCount: number;
  placeholderCount: number;
  providerLabel: string;
  createdLabel: string;
  updatedLabel: string;
};

export type CoverLetterDetail = CoverLetterListItem & {
  resumeId: string;
  versionId: string;
  applicationId: string | null;
  targetRoleId: string | null;
  targetRoleTitle: string | null;
  artifactId: string;
  content: CoverLetterContent;
  sources: CoverLetterSourceView[];
  claims: CoverLetterClaimView[];
  uncertainties: CoverLetterUncertaintyView[];
  feedback: CoverLetterFeedbackView[];
  versions: CoverLetterVersionItem[];
  safetyReminder: string;
};

export type CoverLetterList = {
  items: CoverLetterListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: CoverLetterListQueryValues;
};

export type CoverLetterApplicationOption = {
  id: string;
  label: string;
};

export type CoverLetterResumeVersionOption = {
  id: string;
  resumeId: string;
  resumeName: string;
  label: string;
  versionNumber: number;
  statusLabel: string;
  isLocked: boolean;
};
