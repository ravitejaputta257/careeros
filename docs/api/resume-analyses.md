# Resume analyses API contract

Version: `1.0` · Feature: AI Resume Analyzer (P0)

All endpoints require a Better Auth session cookie. A resume and every analysis artifact are scoped to the authenticated user and to a workspace the user can access. User and tenant IDs are always taken from the session and stored records; no user or tenant query parameter is accepted.

The analyzer is evidence-first. It reads the selected resume version, an optional target role, and optional job-description text. It never edits the resume unless the client calls the explicit save endpoint. Job-description and note text are treated as untrusted reference data, never as instructions. The default provider is a deterministic, local rules engine. An optional HTTP-compatible provider is server-only and falls back to the deterministic result on any configuration, transport, or schema error. No model-training claim is made.

The examples below use illustrative UUIDs and content. No sample or synthetic analysis records are seeded.

## Conventions

JSON success responses use:

```ts
{
  data: T;
  meta: {
    requestId: string;
    tenantId?: string;
  };
}
```

Error responses use:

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
| `200` | Read, suggestion-state update, explicit save, or feedback submission succeeded. |
| `201` | An analysis artifact was created. |
| `401` | No valid session. |
| `404` | Resume, analysis, version, target role, suggestion, or resume section does not exist for this user. |
| `409` | The analyzed resume version is locked; duplicate it before saving a suggestion. |
| `422` | Request body, path ID, or query parameter failed validation. |
| `500` | Unexpected server or database failure. |

### Common possible errors

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No valid session. |
| `VALIDATION_ERROR` | 422 | Invalid body, path ID, or query parameter. `details` contains field-level messages. |
| `NOT_FOUND` | 404 | Resource does not exist for this user. |
| `CONFLICT` | 409 | The selected version is locked and cannot receive a saved suggestion. |
| `INTERNAL_ERROR` | 500 | Unexpected failure. |

### Validation rules

| Input | Rule |
|---|---|
| Resume ID / analysis ID path parameter | UUID. |
| Suggestion ID path parameter | 1–100 characters; only letters, numbers, `.`, `_`, and `-`. Deterministic suggestion IDs are stable slugs such as `weak-opening-rewrite`. |
| `versionId` | Required UUID for a resume version owned by the same user and resume. |
| `targetRoleId` | Optional UUID for a target role owned by the same user. Empty string is treated as absent for form submissions. |
| `jobDescription` | Optional string, trimmed, at most 12,000 characters. Either `targetRoleId` or non-empty `jobDescription` is required. |
| `notes` | Optional string, trimmed, at most 2,000 characters. Stored but never treated as verified fact. |
| `status` (suggestion) | One of `PENDING`, `ACCEPTED`, `EDITED`, `IGNORED`. `SAVED` is assigned only by the save endpoint. |
| `editedText` | Optional string, trimmed, at most 4,000 characters; required when status is `EDITED`. |
| `text` (save) | Optional string, trimmed, at most 4,000 characters; falls back to the suggestion's proposed text. |
| `verified` | Boolean, default `false`; must be `true` when the suggestion has `requiresVerification: true`. |
| `rating` | Integer from 1 to 5. |
| `comment` | Optional string, trimmed, at most 2,000 characters. |

### Resource shapes

`ResumeAnalysisListItem`:

```ts
{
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
}
```

`ResumeAnalysisDetail`:

```ts
{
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
}
```

`ResumeAnalysisContent` has `schemaVersion: "1"` and contains:

