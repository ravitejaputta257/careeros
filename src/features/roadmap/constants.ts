export const ROADMAP_ROLE_KEYS = [
  "frontend-engineer",
  "backend-engineer",
  "full-stack-engineer",
] as const;
export type RoadmapRoleKey = (typeof ROADMAP_ROLE_KEYS)[number];

export const ROADMAP_ROLE_FILTERS = ["ALL", ...ROADMAP_ROLE_KEYS] as const;
export type RoadmapRoleFilter = (typeof ROADMAP_ROLE_FILTERS)[number];

export const ROADMAP_ROLE_LABELS: Record<RoadmapRoleKey, string> = {
  "frontend-engineer": "Frontend engineer",
  "backend-engineer": "Backend engineer",
  "full-stack-engineer": "Full-stack engineer",
};

export const ROADMAP_STATUSES = [
  "NOT_STARTED",
  "ACTIVE",
  "PAUSED",
  "COMPLETED",
  "ARCHIVED",
] as const;
export type RoadmapStatusValue = (typeof ROADMAP_STATUSES)[number];

export const ROADMAP_STATUS_LABELS: Record<RoadmapStatusValue, string> = {
  NOT_STARTED: "Not started",
  ACTIVE: "Active",
  PAUSED: "Paused",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
};

export const ROADMAP_STATUS_VARIANTS: Record<
  RoadmapStatusValue,
  "default" | "secondary" | "success" | "warning" | "destructive" | "outline"
> = {
  NOT_STARTED: "outline",
  ACTIVE: "default",
  PAUSED: "warning",
  COMPLETED: "success",
  ARCHIVED: "secondary",
};

export const TASK_STATUSES = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "BLOCKED",
  "COMPLETED",
  "SKIPPED",
] as const;
export type TaskStatusValue = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatusValue, string> = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  BLOCKED: "Blocked",
  COMPLETED: "Completed",
  SKIPPED: "Skipped",
};

export const TASK_STATUS_VARIANTS: Record<
  TaskStatusValue,
  "default" | "secondary" | "success" | "warning" | "destructive" | "outline"
> = {
  NOT_STARTED: "outline",
  IN_PROGRESS: "default",
  BLOCKED: "destructive",
  COMPLETED: "success",
  SKIPPED: "secondary",
};

export const RESOURCE_TYPES = [
  "ARTICLE",
  "VIDEO",
  "COURSE",
  "DOCUMENTATION",
  "BOOK",
  "TOOL",
  "REPOSITORY",
  "OTHER",
] as const;
export type ResourceTypeValue = (typeof RESOURCE_TYPES)[number];

export const RESOURCE_TYPE_LABELS: Record<ResourceTypeValue, string> = {
  ARTICLE: "Article",
  VIDEO: "Video",
  COURSE: "Course",
  DOCUMENTATION: "Documentation",
  BOOK: "Book",
  TOOL: "Tool",
  REPOSITORY: "Repository",
  OTHER: "Other",
};

export const ROADMAP_TASK_TYPES = ["LEARNING", "PRACTICE", "PROJECT", "ASSESSMENT", "MILESTONE"] as const;
export type RoadmapTaskTypeValue = (typeof ROADMAP_TASK_TYPES)[number];

export const ROADMAP_TASK_TYPE_LABELS: Record<RoadmapTaskTypeValue, string> = {
  LEARNING: "Learning",
  PRACTICE: "Practice",
  PROJECT: "Project",
  ASSESSMENT: "Assessment",
  MILESTONE: "Milestone",
};

export const ROADMAP_READINESS_NOTICE =
  "Task progress describes preparation only. Completing a roadmap is not a certification and does not guarantee an interview or a job offer.";

export const ROADMAP_PROGRESS_NOTICE =
  "Progress is calculated only from statuses you save explicitly. CareerOS does not mark a task complete from a link, a visit, or generated content.";

function fixedId(prefix: string, index: number): string {
  return `${prefix.padEnd(8, "0")}-0000-4000-8000-${index.toString(16).padStart(12, "0")}`;
}

