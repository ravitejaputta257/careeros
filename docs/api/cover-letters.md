# Cover letters API contract

Version: `1.0` · Feature: AI Cover Letter Generator (P0)

All endpoints require a Better Auth session cookie. Cover letters, resume versions, target roles, applications, and AI artifacts are scoped to the authenticated user and to a workspace the user can access. User and tenant IDs are taken from the session and stored records; no user or tenant query parameter is accepted.

Generation is grounded in the selected resume version, optional target role, optional linked application, and optional pasted job description. Job-description and note text are untrusted reference data, never instructions. The default provider is a deterministic local generator. An optional HTTP-compatible provider is server-only and falls back to deterministic generation on any configuration, transport, timeout, or schema error. No model-training claim is made.

CareerOS never sends, applies, or submits a letter. Copy and PDF export require explicit user verification and use the latest saved version.

The examples below use illustrative UUIDs and text. No sample or synthetic cover-letter records are seeded.

## Conventions

JSON success responses use:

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
| `200` | Read, save, status update, feedback submission, or PDF export succeeded. |
| `201` | A cover letter draft and its first version were created. |
| `401` | No valid session. |
| `404` | Cover letter, version, resume, resume version, target role, or application does not exist for this user. |
| `409` | Operation conflicts with the current draft state. |
| `422` | Request body, path ID, or query parameter failed validation. |
| `500` | Unexpected server or database failure. |

### Common possible errors

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No valid session. |
| `VALIDATION_ERROR` | 422 | Invalid body, path ID, or query parameter. `details` contains field-level messages. |
| `NOT_FOUND` | 404 | Resource does not exist for this user. |
| `CONFLICT` | 409 | Draft state does not allow the requested operation. |
| `INTERNAL_ERROR` | 500 | Unexpected failure. |

### Validation rules

| Input | Rule |
|---|---|
| Cover letter ID path parameter | UUID. |
| Version ID path parameter or `versionId` body field | UUID identifying a version of that letter. |
| `resumeId` | Required UUID for a resume owned by the user. |
| `versionId` (generation) | Required UUID for a version of the selected resume. |
| `targetRoleId` | Optional UUID for a target role owned by the user. Empty string is treated as absent. |
| `applicationId` | Optional UUID for an application owned by the user. Empty string is treated as absent. |
| `jobDescription` | Optional string, trimmed, at most 12,000 characters. Either `targetRoleId` or non-empty `jobDescription` is required. |
| `notes` | Optional string, trimmed, at most 2,000 characters. Stored but never treated as verified fact. |
| `tone` | One of `CONCISE`, `STANDARD`, `FORMAL`, `CONVERSATIONAL`, `ENTHUSIASTIC`. Defaults to `STANDARD`. |
| `length` | One of `SHORT`, `STANDARD`, `DETAILED`. Defaults to `STANDARD`. |
| `q` | Optional trimmed string, at most 120 characters. |
| `status` (list filter) | `ALL` or one of `DRAFT`, `GENERATED`, `REVIEWED`, `FINAL`, `ARCHIVED`. Defaults to `ALL`. |
| `page` | Integer >= 1. Defaults to `1`. |
| `pageSize` | Integer from 1 to 50. Defaults to `10`. |
| `subject` (save) | Optional trimmed string, at most 255 characters. Falls back to the generated subject. |
| `body` (save) | Required trimmed string, at most 12,000 characters. |
| `verified` (save) | Must be `true`. The user confirms every claim was checked before saving. |
| `status` (update) | One of `REVIEWED`, `FINAL`, `ARCHIVED`. `DRAFT` and `GENERATED` are assigned only by the system. |
| `title` | Required trimmed string, at most 255 characters. |
| `rating` | Integer from 1 to 5. |
| `comment` | Optional trimmed string, at most 2,000 characters. |

### Resource shapes

`CoverLetterListItem`:

```ts
{
  id: string;
  title: string;
  status: "DRAFT" | "GENERATED" | "REVIEWED" | "FINAL" | "ARCHIVED";
  statusLabel: string;
  statusVariant: string;
  companyName: string | null;
  jobTitle: string | null;
  applicationTitle: string | null;
  tone: string;
  toneLabel: string;
  length: string;
  lengthLabel: string;
  versionCount: number;
  finalVersionId: string | null;
  claimCount: number;
  placeholderCount: number;
  providerLabel: string;
  createdLabel: string;
  updatedLabel: string;
}
```