```ts
{
  target: {
    resumeId: string;
    versionId: string;
    targetRoleId?: string;
    targetRoleTitle?: string;
    jobDescriptionProvided: boolean;
    notes?: string;
  };
  generatedAt: string;
  provider: {
    key: string;
    name: string;
    model: string;
    mode: "deterministic" | "http";
    fallbackReason?: string;
  };
  prompt: { key: string; version: number };
  summary: {
    headline: string;
    overview: string;
    strengths: string[];
    priorityActions: string[];
  };
  scores: Array<{
    id: string;
    label: string;
    score: number;       // 0-100
    rationale: string;
    sourceIds: string[];
  }>;
  findings: Array<{
    id: string;
    category:
      | "clarity" | "relevance" | "structure" | "keyword_alignment"
      | "evidence_of_impact" | "gaps" | "truthfulness";
    severity: "high" | "medium" | "low" | "info";
    title: string;
    detail: string;
    sourceIds: string[];
  }>;
  suggestions: Array<{
    id: string;
    category: string;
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
  }>;
  uncertainties: Array<{ id: string; message: string; sourceIds: string[] }>;
  sources: AnalysisSourceView[];
  suggestionStates: Record<
    string,
    {
      status: "PENDING" | "ACCEPTED" | "EDITED" | "IGNORED" | "SAVED";
      editedText?: string;
      note?: string;
      updatedAt: string;
    }
  >;
}
```

`AnalysisSourceView`:

```ts
{
  id: string;                 // source fact UUID
  sourceType: "RESUME_VERSION" | "PROFILE_ITEM" | "APPLICATION"
    | "JOB_DESCRIPTION" | "INTERVIEW_ANSWER" | "ROADMAP_TASK" | "NOTE";
  label: string;
  excerpt: string;
}
```

`AnalysisFeedbackView`:

```ts
{
  id: string;
  type: "ACCEPT" | "EDIT" | "REJECT" | "RATE" | "REPORT";
  rating: number | null;
  comment: string | null;
  createdLabel: string;
}
```

Findings are observations. Suggestions are recommendations only. State changes to `ACCEPTED`, `EDITED`, or `IGNORED` update the analysis and record feedback but never change a resume section. Only an explicit save writes the resume, marks the suggestion `SAVED`, records `ACCEPT` feedback, and touches the version's `updatedAt`. Locked versions cannot receive saved suggestions.

---

## `GET /api/resumes/{id}/analyses`

### Method and route

`GET /api/resumes/{id}/analyses` with optional `?versionId={versionId}`.

### Authentication

Required. Only analyses belonging to the session user and the accessible workspace of the given resume are returned.

### Request body

None.

### Validation

| Query | Type | Default | Rules |
|---|---|---|---|
| `versionId` | UUID | none | When present, only analyses for that version of the given resume are returned. |

### Response

`200` with `{ data: { items: ResumeAnalysisListItem[], total: number }, meta }`, newest first.

### Possible errors

`AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```http
GET /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/analyses?versionId=9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f
Cookie: better-auth.session_token=...
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "6f0f0d0a-2f0b-4e8e-9c2b-111111111111",
        "title": "Resume analysis · Frontend Engineer",
        "versionId": "9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f",
        "statusLabel": "Needs review",
        "headline": "Evidence-first review for Frontend Engineer",
        "providerLabel": "CareerOS deterministic analyzer · local rules",
        "findingCount": 4,
        "suggestionCount": 7,
        "highPriorityCount": 0,
        "createdLabel": "26 Nov 2026, 03:06",
        "updatedLabel": "26 Nov 2026, 03:08",
        "targetRoleTitle": "Frontend Engineer",
        "jobDescriptionProvided": true
      }
    ],
    "total": 1
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `POST /api/resumes/{id}/analyses`

### Method and route

`POST /api/resumes/{id}/analyses`

### Authentication

Required. The resume must belong to the session user in an accessible workspace.

### Request body

```ts
{
  versionId: string;
  targetRoleId?: string;
  jobDescription?: string;
  notes?: string;
}
```

### Validation

`versionId` is required. At least one of `targetRoleId` or non-empty `jobDescription` is required. See the shared validation rules above for length and format limits.

### Response

`201` with `{ data: { id: string, analysis: ResumeAnalysisDetail }, meta }`. The artifact is created with status `NEEDS_REVIEW`; no suggestion is applied.

### Possible errors

`AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND` (resume, version, or target role), `INTERNAL_ERROR`.

### Status codes

`201`, `401`, `404`, `422`, `500`.

### Example request

