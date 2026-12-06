# Interview preparation API contract

Version: `1.0` · Feature: Interview Preparation (P0)

All endpoints require a Better Auth session cookie. Curated question sets are global and public; practice sessions, answers, and feedback are scoped to the authenticated user and to a workspace the user can access. User and tenant IDs are taken from the session or stored records; no user or tenant query parameter is accepted.

CareerOS stores practice answers and self-assessments for the user's own review. It does not predict hiring outcomes, send answers, or submit applications. Timed sessions allow three minutes per question from `startedAt`; the timer never auto-submits. No AI feedback, JD-generated questions, voice interviews, external calendar sync, or notifications are provided in this feature.

The examples use illustrative UUIDs and text. Curated question sets are seeded with fixed UUIDs; no sample user sessions or answers are seeded. Several example responses are abbreviated to show only the fields relevant to that operation; live responses include every field in the resource shape.

## Conventions

Success responses:

```ts
{
  data: T;
  meta: {
    requestId: string;
    page?: number;
    pageSize?: number;
    total?: number;
    totalPages?: number;
  };
}
```

Error responses:

```ts
{
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
    requestId: string;
  };
}
```

### Common status codes

| Status | Meaning |
|---|---|
| `200` | Read, start, status update, answer save, or self-assessment succeeded. |
| `201` | A practice session and its answers were created. |
| `401` | No valid session. |
| `404` | Question set, session, or answer does not exist for this user. |
| `409` | Operation conflicts with the current session state. |
| `422` | Request body, path ID, or query parameter failed validation. |
| `500` | Unexpected server or database failure. |

### Common possible errors

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No valid session. |
| `VALIDATION_ERROR` | 422 | Invalid body, path ID, or query parameter. `details` contains field-level messages. |
| `NOT_FOUND` | 404 | Resource does not exist for this user. |
| `CONFLICT` | 409 | Session state does not allow the requested operation. |
| `INTERNAL_ERROR` | 500 | Unexpected failure. |

### Validation rules

| Input | Rule |
|---|---|
| Question set ID path parameter | UUID identifying one of the three curated public sets. |
| Session ID path parameter | UUID of a session owned by the user. |
| Answer ID path parameter | UUID of an answer belonging to that session. |
| `q` (list filters) | Optional trimmed string, at most 120 characters. |
| `role`, `topic` | Optional trimmed strings, at most 100 characters; `ALL` means no filter. |
| `difficulty` | `ALL` or `EASY`, `MEDIUM`, `HARD`. Defaults to `ALL`. |
| `status` (list filter) | `ALL` or `SCHEDULED`, `IN_PROGRESS`, `COMPLETED`, `CANCELED`. Defaults to `ALL`. |
| `mode` | `TEXT` or `TIMED`. `MOCK` exists in the database enum but is not offered by this feature. Defaults to `TEXT`. |
| `page` | Integer >= 1. Defaults to `1`. |
| `pageSize` | Integer from 1 to 50. Defaults to `10`. |
| `questionSetId` | Optional UUID of a curated set. Empty string is treated as absent. |
| `customPrompt` | Optional trimmed string, at most 1,000 characters. Empty string is treated as absent. Exactly one of `questionSetId` and `customPrompt` is required. |
| `title` | Optional trimmed string, at most 255 characters. Falls back to the set name or `Custom interview practice`. |
| `applicationId` | Optional UUID for an application owned by the user. Empty string is treated as absent. |
| `status` (update) | `COMPLETED` or `CANCELED` only. `SCHEDULED` and `IN_PROGRESS` are assigned by the start action. |
| STAR fields (`situation`, `task`, `action`, `result`, `reflection`) | Required trimmed strings, at most 2,000 characters each. |
| `timeSpentSec` | Integer from 0 to 36,000. |
| Self-assessment ratings (`clarity`, `relevance`, `evidence`, `confidence`) | Integers from 1 to 5. |
| `notes` (self-assessment) | Optional trimmed string, at most 2,000 characters. |

### Resource shapes

`QuestionSetListItem`:

```ts
{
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
}
```

`QuestionSetDetail` extends `QuestionSetListItem` with `questions: InterviewQuestionView[]`, where each question has `id`, `prompt`, `category`, `difficulty`, `difficultyLabel`, `difficultyVariant`, and `tags`.

`InterviewSessionListItem`:

