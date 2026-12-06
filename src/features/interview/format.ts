import {
  INTERVIEW_DIFFICULTY_LABELS,
  INTERVIEW_DIFFICULTY_VARIANTS,
  INTERVIEW_SESSION_MODE_LABELS,
  INTERVIEW_SESSION_STATUS_LABELS,
  INTERVIEW_SESSION_STATUS_VARIANTS,
} from "@/features/interview/constants";
import type {
  InterviewDifficultyValue,
  InterviewSessionModeValue,
  InterviewSessionStatusValue,
} from "@/features/interview/constants";
import type { InterviewBadgeVariant } from "@/features/interview/types";
import { humanizeEnum } from "@/lib/format";

export function interviewDifficultyLabel(difficulty: string): string {
  return difficulty in INTERVIEW_DIFFICULTY_LABELS
    ? INTERVIEW_DIFFICULTY_LABELS[difficulty as InterviewDifficultyValue]
    : humanizeEnum(difficulty);
}

export function interviewDifficultyVariant(difficulty: string): InterviewBadgeVariant {
  return difficulty in INTERVIEW_DIFFICULTY_VARIANTS
    ? INTERVIEW_DIFFICULTY_VARIANTS[difficulty as InterviewDifficultyValue]
    : "outline";
}

export function interviewModeLabel(mode: string): string {
  return mode in INTERVIEW_SESSION_MODE_LABELS
    ? INTERVIEW_SESSION_MODE_LABELS[mode as InterviewSessionModeValue]
    : humanizeEnum(mode);
}

export function interviewStatusLabel(status: string): string {
  return status in INTERVIEW_SESSION_STATUS_LABELS
    ? INTERVIEW_SESSION_STATUS_LABELS[status as InterviewSessionStatusValue]
    : humanizeEnum(status);
}

export function interviewStatusVariant(status: string): InterviewBadgeVariant {
  return status in INTERVIEW_SESSION_STATUS_VARIANTS
    ? INTERVIEW_SESSION_STATUS_VARIANTS[status as InterviewSessionStatusValue]
    : "outline";
}

export function formatPracticeDuration(totalSeconds: number): string {
  const minutes = Math.floor(Math.max(0, totalSeconds) / 60);
  const seconds = Math.max(0, totalSeconds) % 60;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}