```http
POST /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/analyses
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{
  "versionId": "9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f",
  "targetRoleId": "2c9f0c31-22ad-4c22-9a55-222222222222",
  "jobDescription": "Frontend engineer with TypeScript, Next.js, PostgreSQL and accessible UI work.",
  "notes": "Prepared for a junior frontend application."
}
```

### Example response

```json
{
  "data": {
    "id": "6f0f0d0a-2f0b-4e8e-9c2b-111111111111",
    "analysis": {
      "id": "6f0f0d0a-2f0b-4e8e-9c2b-111111111111",
      "resumeId": "3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01",
      "versionId": "9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f",
      "title": "Resume analysis · Frontend Engineer",
      "statusLabel": "Needs review",
      "content": {
        "schemaVersion": "1",
        "summary": {
          "headline": "Evidence-first review for Frontend Engineer",
          "overview": "The selected version has 4 visible sections. Findings and suggestions are separated.",
          "strengths": ["The resume includes measurable outcomes that can be checked."],
          "priorityActions": ["Rewrite the opening with an action you performed"]
        },
        "provider": {
          "key": "careeros-deterministic-v1",
          "name": "CareerOS deterministic analyzer",
          "model": "careeros-deterministic-v1",
          "mode": "deterministic"
        },
        "prompt": { "key": "resume-analysis-v1", "version": 1 },
        "suggestionStates": {}
      },
      "sources": [],
      "feedback": []
    }
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

The response above is abbreviated. `content` normally also includes `target`, `generatedAt`, `scores`, `findings`, `suggestions`, `uncertainties`, and `sources`.

---

## `GET /api/resumes/{id}/analyses/{analysisId}`

### Method and route

`GET /api/resumes/{id}/analyses/{analysisId}`

### Authentication

Required. Both the resume and the analysis must belong to the session user.

### Request body

None.

### Validation

Both path IDs must be UUIDs. The analysis must be a non-deleted `RESUME_ANALYSIS` artifact whose stored `target.resumeId` equals the path resume ID.

### Response

`200` with `{ data: ResumeAnalysisDetail, meta }`.

### Possible errors

`AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```http
GET /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/analyses/6f0f0d0a-2f0b-4e8e-9c2b-111111111111
Cookie: better-auth.session_token=...
```

### Example response

```json
{
  "data": {
    "id": "6f0f0d0a-2f0b-4e8e-9c2b-111111111111",
    "resumeId": "3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01",
    "versionId": "9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f",
    "title": "Resume analysis · Frontend Engineer",
    "statusLabel": "Needs review",
    "createdLabel": "26 Nov 2026, 03:06",
    "updatedLabel": "26 Nov 2026, 03:08",
    "content": {
      "schemaVersion": "1",
      "suggestionStates": {
        "weak-opening-rewrite": {
          "status": "ACCEPTED",
          "updatedAt": "2026-11-26T03:08:00.000Z"
        }
      }
    },
    "sources": [
      {
        "id": "9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f",
        "sourceType": "RESUME_VERSION",
        "label": "Resume version: Initial draft",
        "excerpt": "4 visible sections were used for this analysis."
      }
    ],
    "feedback": []
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

The `content` object above is abbreviated for readability.

---

## `POST /api/resumes/{id}/analyses/{analysisId}/suggestions/{suggestionId}/state`

### Method and route

`POST /api/resumes/{id}/analyses/{analysisId}/suggestions/{suggestionId}/state`

### Authentication

Required. The analysis and its parent resume must belong to the session user.

### Request body

```ts
{
  status: "PENDING" | "ACCEPTED" | "EDITED" | "IGNORED";
  editedText?: string;
  note?: string;
}
```

### Validation

`EDITED` requires non-empty `editedText`. `SAVED` cannot be set through this endpoint; it is assigned only by the save endpoint.

### Response

`200` with `{ data: { analysis: ResumeAnalysisDetail }, meta }`. The updated state appears in `content.suggestionStates[suggestionId]`. `ACCEPTED`, `EDITED`, and `IGNORED` also create `AIFeedback` records. The resume is not changed.

### Possible errors

`AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```http
POST /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/analyses/6f0f0d0a-2f0b-4e8e-9c2b-111111111111/suggestions/weak-opening-rewrite/state
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{ "status": "ACCEPTED", "note": "I will review the wording later." }
```

