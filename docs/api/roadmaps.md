# Learning Roadmap API contract

Version: `1.0` · Feature: Learning Roadmap · Base route: `/api/roadmaps`

The roadmap pages render from the same server service as these endpoints. Curated roadmaps, milestones, tasks, and resources are global public rows with fixed UUIDs. Ownership, progress, and bookmarks are scoped to the authenticated user and to tenants where the user has an `ACTIVE` membership on an active, non-deleted tenant. No task is marked complete from a URL, visit, generated answer, or elapsed time.

Standard success envelope:

```ts
{
  data: T;
  meta: {
    requestId: string;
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
| `role` | Query filter: `ALL`, `frontend-engineer`, `backend-engineer`, or `full-stack-engineer`. Default `ALL`. |
| Path IDs | Every `id`, `milestoneId`, `taskId`, and `resourceId` must be a UUID; otherwise `422 VALIDATION_ERROR`. |
| `status` (roadmap) | `NOT_STARTED`, `ACTIVE`, `PAUSED`, `COMPLETED`, or `ARCHIVED`. |
| `status` (milestone/task) | `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, or `SKIPPED`. |
| `notes` | Optional trimmed string, at most 1000 characters. An omitted value preserves the saved note; an empty string clears it. |
| `title` | Required trimmed string, 1–255 characters. |
| `url` | Required valid URL, at most 2048 characters. |
| `type` | `ARTICLE`, `VIDEO`, `COURSE`, `DOCUMENTATION`, `BOOK`, `TOOL`, `REPOSITORY`, or `OTHER`. Default `OTHER`. |
| `rating` | Integer from 1 to 5. A numeric string from an HTML form is accepted and converted. |
| Request body | JSON object with `Content-Type: application/json`. Invalid JSON yields `422 VALIDATION_ERROR`. |

Roadmap completion language describes readiness progress only. It never states or implies certification, interview certainty, or employment guarantee. Bookmark rows are private to the session user; curated resource rows have no owner.

---

## 1. List curated roadmaps

### Method and route

`GET /api/roadmaps`

### Authentication

Required. Reads the Better Auth session cookie. The curated catalogue is global, but progress fields are resolved only for tenants the session user can access.

### Request body

None. Query parameter:

| Parameter | Type | Required | Default |
|---|---|---|---|
| `role` | string | No | `ALL` |

### Response

`200` with `{ data: RoadmapList, meta }`.

| Field | Type | Description |
|---|---|---|
| `data.items[]` | array | Curated roadmap views matching the role filter. |
| `data.items[].id` | string | Fixed roadmap UUID. |
| `data.items[].roleKey` | string | Stable role key such as `frontend-engineer`. |
| `data.items[].roleLabel` | string | Display name such as `Frontend engineer`. |
| `data.items[].description` | string | Curated roadmap description. |
| `data.items[].status` | enum | User roadmap status, default `NOT_STARTED`. |
| `data.items[].statusLabel` | string | Human-readable roadmap status. |
| `data.items[].statusVariant` | string | Badge variant. |
| `data.items[].startedLabel` | string or null | Date the user marked the roadmap active or complete. |
| `data.items[].completedLabel` | string or null | Date the user marked the roadmap complete. |
| `data.items[].progress` | object | Explicit task-progress counts and `progressPercent`. |
| `data.role` | string | Applied role filter. |

`progress` contains `totalTasks`, `completedTasks`, `inProgressTasks`, `blockedTasks`, `skippedTasks`, `notStartedTasks`, and `progressPercent`.

### Validation

