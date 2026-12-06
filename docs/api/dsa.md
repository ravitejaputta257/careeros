# DSA Tracker API contract

Version: `1.0` · Feature: DSA Tracker · Base route: `/api/dsa`

The DSA pages render from the same server service as these endpoints. All records are scoped to the authenticated user and to tenants where the user has an `ACTIVE` membership on an active, non-deleted tenant. No solve state is inferred from URLs, visits, or AI output.

Standard success envelope:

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

Standard error envelope:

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

## Shared validation rules

| Field | Rule |
|---|---|
| `title` | Required, trimmed string, 1–255 characters. |
| `platform` | One of `LEETCODE`, `CODECHEF`, `GEEKSFORGEEKS`, `HACKERRANK`, `CODEFORCES`, `OTHER`. Default `LEETCODE`. |
| `externalId` | Optional trimmed string, at most 100 characters. Combined with `platform` by a user-scoped uniqueness constraint when present. |
| `url` | Optional valid URL, at most 2048 characters. Empty string becomes `NULL`. |
| `difficulty` | `EASY`, `MEDIUM`, or `HARD`. Default `EASY`. |
| `status` | `NOT_STARTED`, `ATTEMPTED`, `SOLVED`, `REVISIT`, or `MASTERED`. |
| `pattern` | Optional trimmed string, at most 255 characters. |
| `topicIds` | Array of at most 20 UUIDs. Each ID must exist in the curated topic catalogue. Duplicates are ignored. |
| `notes` | Optional trimmed string, at most 4000 characters. Stored in a versioned JSON envelope in `dsa_problems.notes`. |
| `hint` | Optional trimmed string, at most 4000 characters. Same private envelope as `notes`. |
| `solvedAt` | `YYYY-MM-DD` date, not in the future. Required when `status` is `SOLVED` or `MASTERED`; rejected for other states. |
| `nextReviewDate` | `YYYY-MM-DD` date in any calendar year. Empty string clears the active DSA revision. Omitted values preserve the existing schedule on `PATCH`. |
| `dueAt` | `YYYY-MM-DD` date in any calendar year. Used when rescheduling a revision directly. |
| Path IDs | Must be UUIDs; otherwise `422 VALIDATION_ERROR`. |

Solve dates are stored as a canonical `dsa_attempts` row with `outcome = SOLVED`. Notes and hints are private to the owning workspace and are never generated or shared.

---

## 1. List curated topics

### Method and route

`GET /api/dsa/topics`

### Authentication

Required. Reads the Better Auth session cookie. No tenant filter is needed because curated topics are global and have no owner.

### Request body

None. Query parameters are ignored.

### Response

`200` with `{ data: { items: DsaTopicView[] }, meta }`.

| Field | Type | Description |
|---|---|---|
| `items[].id` | string | Curated topic UUID. |
| `items[].key` | string | Stable key such as `dynamic-programming`. |
| `items[].name` | string | Display name. |
| `items[].description` | string or null | Short description. |
| `items[].sortOrder` | number | Stable catalogue order. |

### Validation

No request validation. The service upserts the curated catalogue idempotently before reading it.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `500`.

### Example request

```bash
curl -i http://localhost:3000/api/dsa/topics \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "c0000005-0005-4005-8005-000000000005",
        "key": "dynamic-programming",
        "name": "Dynamic programming",
        "description": "Overlapping subproblems and state transitions.",
        "sortOrder": 4
      }
    ]
  },
  "meta": {
    "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31"
  }
}
```

The real response contains all twelve curated topics; one item is shown for brevity.

---

## 2. List DSA problems

### Method and route

`GET /api/dsa/problems`

### Authentication

Required. Scoped to the session user and every accessible tenant.

### Request body

None. Query parameters:

| Parameter | Type | Default | Description |
|---|---|---|---|
| `q` | string | `""` | Case-insensitive match on title, external ID, or pattern. Max 120 characters. |
| `platform` | enum or `ALL` | `ALL` | Platform filter. |
| `difficulty` | enum or `ALL` | `ALL` | Difficulty filter. |
| `status` | enum or `ALL` | `ALL` | Solve-state filter. |
| `topic` | string | `ALL` | Curated topic key. |
| `due` | `ALL` or `DUE` | `ALL` | `DUE` returns problems with an active revision due today or earlier. |
| `page` | integer | `1` | Page number, minimum 1. |
| `pageSize` | integer | `10` | 1–50. |