`CoverLetterDetail` extends `CoverLetterListItem` with:

```ts
{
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
}
```

`CoverLetterContent` has `schemaVersion: "1"` and contains `subject`, `body`, `claims`, `uncertainties`, `sources`, `target`, `generatedAt`, `provider`, `prompt`, and `needsVerification: true`. Every grounded claim carries one or more `sourceIds` that resolve to an entry in `sources`. Unsupported details remain claims of kind `placeholder` with empty `sourceIds`.

`CoverLetterVersionItem`:

```ts
{
  id: string;
  versionNumber: number;
  subject: string | null;
  body: string;
  tone: string;
  toneLabel: string;
  isFinal: boolean;
  sourceLabel: string;
  createdLabel: string;
}
```

---

## 1. List cover letters

**Method:** `GET`

**Route:** `/api/cover-letters`

**Authentication:** Required. Better Auth session cookie.

**Request Body:** None. Query parameters: `q`, `status`, `page`, `pageSize`.

**Response:** `200` with `data: CoverLetterList`.

```ts
{
  items: CoverLetterListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: { q: string; status: string; page: number; pageSize: number };
}
```

**Validation:** Query is parsed with `coverLetterListQuerySchema`; invalid values return field-level errors.

**Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.

**Status Codes:** `200`, `401`, `422`, `500`.

**Example Request:**

```http
GET /api/cover-letters?q=platform&status=REVIEWED&page=1&pageSize=10
Cookie: better-auth.session_token=...
```

**Example Response:**

```json
{
  "data": {
    "items": [
      {
        "id": "7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55",
        "title": "Cover letter · Northwind",
        "status": "REVIEWED",
        "statusLabel": "Reviewed",
        "statusVariant": "warning",
        "companyName": "Northwind",
        "jobTitle": "Platform Engineer",
        "applicationTitle": "Northwind · Platform Engineer",
        "tone": "STANDARD",
        "toneLabel": "Standard",
        "length": "STANDARD",
        "lengthLabel": "Standard",
        "versionCount": 2,
        "finalVersionId": null,
        "claimCount": 6,
        "placeholderCount": 3,
        "providerLabel": "CareerOS deterministic",
        "createdLabel": "26 Nov 2026, 10:12",
        "updatedLabel": "26 Nov 2026, 10:18"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1,
    "query": { "q": "platform", "status": "REVIEWED", "page": 1, "pageSize": 10 }
  },
  "meta": { "requestId": "req_...", "page": 1, "pageSize": 10, "total": 1, "totalPages": 1 }
}
```

---

## 2. Generate a cover letter draft

**Method:** `POST`

**Route:** `/api/cover-letters`

**Authentication:** Required. Better Auth session cookie.

**Request Body:**

```ts
{
  resumeId: string;
  versionId: string;
  targetRoleId?: string;
  applicationId?: string;
  jobDescription?: string;
  notes?: string;
  tone?: "CONCISE" | "STANDARD" | "FORMAL" | "CONVERSATIONAL" | "ENTHUSIASTIC";
  length?: "SHORT" | "STANDARD" | "DETAILED";
}
```

**Response:** `201` with `data: { id: string; coverLetter: CoverLetterDetail }`.

**Validation:** `coverLetterGenerationSchema`. At least one of `targetRoleId` or non-empty `jobDescription` must be supplied. Resume, version, role, and application must belong to the user. Provider failures fall back to deterministic generation rather than failing the request.

**Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

**Status Codes:** `201`, `401`, `404`, `422`, `500`.

**Example Request:**

```http
POST /api/cover-letters
Cookie: better-auth.session_token=...
Content-Type: application/json

{
  "resumeId": "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  "versionId": "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e",
  "targetRoleId": "3c4d5e6f-7a8b-4c9d-0e1f-2a3b4c5d6e7f",
  "applicationId": "4d5e6f7a-8b9c-4d0e-1f2a-3b4c5d6e7f8a",
  "jobDescription": "We are hiring a platform engineer with TypeScript and PostgreSQL experience.",
  "notes": "Confirm the hiring manager's name before sending.",
  "tone": "STANDARD",
  "length": "STANDARD"
}
```

**Example Response:**