`role` is validated with the shared rule. Unknown query keys are ignored. The service applies the curated catalogue idempotently before reading it.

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
curl -i 'http://localhost:3000/api/roadmaps?role=frontend-engineer' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "d1000000-0000-4000-8000-000000000001",
        "roleKey": "frontend-engineer",
        "roleLabel": "Frontend engineer",
        "description": "A staged frontend path covering web fundamentals, component work, accessibility, and interview readiness.",
        "status": "NOT_STARTED",
        "statusLabel": "Not started",
        "statusVariant": "outline",
        "startedLabel": null,
        "completedLabel": null,
        "progress": {
          "totalTasks": 9,
          "completedTasks": 0,
          "inProgressTasks": 0,
          "blockedTasks": 0,
          "skippedTasks": 0,
          "notStartedTasks": 9,
          "progressPercent": 0
        },
        "createdLabel": "26 Nov 2026, 05:30",
        "updatedLabel": "26 Nov 2026, 05:30"
      }
    ],
    "role": "frontend-engineer"
  },
  "meta": {
    "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31"
  }
}
```

---

## 2. Get one curated roadmap

### Method and route

`GET /api/roadmaps/{id}`

### Authentication

Required. Reads the Better Auth session cookie. The roadmap must be an active public curated row.

### Request body

None.

### Response

`200` with `{ data: RoadmapDetail, meta }`. `RoadmapDetail` contains the `RoadmapView` fields from endpoint 1 plus:

| Field | Type | Description |
|---|---|---|
| `data.milestones[]` | array | Ordered staged milestones. |
| `data.milestones[].description` | string or null | Includes the milestone outcomes. |
| `data.milestones[].status` | enum | Explicit user milestone status. |
| `data.milestones[].taskCounts` | object | Explicit per-milestone task counts. |
| `data.milestones[].tasks[]` | array | Ordered tasks with explicit status, private note, and visible resources. |
| `data.milestones[].tasks[].resources[]` | array | Curated resources and the user's own bookmarks for that task. |
| `data.milestones[].tasks[].resources[].isBookmark` | boolean | `false` for curated global rows, `true` for private user bookmarks. |
| `data.milestones[].tasks[].resources[].rating` | number or null | Personal 1–5 rating for bookmarks; `null` for curated resources. |

### Validation

`id` must be a UUID. A valid UUID that is not in the curated catalogue, is private, or is inactive returns `404`.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `VALIDATION_ERROR` | 422 | Roadmap ID must be a UUID. |
| `NOT_FOUND` | 404 | Learning roadmap not found. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```bash
curl -i http://localhost:3000/api/roadmaps/d1000000-0000-4000-8000-000000000001 \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```json
{
  "data": {
    "id": "d1000000-0000-4000-8000-000000000001",
    "roleKey": "frontend-engineer",
    "roleLabel": "Frontend engineer",
    "status": "ACTIVE",
    "statusLabel": "Active",
    "progress": {
      "totalTasks": 9,
      "completedTasks": 1,
      "inProgressTasks": 1,
      "blockedTasks": 0,
      "skippedTasks": 0,
      "notStartedTasks": 7,
      "progressPercent": 11
    },
    "milestones": [
      {
        "id": "d2000000-0000-4000-8000-000000000001",
        "title": "Web foundations",
        "description": "Outcomes: explain semantic document structure, apply responsive CSS, and reason about plain JavaScript behaviour.",
        "status": "IN_PROGRESS",
        "statusLabel": "In progress",
        "taskCounts": {
          "totalTasks": 3,
          "completedTasks": 1,
          "inProgressTasks": 1,
          "blockedTasks": 0,
          "skippedTasks": 0,
          "notStartedTasks": 1
        },
        "tasks": [
          {
            "id": "d3000000-0000-4000-8000-000000000001",
            "title": "Build a semantic page structure",
            "type": "LEARNING",
            "status": "COMPLETED",
            "statusLabel": "Completed",
            "notes": "Used headers, nav, main, and footer.",
            "resources": [
              {
                "id": "d4000000-0000-4000-8000-000000000001",
                "title": "MDN: Structuring content with HTML",
                "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content",
                "type": "DOCUMENTATION",
                "rating": null,
                "isBookmark": false
              }
            ]
          }
        ]
      }
    ]
  },
  "meta": {
    "requestId": "req_6a72a0d1-0b8a-4c70-9d2e-8f4b5a1c6d90"
  }
}
```

Only the first milestone and first task are shown for brevity.

---

## 3. Start or update roadmap status

### Method and route

`POST /api/roadmaps/{id}/progress`

### Authentication

Required. The user must have at least one accessible workspace; otherwise `403 FORBIDDEN`.

### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `status` | string enum | Yes | `NOT_STARTED`, `ACTIVE`, `PAUSED`, `COMPLETED`, or `ARCHIVED`. |

```json
{ "status": "ACTIVE" }
```

### Response

`200` with `{ data: RoadmapStatusResult, meta }`. `RoadmapStatusResult` is the same `RoadmapView` shape as an item from endpoint 1.

Status semantics:

- `ACTIVE` sets `startedAt` once and clears `completedAt`.
- `COMPLETED` sets `startedAt` once and sets `completedAt` to now.
- `NOT_STARTED` clears both timestamps.
- `PAUSED` and `ARCHIVED` preserve existing timestamps.

### Validation

`id` must be a UUID. `status` must be one of the five roadmap statuses. No user task or milestone status is changed by this endpoint.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | No accessible workspace is available for roadmap progress. |
| `NOT_FOUND` | 404 | Learning roadmap not found. |
| `VALIDATION_ERROR` | 422 | ID or status is invalid. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X POST http://localhost:3000/api/roadmaps/d1000000-0000-4000-8000-000000000001/progress \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{"status":"ACTIVE"}'
```