### Response

`200` with a paginated `DsaProblemListWithProgress`:

| Field | Type | Description |
|---|---|---|
| `data.items` | array | Problem list items, newest update first. |
| `data.items[].id` | string | Problem UUID. |
| `data.items[].title` | string | User-entered title. |
| `data.items[].platform` / `platformLabel` | enum / string | Stored platform and display label. |
| `data.items[].externalId` | string or null | Platform-specific identifier. |
| `data.items[].url` | string or null | Problem URL. |
| `data.items[].difficulty` / `difficultyLabel` / `difficultyVariant` | enum / string / string | Difficulty metadata. |
| `data.items[].status` / `statusLabel` / `statusVariant` | enum / string / string | User-entered solve state metadata. |
| `data.items[].pattern` | string or null | Primary pattern. |
| `data.items[].topics` | array | Curated topic views. |
| `data.items[].notes` / `hint` | string | Parsed private envelope fields. |
| `data.items[].notesSavedAt` | string or null | ISO timestamp when the envelope was last saved. |
| `data.items[].solvedAtIso` / `solvedLabel` | string or null | Canonical solve date and display label. |
| `data.items[].nextReviewDateIso` / `nextReviewLabel` | string or null | Active revision date and display label. |
| `data.items[].createdLabel` / `updatedLabel` / `updatedAtIso` | string | Display labels and ISO update timestamp. |
| `data.progress` | array | Topic-wise progress for all non-deleted user problems. |
| `data.progress[].counts` | object | Counts for all five solve states. |
| `data.progress[].solvedCount` | number | `SOLVED + MASTERED` count. |
| `data.progress[].progressPercent` | number | Rounded percentage of solved or mastered problems for the topic. |
| `meta.page` / `pageSize` / `total` / `totalPages` | number | Pagination metadata. |

### Validation

Query values are parsed with `dsaProblemListQuerySchema`. Invalid enums, page numbers, or page sizes return `422`. Topic progress is computed only from user-entered statuses and is not limited by the current filters.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `VALIDATION_ERROR` | 422 | One or more fields are invalid. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `422`, `500`.

### Example request

