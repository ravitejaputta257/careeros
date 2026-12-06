import {
  INTERVIEW_SESSION_MODES,
  INTERVIEW_SESSION_STATUSES,
  type InterviewSessionModeValue,
  type InterviewSessionStatusValue,
} from "@/features/interview/constants";
import { isInterviewDifficulty } from "@/features/interview/schemas";
import {
  interviewQuestionSetListQuerySchema,
  interviewSessionListQuerySchema,
  type InterviewQuestionSetListQueryValues,
  type InterviewSessionListQueryValues,
} from "@/features/interview/schemas";

type RawQuery = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseQuestionSetQuery(query: RawQuery): InterviewQuestionSetListQueryValues {
  const difficulty = first(query.difficulty) ?? "ALL";
  return interviewQuestionSetListQuerySchema.parse({
    q: first(query.q) ?? "",
    role: first(query.role) ?? "ALL",
    topic: first(query.topic) ?? "ALL",
    difficulty: isInterviewDifficulty(difficulty) ? difficulty : "ALL",
    page: first(query.page) ? Number(first(query.page)) : 1,
    pageSize: 10,
  });
}

export function questionSetQueryHref(
  query: InterviewQuestionSetListQueryValues,
  patch: Partial<InterviewQuestionSetListQueryValues> = {},
): string {
  const next = { ...query, ...patch };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.role !== "ALL") params.set("role", next.role);
  if (next.topic !== "ALL") params.set("topic", next.topic);
  if (next.difficulty !== "ALL") params.set("difficulty", next.difficulty);
  if (next.page !== 1) params.set("page", String(next.page));
  const search = params.toString();
  return search ? `/interviews?${search}` : "/interviews";
}

export function parseSessionQuery(query: RawQuery): InterviewSessionListQueryValues {
  const status = first(query.status) ?? "ALL";
  const mode = first(query.mode) ?? "ALL";
  return interviewSessionListQuerySchema.parse({
    q: first(query.q) ?? "",
    status: INTERVIEW_SESSION_STATUSES.includes(status as InterviewSessionStatusValue)
      ? (status as InterviewSessionStatusValue)
      : "ALL",
    mode: INTERVIEW_SESSION_MODES.includes(mode as InterviewSessionModeValue)
      ? (mode as InterviewSessionModeValue)
      : "ALL",
    page: first(query.page) ? Number(first(query.page)) : 1,
    pageSize: 10,
  });
}

export function sessionQueryHref(
  query: InterviewSessionListQueryValues,
  patch: Partial<InterviewSessionListQueryValues> = {},
): string {
  const next = { ...query, ...patch };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.status !== "ALL") params.set("status", next.status);
  if (next.mode !== "ALL") params.set("mode", next.mode);
  if (next.page !== 1) params.set("page", String(next.page));
  const search = params.toString();
  return search ? `/interviews/sessions?${search}` : "/interviews/sessions";
}