### Example response

```json
{
  "data": {
    "id": "d1000000-0000-4000-8000-000000000001",
    "roleKey": "frontend-engineer",
    "roleLabel": "Frontend engineer",
    "status": "ACTIVE",
    "statusLabel": "Active",
    "statusVariant": "default",
    "startedLabel": "26 Nov 2026",
    "completedLabel": null,
    "progress": {
      "totalTasks": 9,
      "completedTasks": 0,
      "inProgressTasks": 0,
      "blockedTasks": 0,
      "skippedTasks": 0,
      "notStartedTasks": 9,
      "progressPercent": 0
    }
  },
  "meta": {
    "requestId": "req_5b8c9d4e-91ad-4b8e-b3a1-2e6d4a7c0f15"
  }
}
```

---

## 4. Update milestone progress

### Method and route

`PATCH /api/roadmaps/{id}/milestones/{milestoneId}`

### Authentication

Required. The milestone must belong to the active curated roadmap identified by `id`.

### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `status` | string enum | Yes | One of the five task statuses. |
| `notes` | string | No | Trimmed, at most 1000 characters. Empty clears. |

```json
{ "status": "IN_PROGRESS", "notes": "Reviewing semantic HTML examples." }
```

### Response

`200` with `{ data: RoadmapProgressResult, meta }`.

| Field | Type | Description |
|---|---|---|
| `data.id` | string | User milestone progress UUID. |
| `data.roadmapId` | string | Owning roadmap UUID. |
| `data.status` | enum | Saved milestone status. |
| `data.statusLabel` | string | Human-readable status. |
| `data.statusVariant` | string | Badge variant. |
| `data.notes` | string | Saved private note, or empty string. |
| `data.completedAtIso` | string or null | ISO timestamp when the status is `COMPLETED`. |

Saving milestone progress on a roadmap that has not been started creates the user roadmap with status `ACTIVE`. This upsert is explicit: the user is actively saving a milestone state.

### Validation

Both path IDs must be UUIDs. `status` must be a valid task status. `notes` must be at most 1000 characters. A valid UUID for a milestone on another roadmap returns `404`.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | No accessible workspace is available for roadmap progress. |
| `NOT_FOUND` | 404 | Roadmap or milestone not found. |
| `VALIDATION_ERROR` | 422 | ID, status, or note is invalid. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X PATCH http://localhost:3000/api/roadmaps/d1000000-0000-4000-8000-000000000001/milestones/d2000000-0000-4000-8000-000000000001 \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{"status":"IN_PROGRESS","notes":"Reviewing semantic HTML examples."}'
```

### Example response

```json
{
  "data": {
    "id": "8f2a9c10-4b6d-4a91-9c3e-2f7d1a5b0e44",
    "roadmapId": "d1000000-0000-4000-8000-000000000001",
    "status": "IN_PROGRESS",
    "statusLabel": "In progress",
    "statusVariant": "default",
    "notes": "Reviewing semantic HTML examples.",
    "completedAtIso": null
  },
  "meta": {
    "requestId": "req_31a4e7f2-6c90-4d1b-a8e5-7b2f9c0d3a16"
  }
}
```

---

## 5. Update task progress

### Method and route

`PATCH /api/roadmaps/{id}/tasks/{taskId}`

### Authentication

Required. The task must belong to a milestone on the active curated roadmap identified by `id`.

### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `status` | string enum | Yes | `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, or `SKIPPED`. |
| `notes` | string | No | Trimmed, at most 1000 characters. Empty clears. |

```json
{ "status": "COMPLETED", "notes": "Built the page and checked labels." }
```

`IN_PROGRESS` and `COMPLETED` set `startedAt` once. `COMPLETED` sets `completedAt` to now. `NOT_STARTED` clears both timestamps. `BLOCKED` and `SKIPPED` preserve `startedAt` but clear `completedAt`.

### Response

`200` with `{ data: RoadmapProgressResult, meta }`, using the fields from endpoint 4.

### Validation