```bash
curl -i 'http://localhost:3000/api/dsa/problems?difficulty=MEDIUM&due=DUE&page=1&pageSize=10' \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11",
        "title": "Two Sum",
        "platform": "LEETCODE",
        "platformLabel": "LeetCode",
        "externalId": "1",
        "url": "https://leetcode.com/problems/two-sum/",
        "difficulty": "EASY",
        "difficultyLabel": "Easy",
        "difficultyVariant": "success",
        "status": "SOLVED",
        "statusLabel": "Solved",
        "statusVariant": "success",
        "pattern": "Hash map",
        "topics": [
          {
            "id": "c0000001-0001-4001-8001-000000000001",
            "key": "arrays",
            "name": "Arrays",
            "description": "Index-based access, in-place updates, and prefix techniques.",
            "sortOrder": 0
          }
        ],
        "notes": "Store seen values with their indices.",
        "hint": "Check the complement before inserting.",
        "notesSavedAt": "2026-11-26T10:15:00.000Z",
        "solvedAtIso": "2026-11-26T00:00:00.000Z",
        "solvedLabel": "26 Nov",
        "nextReviewDateIso": "2026-11-27T00:00:00.000Z",
        "nextReviewLabel": "27 Nov",
        "createdLabel": "26 Nov, 09:40",
        "updatedLabel": "26 Nov, 10:15",
        "updatedAtIso": "2026-11-26T10:15:00.000Z"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1,
    "query": {
      "q": "",
      "platform": "ALL",
      "difficulty": "MEDIUM",
      "status": "ALL",
      "topic": "ALL",
      "due": "DUE",
      "page": 1,
      "pageSize": 10
    },
    "progress": [
      {
        "topicKey": "arrays",
        "topicName": "Arrays",
        "total": 1,
        "counts": {
          "NOT_STARTED": 0,
          "ATTEMPTED": 0,
          "SOLVED": 1,
          "REVISIT": 0,
          "MASTERED": 0
        },
        "solvedCount": 1,
        "progressPercent": 100
      }
    ]
  },
  "meta": {
    "requestId": "req_9c6d8f30-7a21-4c4b-8e5d-2b1a0f6c9d44",
    "page": 1,
    "pageSize": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

The `progress` and `items` arrays are abbreviated in this example.

---

## 3. Create a DSA problem

### Method and route

`POST /api/dsa/problems`

### Authentication

Required. The personal workspace is resolved from the session user; the caller cannot send `tenantId` or `userId`.

### Request body

`application/json`. Full body:

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string | Yes | 1–255 characters. |
| `platform` | enum | No | Default `LEETCODE`. |
| `externalId` | string | No | At most 100 characters. |
| `url` | string | No | Valid URL or empty string. |
| `difficulty` | enum | No | Default `EASY`. |
| `status` | enum | No | Default `NOT_STARTED`. |
| `pattern` | string | No | At most 255 characters. |
| `topicIds` | string[] | No | At most 20 curated topic UUIDs. |
| `notes` | string | No | At most 4000 characters. |
| `hint` | string | No | At most 4000 characters. |
| `solvedAt` | string | Conditional | Required for `SOLVED`/`MASTERED`; rejected otherwise. |
| `nextReviewDate` | string | No | Empty string means no revision. |

### Response

`201` with `{ data: { id, problem }, meta }`, where `problem` has the same shape as a problem list item.

### Validation

Validated by `dsaProblemCreateSchema`. Unknown topic IDs return `422`. A duplicate `platform + externalId` for the same user returns `409`.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `VALIDATION_ERROR` | 422 | One or more fields are invalid. |
| `CONFLICT` | 409 | A problem with this platform and external ID already exists. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`201`, `401`, `409`, `422`, `500`.

### Example request

```bash
curl -i -X POST http://localhost:3000/api/dsa/problems \
  -H "Cookie: better-auth.session_token=..." \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Two Sum",
    "platform": "LEETCODE",
    "externalId": "1",
    "url": "https://leetcode.com/problems/two-sum/",
    "difficulty": "EASY",
    "status": "SOLVED",
    "solvedAt": "2026-11-26",
    "pattern": "Hash map",
    "topicIds": ["c0000001-0001-4001-8001-000000000001"],
    "notes": "Store seen values with their indices.",
    "hint": "Check the complement first.",
    "nextReviewDate": "2026-11-27"
  }'
```

### Example response

```json
{
  "data": {
    "id": "2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11",
    "problem": {
      "id": "2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11",
      "title": "Two Sum",
      "platform": "LEETCODE",
      "status": "SOLVED",
      "solvedLabel": "26 Nov",
      "nextReviewLabel": "27 Nov"
    }
  },
  "meta": {
    "requestId": "req_71d4e2a9-4b6c-4a30-9f18-6c2d5e8b0a13"
  }
}
```

The `problem` object is abbreviated; the real response contains every field listed in the list endpoint.

---

## 4. Get a DSA problem

### Method and route

`GET /api/dsa/problems/{id}`

### Authentication

Required. Scoped to the session user and accessible tenants. Soft-deleted problems return `404`.

### Request body

None. The `id` path parameter must be a UUID.

### Response

`200` with `{ data: DsaProblemDetail, meta }`. Fields match the problem list item shape.

### Validation

`validateResumeId` rejects malformed UUIDs with `422`. Ownership is enforced by the service; a valid UUID that belongs to another user returns `404`, not `403`.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `VALIDATION_ERROR` | 422 | DSA problem ID must be a UUID. |
| `NOT_FOUND` | 404 | DSA problem not found. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```bash
curl -i http://localhost:3000/api/dsa/problems/2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11 \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

```json
{
  "data": {
    "id": "2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11",
    "title": "Two Sum",
    "status": "SOLVED",
    "statusLabel": "Solved",
    "solvedLabel": "26 Nov",
    "notes": "Store seen values with their indices.",
    "hint": "Check the complement first.",
    "nextReviewLabel": "27 Nov"
  },
  "meta": {
    "requestId": "req_5a1e9c44-3d2f-4b7a-9c60-8e1f4a2d7b90"
  }
}
```

The response is abbreviated for clarity.

---

## 5. Explicitly save a DSA problem

### Method and route

`PATCH /api/dsa/problems/{id}`

### Authentication

Required. Scoped to the session user and accessible tenants.

### Request body

`application/json`. The full editable payload from `POST /api/dsa/problems` is required; there is no partial field merge. Omitting `nextReviewDate` preserves the current schedule; sending `""` clears it. Submitting `solvedAt` requires a solved or mastered status.