```ts
{
  id: string;
  title: string;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELED";
  statusLabel: string;
  statusVariant: string;
  mode: "TEXT" | "TIMED";
  modeLabel: string;
  applicationTitle: string | null;
  questionSetName: string | null;
  questionCount: number;
  answeredCount: number;
  assessedCount: number;
  createdLabel: string;
  updatedLabel: string;
}
```

`InterviewSessionDetail` extends `InterviewSessionListItem` with `applicationId`, `questionSetId`, `durationSec`, `startedAtIso`, `answers`, and `safetyReminder`.

`InterviewAnswerView` has `id`, `prompt`, `star` (`situation`, `task`, `action`, `result`, `reflection`, or `null`), `answer` (rendered STAR text), `timeSpentSec`, `updatedLabel`, and `feedback`.

`InterviewFeedbackView` has `id`, `overallScore`, `createdLabel`, and a versioned `rubric` with `schemaVersion: "1"`, four `criteria` ratings, `overallScore`, `formula: "Average of four 1-5 ratings"`, and optional `notes`.

`selfRating` on an answer stores `{ schemaVersion: "1", star: { ... }, savedAt: ISO }`. Self-assessment writes replace the prior `SELF` feedback row for that answer in one transaction.

---

## 1. List curated question sets

- **Method:** `GET`
- **Route:** `/api/interviews/question-sets?q=&role=&topic=&difficulty=&page=&pageSize=`
- **Authentication:** Better Auth session cookie.
- **Request Body:** None.
- **Response:** `200` with a `QuestionSetList` (`items`, `total`, `page`, `pageSize`, `totalPages`, `query`) plus paging metadata.
- **Validation:** `q` <= 120 characters; `role` and `topic` <= 100 characters; `difficulty` is `ALL`/`EASY`/`MEDIUM`/`HARD`; `page` >= 1; `pageSize` 1–50. Unknown enum values fall back to `ALL` for filters.
- **Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.
- **Status Codes:** `200`, `401`, `422`, `500`.

Example request:

```bash
curl -b cookies.txt 'http://localhost:3000/api/interviews/question-sets?role=ALL&difficulty=MEDIUM&page=1'
```

Example response (`200`):

```json
{
  "data": {
    "items": [
      {
        "id": "a0000001-0001-4001-8001-000000000001",
        "name": "Behavioral core",
        "roleName": "Any role",
        "category": "Behavioral",
        "roleLabel": "Any role",
        "questionCount": 4,
        "easyCount": 1,
        "mediumCount": 2,
        "hardCount": 1,
        "topics": ["Accountability", "Collaboration", "Learning", "Prioritisation"],
        "updatedLabel": "26 Nov, 10:30"
      }
    ],
    "total": 3,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1,
    "query": { "q": "", "role": "ALL", "topic": "ALL", "difficulty": "MEDIUM", "page": 1, "pageSize": 10 }
  },
  "meta": { "requestId": "req_01", "page": 1, "pageSize": 10, "total": 3, "totalPages": 1 }
}
```

## 2. Get one curated question set

- **Method:** `GET`
- **Route:** `/api/interviews/question-sets/{id}`
- **Authentication:** Better Auth session cookie.
- **Request Body:** None.
- **Response:** `200` with a `QuestionSetDetail`.
- **Validation:** `id` must be a UUID for one of the curated public sets.
- **Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.
- **Status Codes:** `200`, `401`, `404`, `422`, `500`.

Example request:

```bash
curl -b cookies.txt 'http://localhost:3000/api/interviews/question-sets/a0000002-0002-4002-8002-000000000002'
```

Example response (`200`):

```json
{
  "data": {
    "id": "a0000002-0002-4002-8002-000000000002",
    "name": "Frontend engineer",
    "roleName": "Frontend Engineer",
    "category": "Technical",
    "roleLabel": "Frontend Engineer",
    "questionCount": 4,
    "easyCount": 0,
    "mediumCount": 2,
    "hardCount": 2,
    "topics": ["Accessibility", "Architecture", "Performance", "React"],
    "updatedLabel": "26 Nov, 10:30",
    "questions": [
      {
        "id": "b0000005-0005-4005-8005-000000000005",
        "prompt": "Walk through how you would debug a form that loses input state on every keystroke.",
        "category": "React",
        "difficulty": "MEDIUM",
        "difficultyLabel": "Medium",
        "difficultyVariant": "warning",
        "tags": ["react", "debugging"]
      }
    ]
  },
  "meta": { "requestId": "req_02" }
}
```