export type CuratedResourceSeed = {
  id: string;
  title: string;
  url: string;
  type: ResourceTypeValue;
  description: string;
  sortOrder: number;
};

export type CuratedTaskSeed = {
  id: string;
  title: string;
  description: string;
  type: RoadmapTaskTypeValue;
  sortOrder: number;
  estimatedMinutes: number;
  isRequired: boolean;
  resources: CuratedResourceSeed[];
};

export type CuratedMilestoneSeed = {
  id: string;
  title: string;
  description: string;
  sortOrder: number;
  estimatedDays: number;
  tasks: CuratedTaskSeed[];
};

export type CuratedRoadmapSeed = {
  id: string;
  roleKey: RoadmapRoleKey;
  roleName: string;
  description: string;
  milestones: CuratedMilestoneSeed[];
};

export const CURATED_ROADMAPS: CuratedRoadmapSeed[] = [
  {
    id: fixedId("d1", 1),
    roleKey: "frontend-engineer",
    roleName: ROADMAP_ROLE_LABELS["frontend-engineer"],
    description:
      "A staged frontend path covering web fundamentals, component work, accessibility, and interview readiness.",
    milestones: [
      {
        id: fixedId("d2", 1),
        title: "Web foundations",
        description:
          "Outcomes: explain semantic document structure, apply responsive CSS, and reason about plain JavaScript behaviour.",
        sortOrder: 1,
        estimatedDays: 14,
        tasks: [
          {
            id: fixedId("d3", 1),
            title: "Build a semantic page structure",
            description: "Create one small page that uses headings, landmarks, lists, and links correctly.",
            type: "LEARNING",
            sortOrder: 1,
            estimatedMinutes: 45,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 1),
                title: "MDN: Structuring content with HTML",
                url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content",
                type: "DOCUMENTATION",
                description: "Official guide to semantic HTML structure.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 2),
            title: "Style with modern CSS",
            description: "Practice layout, spacing, colour, and responsive rules on the same page.",
            type: "PRACTICE",
            sortOrder: 2,
            estimatedMinutes: 90,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 2),
                title: "MDN: CSS styling basics",
                url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics",
                type: "DOCUMENTATION",
                description: "Official introduction to CSS fundamentals.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 3),
            title: "Review JavaScript fundamentals",
            description: "Work through functions, arrays, objects, and asynchronous basics with small examples.",
            type: "LEARNING",
            sortOrder: 3,
            estimatedMinutes: 120,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 3),
                title: "MDN: JavaScript guide",
                url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
                type: "DOCUMENTATION",
                description: "Reference guide for core JavaScript concepts.",
                sortOrder: 1,
              },
            ],
          },
        ],
      },
      {
        id: fixedId("d2", 2),
        title: "Components and interface work",
        description:
          "Outcomes: compose a small interface from components, manage local and remote state, and explain accessibility choices.",
        sortOrder: 2,
        estimatedDays: 21,
        tasks: [
          {
            id: fixedId("d3", 4),
            title: "Build a component interface",
            description: "Create a small list, filter, and detail view from reusable components.",
            type: "PROJECT",
            sortOrder: 1,
            estimatedMinutes: 180,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 4),
                title: "React: Learn",
                url: "https://react.dev/learn",
                type: "DOCUMENTATION",
                description: "Official React learning material.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 5),
            title: "Manage local and server state",
            description: "Decide which state belongs in a component, a shared store, or a server cache.",
            type: "LEARNING",
            sortOrder: 2,
            estimatedMinutes: 90,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 5),
                title: "React: Managing state",
                url: "https://react.dev/learn/managing-state",
                type: "DOCUMENTATION",
                description: "Official guidance on state structure and updates.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 6),
            title: "Review accessibility in a UI",
            description: "Check keyboard access, labels, focus order, and names in the interface you built.",
            type: "ASSESSMENT",
            sortOrder: 3,
            estimatedMinutes: 60,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 6),
                title: "WAI-ARIA Authoring Practices",
                url: "https://www.w3.org/WAI/ARIA/apg/",
                type: "DOCUMENTATION",
                description: "Patterns for accessible interactive components.",
                sortOrder: 1,
              },
            ],
          },
        ],
      },
      {
        id: fixedId("d2", 3),
        title: "Frontend readiness",
        description:
          "Outcomes: explain trade-offs, describe one project decision, and identify what still needs practice.",
        sortOrder: 3,
        estimatedDays: 10,
        tasks: [
          {
            id: fixedId("d3", 7),
            title: "Explain a project decision",
            description: "Write a short explanation of one trade-off you made in your interface work.",
            type: "PRACTICE",
            sortOrder: 1,
            estimatedMinutes: 30,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 7),
                title: "web.dev: Learn web development",
                url: "https://web.dev/learn/",
                type: "COURSE",
                description: "Free practical web development lessons.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 8),
            title: "Review frontend system basics",
            description: "Study rendering, caching, and network boundaries at a high level.",
            type: "LEARNING",
            sortOrder: 2,
            estimatedMinutes: 90,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 8),
                title: "MDN: Fetch API",
                url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API",
                type: "DOCUMENTATION",
                description: "Reference for browser network requests.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 9),
            title: "Complete a personal readiness review",
            description: "List what you can explain confidently and what you want to practise next.",
            type: "ASSESSMENT",
            sortOrder: 3,
            estimatedMinutes: 30,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 9),
                title: "WAI: Introduction to accessibility",
                url: "https://www.w3.org/WAI/fundamentals/accessibility-intro/",
                type: "DOCUMENTATION",
                description: "Accessible design fundamentals worth revisiting.",
                sortOrder: 1,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: fixedId("d1", 2),
    roleKey: "backend-engineer",
    roleName: ROADMAP_ROLE_LABELS["backend-engineer"],
    description:
      "A staged backend path covering data modelling, HTTP APIs, service work, testing, and security review.",
    milestones: [
      {
        id: fixedId("d2", 4),
        title: "Backend foundations",
        description:
          "Outcomes: model relational data, describe an HTTP request lifecycle, and apply authentication basics.",
        sortOrder: 1,
        estimatedDays: 14,
        tasks: [
          {
            id: fixedId("d3", 10),
            title: "Model relational data",
            description: "Design a small schema with entities, keys, and one explicit relationship.",
            type: "LEARNING",
            sortOrder: 1,
            estimatedMinutes: 90,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 10),
                title: "PostgreSQL: DDL basics",
                url: "https://www.postgresql.org/docs/current/ddl-basics.html",
                type: "DOCUMENTATION",
                description: "Official tables, keys, and inheritance reference.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 11),
            title: "Design an HTTP API",
            description: "Write down routes, methods, status codes, and request shapes for a small feature.",
            type: "PRACTICE",
            sortOrder: 2,
            estimatedMinutes: 90,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 11),
                title: "MDN: Overview of HTTP",
                url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview",
                type: "DOCUMENTATION",
                description: "Official HTTP concepts and message flow.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 12),
            title: "Review authentication basics",
            description: "Compare session and token handling, and list three mistakes to avoid.",
            type: "LEARNING",
            sortOrder: 3,
            estimatedMinutes: 60,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 12),
                title: "OWASP: Authentication Cheat Sheet",
                url: "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html",
                type: "DOCUMENTATION",
                description: "Security guidance for authentication design.",
                sortOrder: 1,
              },
            ],
          },
        ],
      },
      {
        id: fixedId("d2", 5),
        title: "Service implementation",
        description:
          "Outcomes: implement one small service, validate input, handle errors predictably, and test a core flow.",
        sortOrder: 2,
        estimatedDays: 21,
        tasks: [
          {
            id: fixedId("d3", 13),
            title: "Build one small service",
            description: "Create a focused service with a clear boundary and one persistent resource.",
            type: "PROJECT",
            sortOrder: 1,
            estimatedMinutes: 240,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 13),
                title: "Node.js: Introduction to Node.js",
                url: "https://nodejs.org/en/learn/getting-started/introduction-to-nodejs",
                type: "DOCUMENTATION",
                description: "Official Node.js learning path.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 14),
            title: "Add validation and error handling",
            description: "Validate request input and return stable, readable error responses.",
            type: "PRACTICE",
            sortOrder: 2,
            estimatedMinutes: 120,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 14),
                title: "OWASP: Input Validation Cheat Sheet",
                url: "https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html",
                type: "DOCUMENTATION",
                description: "Practical input validation guidance.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 15),
            title: "Test a core flow",
            description: "Add tests for one success path and one validation or authorization failure.",
            type: "ASSESSMENT",
            sortOrder: 3,
            estimatedMinutes: 120,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 15),
                title: "Jest: Getting started",
                url: "https://jestjs.io/docs/getting-started",
                type: "DOCUMENTATION",
                description: "Official test runner setup guide.",
                sortOrder: 1,
              },
            ],
          },
        ],
      },
      {
        id: fixedId("d2", 6),
        title: "Backend readiness",
        description:
          "Outcomes: explain design trade-offs, review a security checklist, and state what you would improve next.",
        sortOrder: 3,
        estimatedDays: 10,
        tasks: [
          {
            id: fixedId("d3", 16),
            title: "Explain a service design",
            description: "Describe one boundary, one data decision, and one failure mode in your service.",
            type: "PRACTICE",
            sortOrder: 1,
            estimatedMinutes: 45,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 16),
                title: "The Twelve-Factor App",
                url: "https://12factor.net/",
                type: "DOCUMENTATION",
                description: "Reference for service design conventions.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 17),
            title: "Review a security checklist",
            description: "Check authorization, input validation, secret handling, and error disclosure.",
            type: "ASSESSMENT",
            sortOrder: 2,
            estimatedMinutes: 60,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 17),
                title: "OWASP Cheat Sheet Series",
                url: "https://cheatsheetseries.owasp.org/",
                type: "DOCUMENTATION",
                description: "Collection of practical application security checklists.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 18),
            title: "Complete a personal readiness review",
            description: "Record which backend topics are clear and which need more deliberate practice.",
            type: "ASSESSMENT",
            sortOrder: 3,
            estimatedMinutes: 30,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 18),
                title: "PostgreSQL: Tutorial",
                url: "https://www.postgresql.org/docs/current/tutorial.html",
                type: "DOCUMENTATION",
                description: "Official relational database tutorial.",
                sortOrder: 1,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: fixedId("d1", 3),
    roleKey: "full-stack-engineer",
    roleName: ROADMAP_ROLE_LABELS["full-stack-engineer"],
    description:
      "A staged full-stack path covering client-server contracts, one end-to-end feature, and readiness review.",
    milestones: [
      {
        id: fixedId("d2", 7),
        title: "End-to-end foundations",
        description:
          "Outcomes: trace a feature across client and server, define a data contract, and protect an authenticated route.",
        sortOrder: 1,
        estimatedDays: 14,
        tasks: [
          {
            id: fixedId("d3", 19),
            title: "Map a feature across client and server",
            description: "Draw the path from a user action to persistent data and back to the interface.",
            type: "LEARNING",
            sortOrder: 1,
            estimatedMinutes: 60,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 19),
                title: "Next.js: App Router documentation",
                url: "https://nextjs.org/docs/app",
                type: "DOCUMENTATION",
                description: "Official App Router concepts and conventions.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 20),
            title: "Create a shared data contract",
            description: "Write request and response shapes for one feature before implementing it.",
            type: "PRACTICE",
            sortOrder: 2,
            estimatedMinutes: 90,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 20),
                title: "OpenAPI specification",
                url: "https://www.openapis.org/",
                type: "DOCUMENTATION",
                description: "Reference for describing HTTP APIs.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 21),
            title: "Secure an authenticated route",
            description: "Check session access, ownership scope, and failure responses for one route.",
            type: "ASSESSMENT",
            sortOrder: 3,
            estimatedMinutes: 75,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 21),
                title: "MDN: Cookies",
                url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies",
                type: "DOCUMENTATION",
                description: "Reference for browser cookie behaviour.",
                sortOrder: 1,
              },
            ],
          },
        ],
      },
      {
        id: fixedId("d2", 8),
        title: "Integrated feature work",
        description:
          "Outcomes: ship one end-to-end feature, show loading and error states, and prepare a simple deployment checklist.",
        sortOrder: 2,
        estimatedDays: 21,
        tasks: [
          {
            id: fixedId("d3", 22),
            title: "Build one end-to-end feature",
            description: "Implement a small feature that writes data and renders the saved result.",
            type: "PROJECT",
            sortOrder: 1,
            estimatedMinutes: 300,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 22),
                title: "Next.js: Deploying",
                url: "https://nextjs.org/docs/app/building-your-application/deploying",
                type: "DOCUMENTATION",
                description: "Official deployment guidance for Next.js apps.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 23),
            title: "Handle loading and error states",
            description: "Add accessible pending, empty, and failure states to the feature you built.",
            type: "PRACTICE",
            sortOrder: 2,
            estimatedMinutes: 90,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 23),
                title: "web.dev: Learn accessibility",
                url: "https://web.dev/learn/accessibility/",
                type: "COURSE",
                description: "Practical accessibility lessons for web interfaces.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 24),
            title: "Write a deployment checklist",
            description: "List environment variables, database steps, health checks, and rollback notes.",
            type: "ASSESSMENT",
            sortOrder: 3,
            estimatedMinutes: 60,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 24),
                title: "The Twelve-Factor App: Config",
                url: "https://12factor.net/config",
                type: "DOCUMENTATION",
                description: "Reference for strict environment configuration.",
                sortOrder: 1,
              },
            ],
          },
        ],
      },
      {
        id: fixedId("d2", 9),
        title: "Full-stack readiness",
        description:
          "Outcomes: walk through a feature decision, review quality risks, and identify the next practice area.",
        sortOrder: 3,
        estimatedDays: 10,
        tasks: [
          {
            id: fixedId("d3", 25),
            title: "Walk through a feature decision",
            description: "Explain one trade-off across interface, API, and data layers.",
            type: "PRACTICE",
            sortOrder: 1,
            estimatedMinutes: 45,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 25),
                title: "React: Server Components",
                url: "https://react.dev/reference/rsc/server-components",
                type: "DOCUMENTATION",
                description: "Official reference for server component boundaries.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 26),
            title: "Review code quality risks",
            description: "Check validation, ownership, error handling, and accessibility in your feature.",
            type: "ASSESSMENT",
            sortOrder: 2,
            estimatedMinutes: 60,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 26),
                title: "MDN: Web accessibility",
                url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility",
                type: "DOCUMENTATION",
                description: "Reference for accessible web development.",
                sortOrder: 1,
              },
            ],
          },
          {
            id: fixedId("d3", 27),
            title: "Complete a personal readiness review",
            description: "Summarise what is ready to demonstrate and what still needs practice.",
            type: "ASSESSMENT",
            sortOrder: 3,
            estimatedMinutes: 30,
            isRequired: true,
            resources: [
              {
                id: fixedId("d4", 27),
                title: "PostgreSQL: Tutorial",
                url: "https://www.postgresql.org/docs/current/tutorial.html",
                type: "DOCUMENTATION",
                description: "Reference for revisiting relational data basics.",
                sortOrder: 1,
              },
            ],
          },
        ],
      },
    ],
  },
];

export const CURATED_ROADMAP_IDS: string[] = CURATED_ROADMAPS.map((roadmap) => roadmap.id);

export function isRoadmapRoleKey(value: string): value is RoadmapRoleKey {
  return (ROADMAP_ROLE_KEYS as readonly string[]).includes(value);
}

export function isRoadmapStatus(value: string): value is RoadmapStatusValue {
  return (ROADMAP_STATUSES as readonly string[]).includes(value);
}

export function isTaskStatus(value: string): value is TaskStatusValue {
  return (TASK_STATUSES as readonly string[]).includes(value);
}

export function isResourceType(value: string): value is ResourceTypeValue {
  return (RESOURCE_TYPES as readonly string[]).includes(value);
}