### Response

`200` with `{ data: DsaProblemDetail, meta }`.

### Validation

Validated by `dsaProblemCreateSchema`. Topic links are replaced in one transaction. The canonical solved-date attempt is replaced when the status is solved and removed when the status is not solved.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `VALIDATION_ERROR` | 422 | One or more fields are invalid. |
| `NOT_FOUND` | 404 | DSA problem not found. |
| `CONFLICT` | 409 | A problem with this platform and external ID already exists. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `404`, `409`, `422`, `500`.

### Example request

```bash
curl -i -X PATCH http://localhost:3000/api/dsa/problems/2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11 \
  -H "Cookie: better-auth.session_token=..." \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Two Sum",
    "platform": "LEETCODE",
    "externalId": "1",
    "url": "https://leetcode.com/problems/two-sum/",
    "difficulty": "EASY",
    "status": "MASTERED",
    "solvedAt": "2026-11-26",
    "pattern": "Hash map",
    "topicIds": ["c0000001-0001-4001-8001-000000000001"],
    "notes": "Both passes are clear now.",
    "hint": "",
    "nextReviewDate": "2026-11-30"
  }'
```

### Example response

```json
{
  "data": {
    "id": "2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11",
    "title": "Two Sum",
    "status": "MASTERED",
    "statusLabel": "Mastered",
    "solvedLabel": "26 Nov",
    "nextReviewLabel": "30 Nov"
  },
  "meta": {
    "requestId": "req_c0a4f7d2-8b13-4e59-a6d0-3f2c9b1e7d84"
  }
}
```

The response is abbreviated for clarity.

---

## 6. Delete a DSA problem

### Method and route

`DELETE /api/dsa/problems/{id}`

### Authentication

Required. Scoped to the session user and accessible tenants.

### Request body

None.

### Response

`204 No Content` with an empty body. The problem is soft-deleted by setting `deletedAt`; its active DSA revision schedules are removed in the same transaction.

### Validation

The `id` path parameter must be a UUID. A deleted or foreign problem returns `404`.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `VALIDATION_ERROR` | 422 | DSA problem ID must be a UUID. |
| `NOT_FOUND` | 404 | DSA problem not found. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`204`, `401`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X DELETE http://localhost:3000/api/dsa/problems/2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11 \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

```http
HTTP/1.1 204 No Content
```

---

## 7. Save a solve state

### Method and route

`POST /api/dsa/problems/{id}/status`

### Authentication

Required. Scoped to the session user and accessible tenants.

### Request body

`application/json`:

| Field | Type | Required | Notes |
|---|---|---|---|
| `status` | enum | Yes | One of the five DSA solve states. |
| `solvedAt` | string | Conditional | Required for `SOLVED`/`MASTERED`; rejected for other states. `YYYY-MM-DD`, not in the future. |

### Response

`200` with `{ data: DsaProblemDetail, meta }`.

### Validation

Validated by `dsaStatusUpdateSchema`. This endpoint updates only `dsa_problems.status` and the canonical solved-date attempt; notes, topics, and revision dates are not touched.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `VALIDATION_ERROR` | 422 | One or more fields are invalid. |
| `NOT_FOUND` | 404 | DSA problem not found. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X POST http://localhost:3000/api/dsa/problems/2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11/status \
  -H "Cookie: better-auth.session_token=..." \
  -H "Content-Type: application/json" \
  -d '{"status":"REVISIT"}'
