export const INTERVIEW_DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
export type InterviewDifficultyValue = (typeof INTERVIEW_DIFFICULTIES)[number];

export const INTERVIEW_DIFFICULTY_LABELS: Record<InterviewDifficultyValue, string> = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
};

export const INTERVIEW_DIFFICULTY_VARIANTS: Record<
  InterviewDifficultyValue,
  "success" | "warning" | "destructive"
> = {
  EASY: "success",
  MEDIUM: "warning",
  HARD: "destructive",
};

export const INTERVIEW_SESSION_MODES = ["TEXT", "TIMED"] as const;
export type InterviewSessionModeValue = (typeof INTERVIEW_SESSION_MODES)[number];

export const INTERVIEW_SESSION_MODE_LABELS: Record<InterviewSessionModeValue, string> = {
  TEXT: "Untimed text",
  TIMED: "Timed practice",
};

export const INTERVIEW_SESSION_STATUSES = [
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELED",
] as const;
export type InterviewSessionStatusValue = (typeof INTERVIEW_SESSION_STATUSES)[number];

export const INTERVIEW_SESSION_STATUS_LABELS: Record<InterviewSessionStatusValue, string> = {
  SCHEDULED: "Scheduled",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELED: "Canceled",
};

export const INTERVIEW_SESSION_STATUS_VARIANTS: Record<
  InterviewSessionStatusValue,
  "default" | "success" | "warning" | "outline"
> = {
  SCHEDULED: "outline",
  IN_PROGRESS: "default",
  COMPLETED: "success",
  CANCELED: "outline",
};

export const INTERVIEW_RUBRIC_CRITERIA = [
  {
    key: "clarity",
    label: "Clarity",
    description: "The answer is easy to follow and free of unnecessary detail.",
  },
  {
    key: "relevance",
    label: "Relevance",
    description: "The answer addresses the question and the role being practised.",
  },
  {
    key: "evidence",
    label: "Evidence",
    description: "Specific actions and outcomes support the claims made.",
  },
  {
    key: "confidence",
    label: "Confidence",
    description: "The delivery sounds prepared without exaggerating facts.",
  },
] as const;

export type InterviewRubricCriterionKey = (typeof INTERVIEW_RUBRIC_CRITERIA)[number]["key"];

export const INTERVIEW_RUBRIC_SCALE = { min: 1, max: 5 } as const;
export const INTERVIEW_SECONDS_PER_QUESTION = 180;

export const INTERVIEW_SAFETY_REMINDER =
  "CareerOS stores practice answers for your own review. It does not predict hiring outcomes, send answers, or submit applications.";

export const INTERVIEW_QUESTION_SET_KEYS = [
  "behavioral-core",
  "frontend-engineer",
  "backend-engineer",
] as const;
export type CuratedQuestionSetKey = (typeof INTERVIEW_QUESTION_SET_KEYS)[number];

export type CuratedInterviewQuestion = {
  id: string;
  prompt: string;
  category: string;
  difficulty: InterviewDifficultyValue;
  tags: string[];
};

export type CuratedQuestionSet = {
  id: string;
  key: CuratedQuestionSetKey;
  name: string;
  roleName: string;
  category: string;
  questions: CuratedInterviewQuestion[];
};

export const CURATED_QUESTION_SETS: Record<CuratedQuestionSetKey, CuratedQuestionSet> = {
  "behavioral-core": {
    id: "a0000001-0001-4001-8001-000000000001",
    key: "behavioral-core",
    name: "Behavioral core",
    roleName: "Any role",
    category: "Behavioral",
    questions: [
      {
        id: "b0000001-0001-4001-8001-000000000001",
        prompt: "Tell me about a time you had to learn something quickly to solve a problem.",
        category: "Learning",
        difficulty: "MEDIUM",
        tags: ["learning", "adaptability"],
      },
      {
        id: "b0000002-0002-4002-8002-000000000002",
        prompt: "Describe a situation where you disagreed with a teammate. How did you handle it?",
        category: "Collaboration",
        difficulty: "MEDIUM",
        tags: ["collaboration", "conflict"],
      },
      {
        id: "b0000003-0003-4003-8003-000000000003",
        prompt: "Tell me about a project where you had to prioritise competing requests.",
        category: "Prioritisation",
        difficulty: "HARD",
        tags: ["prioritisation", "ownership"],
      },
      {
        id: "b0000004-0004-4004-8004-000000000004",
        prompt: "Give an example of a mistake you made and what you changed afterwards.",
        category: "Accountability",
        difficulty: "EASY",
        tags: ["accountability", "growth"],
      },
    ],
  },
  "frontend-engineer": {
    id: "a0000002-0002-4002-8002-000000000002",
    key: "frontend-engineer",
    name: "Frontend engineer",
    roleName: "Frontend Engineer",
    category: "Technical",
    questions: [
      {
        id: "b0000005-0005-4005-8005-000000000005",
        prompt: "Walk through how you would debug a form that loses input state on every keystroke.",
        category: "React",
        difficulty: "MEDIUM",
        tags: ["react", "debugging"],
      },
      {
        id: "b0000006-0006-4006-8006-000000000006",
        prompt: "How would you decide between client-side and server-side rendering for a new page?",
        category: "Architecture",
        difficulty: "HARD",
        tags: ["architecture", "rendering"],
      },
      {
        id: "b0000007-0007-4007-8007-000000000007",
        prompt: "How would you keep a large component tree responsive when a global filter changes?",
        category: "Performance",
        difficulty: "HARD",
        tags: ["performance", "state"],
      },
      {
        id: "b0000008-0008-4008-8008-000000000008",
        prompt: "Describe how you would make a data table accessible for keyboard and screen-reader users.",
        category: "Accessibility",
        difficulty: "MEDIUM",
        tags: ["accessibility", "testing"],
      },
    ],
  },
  "backend-engineer": {
    id: "a0000003-0003-4003-8003-000000000003",
    key: "backend-engineer",
    name: "Backend engineer",
    roleName: "Backend Engineer",
    category: "Technical",
    questions: [
      {
        id: "b0000009-0009-4009-8009-000000000009",
        prompt: "Design an idempotent API endpoint for creating orders. What would you store and why?",
        category: "API Design",
        difficulty: "HARD",
        tags: ["api", "idempotency"],
      },
      {
        id: "b0000010-0010-4010-8010-000000000010",
        prompt: "How would you investigate a sudden increase in p95 latency for one endpoint?",
        category: "Observability",
        difficulty: "MEDIUM",
        tags: ["monitoring", "latency"],
      },
      {
        id: "b0000011-0011-4011-8011-000000000011",
        prompt: "When would you use a database transaction instead of a saga-style workflow?",
        category: "Data",
        difficulty: "HARD",
        tags: ["transactions", "consistency"],
      },
      {
        id: "b0000012-0012-4012-8012-000000000012",
        prompt: "Describe how you would migrate a heavily used table without downtime.",
        category: "Migrations",
        difficulty: "MEDIUM",
        tags: ["migrations", "availability"],
      },
    ],
  },
};

export const CURATED_QUESTION_SET_IDS = Object.values(CURATED_QUESTION_SETS).map((set) => set.id);