Both path IDs must be UUIDs. `status` must be a valid task status. `notes` must be at most 1000 characters. A valid UUID for a task on another roadmap returns `404`. No completion is inferred from a curated resource, bookmark, link visit, or elapsed time.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | No accessible workspace is available for roadmap progress. |
| `NOT_FOUND` | 404 | Roadmap or task not found. |
| `VALIDATION_ERROR` | 422 | ID, status, or note is invalid. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X PATCH http://localhost:3000/api/roadmaps/d1000000-0000-4000-8000-000000000001/tasks/d3000000-0000-4000-8000-000000000001 \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{"status":"COMPLETED","notes":"Built the page and checked labels."}'
```

### Example response

```json
{
  "data": {
    "id": "3c9d5a71-8e24-4f60-b1a7-6d0e2c9b5f38",
    "roadmapId": "d1000000-0000-4000-8000-000000000001",
    "status": "COMPLETED",
    "statusLabel": "Completed",
    "statusVariant": "success",
    "notes": "Built the page and checked labels.",
    "completedAtIso": "2026-11-26T06:12:34.000Z"
  },
  "meta": {
    "requestId": "req_9e1c2a44-7b0f-4d63-8a55-1c2e3f4a5b67"
  }
}
```

---

## 6. List task resources and bookmarks

### Method and route

`GET /api/roadmaps/{id}/tasks/{taskId}/resources`

### Authentication

Required. Curated resources are global. Bookmarks are returned only when `userId` matches the session user and `tenantId` is an accessible workspace.

### Request body

None.

### Response

`200` with `{ data: RoadmapResourceView[], meta }`.

| Field | Type | Description |
|---|---|---|
| `data[].id` | string | Resource UUID. |
| `data[].taskId` | string | Owning task UUID. |
| `data[].title` | string | Resource title. |
| `data[].url` | string | External URL. |
| `data[].type` | enum | Resource type. |
| `data[].typeLabel` | string | Human-readable type. |
| `data[].description` | string or null | Short description. |
| `data[].rating` | number or null | Personal rating for bookmarks; `null` for curated rows. |
| `data[].isBookmark` | boolean | Private bookmark flag. |
| `data[].createdLabel` | string | Formatted creation timestamp. |

Curated rows are listed before bookmarks.

### Validation

Both path IDs must be UUIDs. The task must belong to the curated roadmap.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | No accessible workspace is available for roadmap progress. |
| `NOT_FOUND` | 404 | Roadmap or task not found. |
| `VALIDATION_ERROR` | 422 | ID is invalid. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i http://localhost:3000/api/roadmaps/d1000000-0000-4000-8000-000000000001/tasks/d3000000-0000-4000-8000-000000000001/resources \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```json
{
  "data": [
    {
      "id": "d4000000-0000-4000-8000-000000000001",
      "taskId": "d3000000-0000-4000-8000-000000000001",
      "title": "MDN: Structuring content with HTML",
      "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content",
      "type": "DOCUMENTATION",
      "typeLabel": "Documentation",
      "description": "Official guide to semantic HTML structure.",
      "rating": null,
      "isBookmark": false,
      "createdLabel": "26 Nov 2026, 05:30"
    },
    {
      "id": "7a1e4c9b-2d3f-4a08-9b6c-5e0f1d2a3b47",
      "taskId": "d3000000-0000-4000-8000-000000000001",
      "title": "My HTML checklist",
      "url": "https://example.com/html-checklist",
      "type": "ARTICLE",
      "typeLabel": "Article",
      "description": null,
      "rating": 4,
      "isBookmark": true,
      "createdLabel": "26 Nov 2026, 06:20"
    }
  ],
  "meta": {
    "requestId": "req_7d4a1e62-5c8b-4f39-a0d1-9e2b3c4d5f61"
  }
}
```

---

## 7. Create a resource bookmark

### Method and route

`POST /api/roadmaps/{id}/tasks/{taskId}/resources`

### Authentication

Required. The bookmark is written with the session `userId` and the selected accessible workspace `tenantId`; neither is accepted from the request body.

### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string | Yes | Trimmed, 1–255 characters. |
| `url` | string | Yes | Valid URL, at most 2048 characters. |
| `type` | enum | No | Defaults to `OTHER`. |
| `rating` | number or numeric string | Yes | Integer from 1 to 5. |

```json
{
  "title": "My HTML checklist",
  "url": "https://example.com/html-checklist",
  "type": "ARTICLE",
  "rating": 4
}
```

### Response

`201` with `{ data: RoadmapResourceView, meta }`, using the fields from endpoint 6. `isBookmark` is always `true` and `rating` is always non-null.

### Validation

Path IDs must be UUIDs and the task must belong to the roadmap. All shared bookmark fields are validated. A duplicate URL for the same user and task returns `409 CONFLICT`.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | No accessible workspace is available for roadmap progress. |
| `NOT_FOUND` | 404 | Roadmap or task not found. |
| `VALIDATION_ERROR` | 422 | ID or bookmark field is invalid. |
| `CONFLICT` | 409 | This URL is already bookmarked for this task. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`201`, `401`, `403`, `404`, `409`, `422`, `500`.

### Example request

```bash
curl -i -X POST http://localhost:3000/api/roadmaps/d1000000-0000-4000-8000-000000000001/tasks/d3000000-0000-4000-8000-000000000001/resources \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{"title":"My HTML checklist","url":"https://example.com/html-checklist","type":"ARTICLE","rating":4}'
```

### Example response

```json
{
  "data": {
    "id": "7a1e4c9b-2d3f-4a08-9b6c-5e0f1d2a3b47",
    "taskId": "d3000000-0000-4000-8000-000000000001",
    "title": "My HTML checklist",
    "url": "https://example.com/html-checklist",
    "type": "ARTICLE",
    "typeLabel": "Article",
    "description": null,
    "rating": 4,
    "isBookmark": true,
    "createdLabel": "26 Nov 2026, 06:20"
  },
  "meta": {
    "requestId": "req_0b6f2d51-3a9c-4e78-b5d2-1f0a9c8e7d63"
  }
}
```

---

## 8. Update a resource bookmark

### Method and route

`PATCH /api/roadmaps/{id}/resources/{resourceId}`

### Authentication

Required. The resource must be a bookmark owned by the session user in an accessible workspace and attached to a task on the curated roadmap. Curated global resources cannot be updated.

### Request body

All fields from endpoint 7 are required on update; the endpoint is a full replacement of the editable bookmark fields.

```json
{
  "title": "Revised HTML checklist",
  "url": "https://example.com/html-checklist-v2",
  "type": "ARTICLE",
  "rating": 5
}
```

### Response

`200` with `{ data: RoadmapResourceView, meta }`, using the fields from endpoint 6.

### Validation

Both path IDs must be UUIDs. All shared bookmark fields are validated. The URL must not duplicate another bookmark for the same user and task.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | No accessible workspace is available for roadmap progress. |
| `NOT_FOUND` | 404 | Roadmap bookmark not found. |
| `VALIDATION_ERROR` | 422 | ID or bookmark field is invalid. |
| `CONFLICT` | 409 | This URL is already bookmarked for this task. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`200`, `401`, `403`, `404`, `409`, `422`, `500`.

### Example request

```bash
curl -i -X PATCH http://localhost:3000/api/roadmaps/d1000000-0000-4000-8000-000000000001/resources/7a1e4c9b-2d3f-4a08-9b6c-5e0f1d2a3b47 \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{"title":"Revised HTML checklist","url":"https://example.com/html-checklist-v2","type":"ARTICLE","rating":5}'
```

### Example response

```json
{
  "data": {
    "id": "7a1e4c9b-2d3f-4a08-9b6c-5e0f1d2a3b47",
    "taskId": "d3000000-0000-4000-8000-000000000001",
    "title": "Revised HTML checklist",
    "url": "https://example.com/html-checklist-v2",
    "type": "ARTICLE",
    "typeLabel": "Article",
    "description": null,
    "rating": 5,
    "isBookmark": true,
    "createdLabel": "26 Nov 2026, 06:20"
  },
  "meta": {
    "requestId": "req_4c8a7e31-9b2d-4f60-a1c5-8e3d7b2f9a04"
  }
}
```

---

## 9. Delete a resource bookmark

### Method and route

`DELETE /api/roadmaps/{id}/resources/{resourceId}`

### Authentication

Required. The resource must be a bookmark owned by the session user in an accessible workspace. Curated global resources cannot be deleted.

### Request body

None.

### Response

`204` with no response body. A `204` has no standard success envelope.

### Validation

Both path IDs must be UUIDs. The bookmark must belong to a task on the curated roadmap.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | No accessible workspace is available for roadmap progress. |
| `NOT_FOUND` | 404 | Roadmap bookmark not found. |
| `VALIDATION_ERROR` | 422 | ID is invalid. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

### Status codes

`204`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X DELETE http://localhost:3000/api/roadmaps/d1000000-0000-4000-8000-000000000001/resources/7a1e4c9b-2d3f-4a08-9b6c-5e0f1d2a3b47 \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```http
HTTP/1.1 204 No Content
```