```

### Example response

```json
{
  "data": {
    "id": "2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11",
    "status": "REVISIT",
    "statusLabel": "Revisit",
    "solvedLabel": null
  },
  "meta": {
    "requestId": "req_dd71a3c8-6f40-4a92-b3e5-0a9c2f7d1b46"
  }
}
```

The response is abbreviated for clarity.

---

## 8. List DSA revisions

### Method and route

`GET /api/dsa/revisions`

### Authentication

Required. Scoped to the session user and accessible tenants. Only `targetType = DSA_PROBLEM` rows are returned.

### Request body

None. Query parameters:

| Parameter | Type | Default | Description |
|---|---|---|---|
| `view` | `DUE`, `ALL`, `SCHEDULED`, `COMPLETED`, `SKIPPED` | `DUE` | `DUE` matches `SCHEDULED` or `DUE` rows with `dueAt` before tomorrow. |
| `page` | integer | `1` | Page number. |
| `pageSize` | integer | `10` | 1–50. |

### Response

`200` with a paginated `DsaRevisionList`:

| Field | Type | Description |
|---|---|---|
| `data.items[].id` | string | Revision schedule UUID. |
| `data.items[].problemId` | string | Target DSA problem UUID. |
| `data.items[].title` | string | Current problem title. |
| `data.items[].dueAtIso` / `dueLabel` | string | ISO date and display label. |
| `data.items[].status` / `statusLabel` / `statusVariant` | enum / string / string | Revision status metadata. |
| `data.items[].intervalDays` | number | Days from the scheduling date to `dueAt`, minimum 1. |
| `data.items[].overdue` | boolean | True when `dueAt` is before today. |
| `meta.page` / `pageSize` / `total` / `totalPages` | number | Pagination metadata. |

### Validation

Query values are parsed with `dsaRevisionListQuerySchema`. Soft-deleted target problems are excluded from the response even if a stale revision row remains.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `VALIDATION_ERROR` | 422 | One or more fields are invalid. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `422`, `500`.

### Example request

```bash
curl -i 'http://localhost:3000/api/dsa/revisions?view=DUE' \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "7f4a9e21-3c8d-4b60-9e12-5a7d0c3b8f44",
        "problemId": "2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11",
        "title": "Two Sum",
        "dueAtIso": "2026-11-27T00:00:00.000Z",
        "dueLabel": "27 Nov",
        "status": "SCHEDULED",
        "statusLabel": "Scheduled",
        "statusVariant": "outline",
        "intervalDays": 1,
        "overdue": false
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1,
    "query": { "view": "DUE", "page": 1, "pageSize": 10 }
  },
  "meta": {
    "requestId": "req_18b7d0e6-5a42-4c9f-8d31-2e6b0f7a9c55",
    "page": 1,
    "pageSize": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

---

## 9. Complete, skip, or reschedule a DSA revision

### Method and route

`PATCH /api/dsa/revisions/{id}`

### Authentication

Required. Scoped to the session user and accessible tenants. The target must be an active, non-deleted DSA problem.

### Request body

`application/json`. Provide exactly one of:

| Field | Type | Notes |
|---|---|---|
| `status` | `COMPLETED` or `SKIPPED` | `COMPLETED` sets `completedAt`; `SKIPPED` clears it. |
| `dueAt` | `YYYY-MM-DD` | Reschedules the revision, recomputes `intervalDays`, clears `completedAt`, and sets status to `SCHEDULED` or `DUE`. Not in the future. |

Providing both or neither returns `422`.

### Response

`200` with `{ data: DsaRevisionView, meta }`.

### Validation

Validated by `dsaRevisionUpdateSchema`. The `id` path parameter must be a UUID. No other revision target type may be updated through this endpoint.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `VALIDATION_ERROR` | 422 | One or more fields are invalid. |
| `NOT_FOUND` | 404 | DSA revision not found. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request — complete

```bash
curl -i -X PATCH http://localhost:3000/api/dsa/revisions/7f4a9e21-3c8d-4b60-9e12-5a7d0c3b8f44 \
  -H "Cookie: better-auth.session_token=..." \
  -H "Content-Type: application/json" \
  -d '{"status":"COMPLETED"}'
```

### Example request — reschedule

```bash
curl -i -X PATCH http://localhost:3000/api/dsa/revisions/7f4a9e21-3c8d-4b60-9e12-5a7d0c3b8f44 \
  -H "Cookie: better-auth.session_token=..." \
  -H "Content-Type: application/json" \
  -d '{"dueAt":"2026-11-30"}'
```

### Example response

```json
{
  "data": {
    "id": "7f4a9e21-3c8d-4b60-9e12-5a7d0c3b8f44",
    "problemId": "2d4b5c2e-8f10-4a7c-9c31-7b5e0f2d6a11",
    "title": "Two Sum",
    "dueAtIso": "2026-11-30T00:00:00.000Z",
    "dueLabel": "30 Nov",
    "status": "SCHEDULED",
    "statusLabel": "Scheduled",
    "statusVariant": "outline",
    "intervalDays": 4,
    "overdue": false
  },
  "meta": {
    "requestId": "req_9e3c1a75-2b48-4d0f-a6c9-7f1b5e8d0a32"
  }
}
```