```json
{
  "data": {
    "id": "7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55",
    "coverLetter": {
      "id": "7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55",
      "title": "Cover letter · Northwind",
      "status": "GENERATED",
      "versionCount": 1,
      "placeholderCount": 3,
      "content": {
        "schemaVersion": "1",
        "subject": "Application for the Platform Engineer role — Northwind",
        "body": "Dear Hiring Manager, I am writing to share my interest in this opportunity. I am applying for the Platform Engineer role at Northwind...",
        "claims": [],
        "uncertainties": [],
        "sources": [],
        "provider": { "key": "careeros-deterministic-v1", "mode": "deterministic" },
        "needsVerification": true
      }
    }
  },
  "meta": { "requestId": "req_..." }
}
```

---

## 3. Get a cover letter

**Method:** `GET`

**Route:** `/api/cover-letters/{id}`

**Authentication:** Required. Better Auth session cookie.

**Request Body:** None.

**Response:** `200` with `data: CoverLetterDetail`.

**Validation:** `id` must be a UUID for a non-deleted letter owned by the user.

**Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

**Status Codes:** `200`, `401`, `404`, `422`, `500`.

**Example Request:**

```http
GET /api/cover-letters/7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55
Cookie: better-auth.session_token=...
```

**Example Response:**

```json
{
  "data": {
    "id": "7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55",
    "title": "Cover letter · Northwind",
    "status": "GENERATED",
    "statusLabel": "Generated",
    "versionCount": 1,
    "versions": [
      {
        "id": "8a1e3f5b-2c47-4d90-a6b8-3e1f5c7a9d02",
        "versionNumber": 1,
        "subject": "Application for the Platform Engineer role — Northwind",
        "body": "Dear Hiring Manager, ...",
        "tone": "STANDARD",
        "isFinal": false,
        "sourceLabel": "Generated draft",
        "createdLabel": "26 Nov 2026, 10:12"
      }
    ],
    "safetyReminder": "Verify every claim, recipient name, company detail, and job title before copying, exporting, or sending. CareerOS never sends letters for you."
  },
  "meta": { "requestId": "req_..." }
}
```

---

## 4. Rename a cover letter

**Method:** `PATCH`

**Route:** `/api/cover-letters/{id}`

**Authentication:** Required. Better Auth session cookie.

**Request Body:** `{ "title": string }`.

**Response:** `200` with `data: CoverLetterDetail`.

**Validation:** `id` must be a UUID. `title` is trimmed and must be 1–255 characters.

**Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

**Status Codes:** `200`, `401`, `404`, `422`, `500`.

**Example Request:**

```http
PATCH /api/cover-letters/7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55
Cookie: better-auth.session_token=...
Content-Type: application/json

{ "title": "Northwind platform role — reviewed draft" }
```

**Example Response:**

```json
{
  "data": {
    "id": "7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55",
    "title": "Northwind platform role — reviewed draft",
    "status": "REVIEWED"
  },
  "meta": { "requestId": "req_..." }
}
```

---

## 5. Update letter status

**Method:** `POST`

**Route:** `/api/cover-letters/{id}/status`

**Authentication:** Required. Better Auth session cookie.

**Request Body:** `{ "status": "REVIEWED" | "FINAL" | "ARCHIVED" }`.

**Response:** `200` with `data: CoverLetterDetail`.

**Validation:** Only the three user-assignable statuses are accepted. `FINAL` requires at least one version. Setting a status other than `FINAL` clears any final-version flag. The partial unique index `cover_letter_versions_one_final_per_letter_uq` is respected by clearing old flags in the same transaction.

**Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

**Status Codes:** `200`, `401`, `404`, `409`, `422`, `500`.

**Example Request:**

```http
POST /api/cover-letters/7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55/status
Cookie: better-auth.session_token=...
Content-Type: application/json

{ "status": "FINAL" }
```

**Example Response:**

```json
{
  "data": {
    "id": "7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55",
    "status": "FINAL",
    "finalVersionId": "8a1e3f5b-2c47-4d90-a6b8-3e1f5c7a9d02"
  },
  "meta": { "requestId": "req_..." }
}
```

---

## 6. List versions

**Method:** `GET`

**Route:** `/api/cover-letters/{id}/versions`

**Authentication:** Required. Better Auth session cookie.

**Request Body:** None.

**Response:** `200` with `data: CoverLetterVersionItem[]`, ordered by descending version number.

**Validation:** `id` must be a UUID for a letter owned by the user.

**Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

**Status Codes:** `200`, `401`, `404`, `422`, `500`.

**Example Request:**

```http
GET /api/cover-letters/7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55/versions
Cookie: better-auth.session_token=...
```