## 3. List practice sessions

- **Method:** `GET`
- **Route:** `/api/interviews/sessions?q=&status=&mode=&page=&pageSize=`
- **Authentication:** Better Auth session cookie.
- **Request Body:** None.
- **Response:** `200` with an `InterviewSessionList` plus paging metadata.
- **Validation:** `q` <= 120 characters; `status` is `ALL` or one session status; `mode` is `ALL`, `TEXT`, or `TIMED`; `page` >= 1; `pageSize` 1–50. Only sessions owned by the user in accessible workspaces are returned.
- **Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.
- **Status Codes:** `200`, `401`, `422`, `500`.

Example request:

```bash
curl -b cookies.txt 'http://localhost:3000/api/interviews/sessions?status=IN_PROGRESS'
```

Example response (`200`):

```json
{
  "data": {
    "items": [
      {
        "id": "c0000001-0001-4001-8001-000000000001",
        "title": "Behavioral core practice",
        "status": "IN_PROGRESS",
        "statusLabel": "In progress",
        "statusVariant": "default",
        "mode": "TEXT",
        "modeLabel": "Untimed text",
        "applicationTitle": null,
        "questionSetName": "Behavioral core",
        "questionCount": 4,
        "answeredCount": 1,
        "assessedCount": 0,
        "createdLabel": "26 Nov, 10:35",
        "updatedLabel": "26 Nov, 10:36"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1,
    "query": { "q": "", "status": "IN_PROGRESS", "mode": "ALL", "page": 1, "pageSize": 10 }
  },
  "meta": { "requestId": "req_03", "page": 1, "pageSize": 10, "total": 1, "totalPages": 1 }
}
```

## 4. Create a practice session

- **Method:** `POST`
- **Route:** `/api/interviews/sessions`
- **Authentication:** Better Auth session cookie.
- **Request Body:** `{ "questionSetId"?: string, "customPrompt"?: string, "title"?: string, "mode"?: "TEXT" | "TIMED", "applicationId"?: string }`. Exactly one of `questionSetId` and `customPrompt` is required.
- **Response:** `201` with `{ id, session: InterviewSessionDetail }`. The session is `SCHEDULED` with one answer row per question and is not started automatically.
- **Validation:** See the validation rules above. `questionSetId` must be a curated public set; `applicationId` must reference an owned, non-deleted, non-archived application. Empty strings are treated as absent.
- **Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.
- **Status Codes:** `201`, `401`, `404`, `422`, `500`.

Example request:

```bash
curl -b cookies.txt -X POST 'http://localhost:3000/api/interviews/sessions' \
  -H 'Content-Type: application/json' \
  -d '{"questionSetId":"a0000001-0001-4001-8001-000000000001","mode":"TIMED","title":"Behavioral rehearsal"}'
```

Example response (`201`):

```json
{
  "data": {
    "id": "c0000001-0001-4001-8001-000000000001",
    "session": {
      "id": "c0000001-0001-4001-8001-000000000001",
      "title": "Behavioral rehearsal",
      "status": "SCHEDULED",
      "statusLabel": "Scheduled",
      "mode": "TIMED",
      "modeLabel": "Timed practice",
      "questionSetId": "a0000001-0001-4001-8001-000000000001",
      "questionCount": 4,
      "answeredCount": 0,
      "assessedCount": 0,
      "durationSec": 720,
      "startedAtIso": null,
      "answers": [
        {
          "id": "d0000001-0001-4001-8001-000000000001",
          "prompt": "Tell me about a time you had to learn something quickly to solve a problem.",
          "star": null,
          "answer": "",
          "timeSpentSec": 0,
          "feedback": null
        }
      ],
      "safetyReminder": "CareerOS stores practice answers for your own review. It does not predict hiring outcomes, send answers, or submit applications."
    }
  },
  "meta": { "requestId": "req_04" }
}
```

## 5. Get one practice session

- **Method:** `GET`
- **Route:** `/api/interviews/sessions/{id}`
- **Authentication:** Better Auth session cookie.
- **Request Body:** None.
- **Response:** `200` with an `InterviewSessionDetail`, including all answers and self-assessments.
- **Validation:** `id` must be a UUID of a session owned by the user.
- **Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.
- **Status Codes:** `200`, `401`, `404`, `422`, `500`.

