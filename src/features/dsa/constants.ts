export const DSA_PLATFORMS = [
  "LEETCODE",
  "CODECHEF",
  "GEEKSFORGEEKS",
  "HACKERRANK",
  "CODEFORCES",
  "OTHER",
] as const;
export type DsaPlatformValue = (typeof DSA_PLATFORMS)[number];

export const DSA_PLATFORM_LABELS: Record<DsaPlatformValue, string> = {
  LEETCODE: "LeetCode",
  CODECHEF: "CodeChef",
  GEEKSFORGEEKS: "GeeksforGeeks",
  HACKERRANK: "HackerRank",
  CODEFORCES: "Codeforces",
  OTHER: "Other",
};

export const DSA_DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
export type DsaDifficultyValue = (typeof DSA_DIFFICULTIES)[number];

export const DSA_DIFFICULTY_LABELS: Record<DsaDifficultyValue, string> = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
};

export const DSA_DIFFICULTY_VARIANTS: Record<
  DsaDifficultyValue,
  "success" | "warning" | "destructive"
> = {
  EASY: "success",
  MEDIUM: "warning",
  HARD: "destructive",
};

export const DSA_STATUSES = [
  "NOT_STARTED",
  "ATTEMPTED",
  "SOLVED",
  "REVISIT",
  "MASTERED",
] as const;
export type DsaStatusValue = (typeof DSA_STATUSES)[number];

export const DSA_STATUS_LABELS: Record<DsaStatusValue, string> = {
  NOT_STARTED: "Not started",
  ATTEMPTED: "Attempted",
  SOLVED: "Solved",
  REVISIT: "Revisit",
  MASTERED: "Mastered",
};

export const DSA_STATUS_VARIANTS: Record<
  DsaStatusValue,
  "default" | "success" | "warning" | "destructive" | "outline"
> = {
  NOT_STARTED: "outline",
  ATTEMPTED: "warning",
  SOLVED: "success",
  REVISIT: "destructive",
  MASTERED: "default",
};

export const DSA_SOLVED_STATUSES: readonly DsaStatusValue[] = ["SOLVED", "MASTERED"];

export const DSA_REVISION_STATUSES = ["SCHEDULED", "DUE", "COMPLETED", "SKIPPED"] as const;
export type DsaRevisionStatusValue = (typeof DSA_REVISION_STATUSES)[number];

export const DSA_REVISION_STATUS_LABELS: Record<DsaRevisionStatusValue, string> = {
  SCHEDULED: "Scheduled",
  DUE: "Due",
  COMPLETED: "Completed",
  SKIPPED: "Skipped",
};

export const DSA_REVISION_STATUS_VARIANTS: Record<
  DsaRevisionStatusValue,
  "default" | "success" | "warning" | "outline"
> = {
  SCHEDULED: "outline",
  DUE: "warning",
  COMPLETED: "success",
  SKIPPED: "outline",
};

export const DSA_REVISION_VIEWS = ["DUE", "ALL", "SCHEDULED", "COMPLETED", "SKIPPED"] as const;
export type DsaRevisionViewValue = (typeof DSA_REVISION_VIEWS)[number];

export const DSA_NOTES_SCHEMA_VERSION = "1";

export const DSA_SAFETY_REMINDER =
  "Notes and hints are private to your workspace. CareerOS stores your own solve states and dates; it does not generate solutions, submit code, or infer solves you did not record.";

export type CuratedDsaTopic = {
  id: string;
  key: string;
  name: string;
  description: string;
  sortOrder: number;
};

export const CURATED_DSA_TOPICS: readonly CuratedDsaTopic[] = [
  {
    id: "c0000001-0001-4001-8001-000000000001",
    key: "arrays",
    name: "Arrays",
    description: "Index-based access, in-place updates, and prefix techniques.",
    sortOrder: 0,
  },
  {
    id: "c0000002-0002-4002-8002-000000000002",
    key: "strings",
    name: "Strings",
    description: "Character scanning, parsing, and substring problems.",
    sortOrder: 1,
  },
  {
    id: "c0000003-0003-4003-8003-000000000003",
    key: "trees",
    name: "Trees",
    description: "Binary trees, BSTs, and traversal patterns.",
    sortOrder: 2,
  },
  {
    id: "c0000004-0004-4004-8004-000000000004",
    key: "graphs",
    name: "Graphs",
    description: "Traversal, shortest paths, and connectivity.",
    sortOrder: 3,
  },
  {
    id: "c0000005-0005-4005-8005-000000000005",
    key: "dynamic-programming",
    name: "Dynamic programming",
    description: "Overlapping subproblems and state transitions.",
    sortOrder: 4,
  },
  {
    id: "c0000006-0006-4006-8006-000000000006",
    key: "greedy",
    name: "Greedy",
    description: "Locally optimal choices with a provable global result.",
    sortOrder: 5,
  },
  {
    id: "c0000007-0007-4007-8007-000000000007",
    key: "two-pointers",
    name: "Two pointers",
    description: "Opposite or same-direction pointer movement.",
    sortOrder: 6,
  },
  {
    id: "c0000008-0008-4008-8008-000000000008",
    key: "sliding-window",
    name: "Sliding window",
    description: "Bounded windows over arrays and strings.",
    sortOrder: 7,
  },
  {
    id: "c0000009-0009-4009-8009-000000000009",
    key: "binary-search",
    name: "Binary search",
    description: "Monotonic predicates and sorted search spaces.",
    sortOrder: 8,
  },
  {
    id: "c0000010-0010-4010-8010-000000000010",
    key: "stack-queue",
    name: "Stack and queue",
    description: "LIFO and FIFO structures, including monotonic stacks.",
    sortOrder: 9,
  },
  {
    id: "c0000011-0011-4011-8011-000000000011",
    key: "sorting",
    name: "Sorting",
    description: "Comparison sorts, counting sorts, and order statistics.",
    sortOrder: 10,
  },
  {
    id: "c0000012-0012-4012-8012-000000000012",
    key: "backtracking",
    name: "Backtracking",
    description: "Search with pruning, including subsets and permutations.",
    sortOrder: 11,
  },
];

export const CURATED_DSA_TOPIC_IDS = CURATED_DSA_TOPICS.map((topic) => topic.id);

export function isDsaSolvedStatus(status: DsaStatusValue): boolean {
  return DSA_SOLVED_STATUSES.includes(status);
}