**Example Response:**

```json
{
  "data": [
    {
      "id": "8a1e3f5b-2c47-4d90-a6b8-3e1f5c7a9d02",
      "versionNumber": 2,
      "subject": "Application for the Platform Engineer role — Northwind",
      "body": "Dear Hiring Manager, ...",
      "tone": "STANDARD",
      "isFinal": false,
      "sourceLabel": "Reviewed draft",
      "createdLabel": "26 Nov 2026, 10:18"
    }
  ],
  "meta": { "requestId": "req_..." }
}
```

---

## 7. Save an edited version

**Method:** `POST`

**Route:** `/api/cover-letters/{id}/versions`

**Authentication:** Required. Better Auth session cookie.

**Request Body:**

```ts
{
  subject?: string;
  body: string;
  verified: true;
}
```

**Response:** `200` with `data: CoverLetterDetail`.

**Validation:** `body` is required and at most 12,000 characters; `subject` is optional and at most 255 characters; `verified` must be `true`. The new version number is `latest.versionNumber + 1`. The letter status becomes `REVIEWED`, and an `ACCEPT` or `EDIT` feedback row is appended.

**Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

**Status Codes:** `200`, `401`, `404`, `409`, `422`, `500`.

**Example Request:**

```http
POST /api/cover-letters/7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55/versions
Cookie: better-auth.session_token=...
Content-Type: application/json

{
  "subject": "Application for the Platform Engineer role — Northwind",
  "body": "Dear Hiring Manager, ...",
  "verified": true
}
```

**Example Response:**

```json
{
  "data": {
    "id": "7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55",
    "status": "REVIEWED",
    "versionCount": 2,
    "versions": [
      {
        "versionNumber": 2,
        "subject": "Application for the Platform Engineer role — Northwind",
        "body": "Dear Hiring Manager, ...",
        "isFinal": false
      }
    ]
  },
  "meta": { "requestId": "req_..." }
}
```

---

## 8. Submit draft feedback

**Method:** `POST`

**Route:** `/api/cover-letters/{id}/feedback`

**Authentication:** Required. Better Auth session cookie.

**Request Body:** `{ "rating": number; "comment"?: string }`.

**Response:** `200` with `data: CoverLetterDetail`.

**Validation:** `rating` is an integer from 1 to 5. `comment` is optional and at most 2,000 characters. A `RATE` feedback row is appended to the AI artifact.

**Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

**Status Codes:** `200`, `401`, `404`, `422`, `500`.

**Example Request:**

```http
POST /api/cover-letters/7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55/feedback
Cookie: better-auth.session_token=...
Content-Type: application/json

{ "rating": 4, "comment": "Good structure; I added the hiring manager's name." }
```

**Example Response:**

```json
{
  "data": {
    "id": "7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55",
    "feedback": [
      {
        "id": "9b2f4a6c-3d58-4e91-b0a2-4f6c8d0e1a33",
        "type": "RATE",
        "rating": 4,
        "comment": "Good structure; I added the hiring manager's name.",
        "createdLabel": "26 Nov 2026, 10:22"
      }
    ]
  },
  "meta": { "requestId": "req_..." }
}
```

---

## 9. Export saved version as PDF

**Method:** `POST`

**Route:** `/api/cover-letters/{id}/export`

**Authentication:** Required. Better Auth session cookie.

**Request Body:** `{ "versionId"?: string }`. Omitting `versionId` exports the latest saved version.

**Response:** `200` with `Content-Type: application/pdf` and `Content-Disposition: attachment; filename="cover-letter-v{n}.pdf"`.

**Validation:** `id` and optional `versionId` must be UUIDs. The version must belong to that letter. The response is generated from stored `subject` and `body`; unsaved editor text is never exported. The client must show the verification reminder and require explicit user confirmation before requesting export.

**Possible Errors:** `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

**Status Codes:** `200`, `401`, `404`, `422`, `500`.

**Example Request:**

```http
POST /api/cover-letters/7f3c1a2e-5b64-4a9f-8f1d-2c0b9d7e6a55/export
Cookie: better-auth.session_token=...
Content-Type: application/json

{ "versionId": "8a1e3f5b-2c47-4d90-a6b8-3e1f5c7a9d02" }
```

**Example Response:**

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: attachment; filename="cover-letter-v2.pdf"
Cache-Control: no-store
Content-Length: 18422

%PDF-1.7 ...
```