Example request:

```bash
curl -b cookies.txt 'http://localhost:3000/api/interviews/sessions/c0000001-0001-4001-8001-000000000001'
```

Example response (`200`):

```json
{
  "data": {
    "id": "c0000001-0001-4001-8001-000000000001",
    "title": "Behavioral rehearsal",
    "status": "SCHEDULED",
    "statusLabel": "Scheduled",
    "mode": "TIMED",
    "modeLabel": "Timed practice",
    "questionCount": 4,
    "answeredCount": 0,
    "assessedCount": 0,
    "durationSec": 720,
    "startedAtIso": null,
    "answers": [
      {
        "id": "d0000001-0001-4001-8001-000000000001",
        "prompt": "Tell me about a time you had to learn something quickly to solve a problem.",
        "star": null,
        "answer": "",
        "timeSpentSec": 0,
        "updatedLabel": "26 Nov, 10:35",
        "feedback": null
      }
    ],
    "safetyReminder": "CareerOS stores practice answers for your own review. It does not predict hiring outcomes, send answers, or submit applications."
  },
  "meta": { "requestId": "req_05" }
}
```

## 6. Update a practice session status

- **Method:** `PATCH`
- **Route:** `/api/interviews/sessions/{id}`
- **Authentication:** Better Auth session cookie.
- **Request Body:** `{ "status": "COMPLETED" | "CANCELED" }`.
- **Response:** `200` with the updated `InterviewSessionDetail`.
- **Validation:** `id` must be a session UUID; `status` must be `COMPLETED` or `CANCELED`. `COMPLETED` requires an `IN_PROGRESS` session. `CANCELED` is rejected for already closed sessions.
- **Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.
- **Status Codes:** `200`, `401`, `404`, `409`, `422`, `500`.

Example request:

```bash
curl -b cookies.txt -X PATCH 'http://localhost:3000/api/interviews/sessions/c0000001-0001-4001-8001-000000000001' \
  -H 'Content-Type: application/json' \
  -d '{"status":"CANCELED"}'
```

Example response (`200`):

```json
{
  "data": {
    "id": "c0000001-0001-4001-8001-000000000001",
    "status": "CANCELED",
    "statusLabel": "Canceled",
    "completedAt": null
  },
  "meta": { "requestId": "req_06" }
}
```

## 7. Start a practice session

- **Method:** `POST`
- **Route:** `/api/interviews/sessions/{id}/start`
- **Authentication:** Better Auth session cookie.
- **Request Body:** None.
- **Response:** `200` with the updated `InterviewSessionDetail`. `status` becomes `IN_PROGRESS` and `startedAtIso` is set to the current time.
- **Validation:** `id` must be a `SCHEDULED` session owned by the user.
- **Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.
- **Status Codes:** `200`, `401`, `404`, `409`, `422`, `500`.

Example request:

```bash
curl -b cookies.txt -X POST 'http://localhost:3000/api/interviews/sessions/c0000001-0001-4001-8001-000000000001/start'
```

Example response (`200`):

```json
{
  "data": {
    "id": "c0000001-0001-4001-8001-000000000001",
    "status": "IN_PROGRESS",
    "statusLabel": "In progress",
    "startedAtIso": "2026-11-26T10:40:00.000Z",
    "durationSec": 720
  },
  "meta": { "requestId": "req_07" }
}
```

## 8. Complete a practice session

- **Method:** `POST`
- **Route:** `/api/interviews/sessions/{id}/complete`
- **Authentication:** Better Auth session cookie.
- **Request Body:** None.
- **Response:** `200` with the updated `InterviewSessionDetail`. `status` becomes `COMPLETED` and `completedAt` is set.
- **Validation:** `id` must be an `IN_PROGRESS` session owned by the user.
- **Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.
- **Status Codes:** `200`, `401`, `404`, `409`, `422`, `500`.

Example request:

```bash
curl -b cookies.txt -X POST 'http://localhost:3000/api/interviews/sessions/c0000001-0001-4001-8001-000000000001/complete'
```

Example response (`200`):

```json
{
  "data": {
    "id": "c0000001-0001-4001-8001-000000000001",
    "status": "COMPLETED",
    "statusLabel": "Completed",
    "answeredCount": 4
  },
  "meta": { "requestId": "req_08" }
}
```