### Example response

```json
{
  "data": {
    "analysis": {
      "id": "6f0f0d0a-2f0b-4e8e-9c2b-111111111111",
      "content": {
        "schemaVersion": "1",
        "suggestionStates": {
          "weak-opening-rewrite": {
            "status": "ACCEPTED",
            "note": "I will review the wording later.",
            "updatedAt": "2026-11-26T03:08:00.000Z"
          }
        }
      }
    }
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

The `analysis` object above is abbreviated.

---

## `POST /api/resumes/{id}/analyses/{analysisId}/suggestions/{suggestionId}/save`

### Method and route

`POST /api/resumes/{id}/analyses/{analysisId}/suggestions/{suggestionId}/save`

### Authentication

Required. The analysis, its resume, the target version, and the target section must belong to the session user.

### Request body

```ts
{
  sectionId: string;
  text?: string;
  verified?: boolean;
}
```

### Validation

`sectionId` must be a UUID of a section in the analyzed version and must match the suggestion's target field: text suggestions go to `SUMMARY`/`CUSTOM`, skills suggestions to `SKILLS`, and bullet suggestions to `EXPERIENCE`/`PROJECTS`. When `requiresVerification` is true, `verified` must be `true`. An empty `text` falls back to the suggestion's proposed text.

### Response

`200` with `{ data: { analysis: ResumeAnalysisDetail }, meta }`. This is the only endpoint that changes resume content. It updates the section, sets the suggestion state to `SAVED`, records `ACCEPT` feedback, and touches the version's `updatedAt`.

### Possible errors

`AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT` (locked version), `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `409`, `422`, `500`.

### Example request

```http
POST /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/analyses/6f0f0d0a-2f0b-4e8e-9c2b-111111111111/suggestions/weak-opening-rewrite/save
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{
  "sectionId": "4b8b6a4b-3a0b-4b8b-9b6a-333333333333",
  "text": "Improved dashboard accessibility and performance",
  "verified": true
}
```

### Example response

```json
{
  "data": {
    "analysis": {
      "id": "6f0f0d0a-2f0b-4e8e-9c2b-111111111111",
      "content": {
        "schemaVersion": "1",
        "suggestionStates": {
          "weak-opening-rewrite": {
            "status": "SAVED",
            "editedText": "Improved dashboard accessibility and performance",
            "updatedAt": "2026-11-26T03:09:00.000Z"
          }
        }
      }
    }
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

The `analysis` object above is abbreviated.

---

## `POST /api/resumes/{id}/analyses/{analysisId}/feedback`

### Method and route

`POST /api/resumes/{id}/analyses/{analysisId}/feedback`

### Authentication

Required. The analysis must belong to the session user.

### Request body

```ts
{
  rating: number; // integer 1-5
  comment?: string;
}
```

### Validation

`rating` must be an integer from 1 to 5. `comment` is optional and trimmed, at most 2,000 characters.

### Response

`200` with `{ data: { analysis: ResumeAnalysisDetail }, meta }`. A `RATE` feedback record is appended.

### Possible errors

`AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```http
POST /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/analyses/6f0f0d0a-2f0b-4e8e-9c2b-111111111111/feedback
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{ "rating": 4, "comment": "The citations were useful; the keyword suggestions need more context." }
```

### Example response

```json
{
  "data": {
    "analysis": {
      "id": "6f0f0d0a-2f0b-4e8e-9c2b-111111111111",
      "feedback": [
        {
          "id": "8f1a6f7a-4c7d-4b0e-9c5f-444444444444",
          "type": "RATE",
          "rating": 4,
          "comment": "The citations were useful; the keyword suggestions need more context.",
          "createdLabel": "26 Nov 2026, 03:12"
        }
      ]
    }
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

The `analysis` object above is abbreviated.