## 9. Save a STAR answer

- **Method:** `POST`
- **Route:** `/api/interviews/sessions/{id}/answers/{answerId}`
- **Authentication:** Better Auth session cookie.
- **Request Body:** `{ "situation": string, "task": string, "action": string, "result": string, "reflection": string, "timeSpentSec": number }`.
- **Response:** `200` with the updated `InterviewSessionDetail`. The answer's `answer` text is rendered from the five STAR sections and `selfRating` stores the versioned envelope.
- **Validation:** All five STAR fields are required, trimmed, and <= 2,000 characters. `timeSpentSec` is an integer from 0 to 36,000. The session must be `IN_PROGRESS` and the answer must belong to that session.
- **Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.
- **Status Codes:** `200`, `401`, `404`, `409`, `422`, `500`.

Example request:

```bash
curl -b cookies.txt -X POST 'http://localhost:3000/api/interviews/sessions/c0000001-0001-4001-8001-000000000001/answers/d0000001-0001-4001-8001-000000000001' \
  -H 'Content-Type: application/json' \
  -d '{"situation":"A form lost input state.","task":"I owned the fix.","action":"I moved state into the form controller.","result":"Inputs stayed stable.","reflection":"I would test rerenders earlier.","timeSpentSec":95}'
```

Example response (`200`):

```json
{
  "data": {
    "id": "c0000001-0001-4001-8001-000000000001",
    "answeredCount": 1,
    "answers": [
      {
        "id": "d0000001-0001-4001-8001-000000000001",
        "star": {
          "situation": "A form lost input state.",
          "task": "I owned the fix.",
          "action": "I moved state into the form controller.",
          "result": "Inputs stayed stable.",
          "reflection": "I would test rerenders earlier."
        },
        "answer": "Situation: A form lost input state.\n\nTask: I owned the fix.",
        "timeSpentSec": 95,
        "feedback": null
      }
    ]
  },
  "meta": { "requestId": "req_09" }
}
```

## 10. Save a structured self-assessment

- **Method:** `POST`
- **Route:** `/api/interviews/sessions/{id}/feedback/{answerId}`
- **Authentication:** Better Auth session cookie.
- **Request Body:** `{ "clarity": number, "relevance": number, "evidence": number, "confidence": number, "notes"?: string }`.
- **Response:** `200` with the updated `InterviewSessionDetail`. One `SELF` feedback row replaces any prior `SELF` row for that answer in a transaction.
- **Validation:** Each rating is an integer from 1 to 5; `notes` is trimmed and <= 2,000 characters. The session must be `IN_PROGRESS`, the answer must belong to it, and the STAR answer must already be saved.
- **Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.
- **Status Codes:** `200`, `401`, `404`, `409`, `422`, `500`.

Example request:

```bash
curl -b cookies.txt -X POST 'http://localhost:3000/api/interviews/sessions/c0000001-0001-4001-8001-000000000001/feedback/d0000001-0001-4001-8001-000000000001' \
  -H 'Content-Type: application/json' \
  -d '{"clarity":4,"relevance":5,"evidence":3,"confidence":4,"notes":"Add a measurable outcome."}'
```

Example response (`200`):

```json
{
  "data": {
    "id": "c0000001-0001-4001-8001-000000000001",
    "assessedCount": 1,
    "answers": [
      {
        "id": "d0000001-0001-4001-8001-000000000001",
        "feedback": {
          "id": "e0000001-0001-4001-8001-000000000001",
          "overallScore": 4,
          "createdLabel": "26 Nov, 10:42",
          "rubric": {
            "schemaVersion": "1",
            "criteria": [
              { "key": "clarity", "label": "Clarity", "rating": 4, "maxRating": 5 },
              { "key": "relevance", "label": "Relevance", "rating": 5, "maxRating": 5 },
              { "key": "evidence", "label": "Evidence", "rating": 3, "maxRating": 5 },
              { "key": "confidence", "label": "Confidence", "rating": 4, "maxRating": 5 }
            ],
            "overallScore": 4,
            "formula": "Average of four 1-5 ratings",
            "notes": "Add a measurable outcome."
          }
        }
      }
    ]
  },
  "meta": { "requestId": "req_10" }
}
```
