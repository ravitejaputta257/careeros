# Imports API contract

Version: `1.0` · Feature: Integrations (P0) · Base routes: `/api/imports`, `/api/imports/{id}`

Feature 17 supports manual import of job-description text the user pastes. Text is untrusted plain data: it is stored only after an explicit save, rendered as text, and never interpreted as instructions, code, a command, or a provider prompt. No external HTTP request, OAuth flow, file upload, AI parsing, auto-apply, email, or employer submission is performed. An internal application record is created only after the user confirms the draft and explicitly submits application fields.

Standard success envelope:

```ts
{
  data: T;
  meta: {
    requestId: string;
    tenantId?: string; // omitted by all import endpoints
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

## Authentication

All endpoints require the Better Auth session cookie. The session user must have an `ACTIVE` membership on an active, non-deleted tenant. Every read and write is scoped by `userId` and accessible `tenantId`; a draft from another user or workspace returns `404 NOT_FOUND`.

Path IDs must be UUIDs. A malformed UUID returns `422 VALIDATION_ERROR` before any database lookup. Request bodies must be JSON objects with `Content-Type: application/json`; malformed JSON returns `422 VALIDATION_ERROR`.

## Shared validation rules

| Field | Rule |
|---|---|
| `text` | Required trimmed string, 1–20,000 characters. This is the pasted job description. |
| `titleHint` | Optional trimmed string, at most 255 characters. Empty or omitted input is stored as `null`. |
| `companyHint` | Optional trimmed string, at most 255 characters. Empty or omitted input is stored as `null`. |
| `sourceUrl` | Optional string: `""` or a valid URL of at most 2,048 characters. Empty or omitted input is stored as `null`. It is never fetched by the server. |
| `status` | `REVIEW_CONFIRMED` or `REJECTED` for `PATCH`. Only a `PENDING` draft may change status. |
| `companyName` | Required trimmed application company name, 1–255 characters. |
| `title` | Required trimmed application role title, 1–255 characters. |
| `source` | Optional `ApplicationSource` value; default `OTHER`. |
| `appliedAt` | Optional `YYYY-MM-DD` date or `""`; default `""`, stored as `null` on the application. |
| `description` | Optional trimmed short summary, at most 4,000 characters; default `""`. The full pasted text is not copied into the application. |
| Query `status` | `ALL`, `PENDING`, `REVIEW_CONFIRMED`, `REJECTED`, or `FAILED`; default `ALL`. |
| Query `q` | Optional trimmed title substring, at most 255 characters. |
| Query `sort` | `updated`, `created`, or `title`; default `updated`. |
| Query `order` | `asc` or `desc`; default `desc`. |
| Query `page` | Integer from 1 to 10,000; default `1`. Page size is fixed at 20. |

Standard possible errors used by all endpoints:

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | No accessible workspace is available for imports. |
| `VALIDATION_ERROR` | 422 | One or more fields are invalid. |
| `NOT_FOUND` | 404 | The requested resource was not found. |
| `METHOD_NOT_ALLOWED` | 405 | The HTTP method is not supported for this route. |
| `CONFLICT` | 409 | The request conflicts with the current draft state. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

---

## 1. List import drafts

### Method and route

`GET /api/imports`

### Authentication

Required. Returns only drafts owned by the session user in accessible tenants.

### Request body

None.

### Query parameters

| Parameter | Type | Required | Default |
|---|---|---|---|
| `status` | string enum | No | `ALL` |
| `q` | string | No | — |
| `sort` | string enum | No | `updated` |
| `order` | string enum | No | `desc` |
| `page` | integer | No | `1` |

### Response

`200` with `{ data: ImportDraftList, meta }`.

| Field | Type | Description |
|---|---|---|
| `data.items[]` | array | Up to 20 draft list views. |
| `data.items[].id` | string | Draft UUID. |
| `data.items[].title` | string | Display title from the stored hint or a generated fallback. |
| `data.items[].company` | string or null | Company hint from the payload. |
| `data.items[].status` | string enum | Current `ImportDraftStatus` value. |
| `data.items[].statusLabel` | string | Human-readable status. |
| `data.items[].sourceTypeLabel` | string | Always `Job description`. |
| `data.items[].charCount` | number | Length of the stored text. |
| `data.items[].excerpt` | string | Collapsed plain-text excerpt, at most 160 characters. |
| `data.items[].createdLabel` | string | Creation time formatted in the user's time zone. |
| `data.items[].updatedLabel` | string | Update time formatted in the user's time zone. |
| `data.items[].applicationId` | string or null | Linked internal application UUID, when one exists. |
| `data.total` | number | Matching drafts across all pages. |
| `data.page` | number | Current page. |
| `data.pageSize` | number | Fixed at 20. |
| `data.totalPages` | number | Page count, at least 1. |
| `data.status` | string enum | Applied status filter. |
| `data.q` | string or null | Applied title filter. |
| `data.sort` | string enum | Applied sort. |
| `data.order` | string enum | Applied order. |

### Validation

Unknown or invalid query values are rejected with `422 VALIDATION_ERROR` and field details. The title filter is a case-insensitive substring match on the stored `title` column.

### Possible errors

`401 AUTH_REQUIRED`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`, `500 INTERNAL_ERROR`.

### Status codes

| Status | Meaning |
|---|---|
| `200` | Draft list returned. |
| `401` | No valid session. |
| `403` | No accessible workspace. |
| `422` | Invalid query parameter. |
| `500` | Unexpected server error. |

### Example requests

```http
GET /api/imports?status=PENDING&sort=updated&order=desc&page=1 HTTP/1.1
Cookie: better-auth.session_token=...
```

```js
await fetch("/api/imports?status=PENDING&page=1", {
  credentials: "same-origin",
});
```

### Example responses

`200 OK`:

```json
{
  "data": {
    "items": [
      {
        "id": "5f24e208-85a0-4a0f-8de6-2c7fc9adf8b2",
        "title": "Example Labs — Frontend engineer",
        "company": "Example Labs",
        "status": "PENDING",
        "statusLabel": "Awaiting review",
        "sourceTypeLabel": "Job description",
        "charCount": 4412,
        "excerpt": "We are hiring a frontend engineer to build accessible product interfaces…",
        "createdLabel": "26 Nov, 10:42",
        "updatedLabel": "26 Nov, 10:42",
        "applicationId": null
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20,
    "totalPages": 1,
    "status": "PENDING",
    "q": null,
    "sort": "updated",
    "order": "desc"
  },
  "meta": {
    "requestId": "req_01JQ7X9M2P4Z6A8C"
  }
}
```

`422 VALIDATION_ERROR`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "details": [{ "field": "page", "message": "Number must be greater than or equal to 1" }],
    "requestId": "req_01JQ7X9M2P4Z6A8C"
  }
}
```

---

## 2. Create an import draft

### Method and route

`POST /api/imports`

### Authentication

Required. Writes to the user's accessible personal workspace with `provider = null` and `sourceType = JOB_DESCRIPTION`.

### Request body

| Field | Type | Required |
|---|---|---|
| `titleHint` | string | No |
| `companyHint` | string | No |
| `sourceUrl` | string | No |
| `text` | string | Yes |

### Response

`201` with `{ data: ImportDraftView, meta }`.

| Field | Type | Description |
|---|---|---|
| `data` | object | The full draft view described in section 4, initially `PENDING`. |

### Validation

See shared validation rules. The draft is saved only when this endpoint is called; typing in the UI alone never writes to the database.

### Possible errors

`401 AUTH_REQUIRED`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`, `500 INTERNAL_ERROR`.

### Status codes

| Status | Meaning |
|---|---|
| `201` | Draft saved. |
| `401` | No valid session. |
| `403` | No accessible workspace. |
| `422` | Invalid body or malformed JSON. |
| `500` | Unexpected server error. |

### Example requests

```http
POST /api/imports HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{
  "titleHint": "Frontend engineer",
  "companyHint": "Example Labs",
  "sourceUrl": "https://example.com/careers/frontend-engineer",
  "text": "We are hiring a frontend engineer. Responsibilities include building accessible product interfaces..."
}
```

```js
await fetch("/api/imports", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  credentials: "same-origin",
  body: JSON.stringify({ text: "Pasted job description text" }),
});
```

### Example responses

`201 Created`:

```json
{
  "data": {
    "id": "5f24e208-85a0-4a0f-8de6-2c7fc9adf8b2",
    "title": "Example Labs — Frontend engineer",
    "company": "Example Labs",
    "status": "PENDING",
    "statusLabel": "Awaiting review",
    "sourceTypeLabel": "Job description",
    "charCount": 91,
    "excerpt": "We are hiring a frontend engineer. Responsibilities include building accessible product interfaces...",
    "createdLabel": "26 Nov, 10:42",
    "updatedLabel": "26 Nov, 10:42",
    "applicationId": null,
    "text": "We are hiring a frontend engineer. Responsibilities include building accessible product interfaces...",
    "titleHint": "Frontend engineer",
    "companyHint": "Example Labs",
    "sourceUrl": "https://example.com/careers/frontend-engineer",
    "error": null
  },
  "meta": {
    "requestId": "req_01JQ7X9M2P4Z6A8C"
  }
}
```

`422 VALIDATION_ERROR`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "details": [
      { "field": "text", "message": "Paste the job description you want to import" }
    ],
    "requestId": "req_01JQ7X9M2P4Z6A8C"
  }
}
```

---

## 3. Get an import draft

### Method and route

`GET /api/imports/{id}`

### Authentication

Required. The draft must belong to the session user in an accessible tenant.

### Request body

None. The path parameter `id` must be a UUID.

### Response

`200` with `{ data: ImportDraftView, meta }`. The full view shape is listed in section 4.

### Validation

A malformed UUID yields `422 VALIDATION_ERROR`. A well-formed UUID that does not resolve to an owned accessible draft yields `404 NOT_FOUND`.

### Possible errors

`401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`, `500 INTERNAL_ERROR`.

### Status codes

| Status | Meaning |
|---|---|
| `200` | Draft returned. |
| `401` | No valid session. |
| `403` | No accessible workspace. |
| `404` | Draft not found for this user and workspace. |
| `422` | Malformed UUID. |
| `500` | Unexpected server error. |

### Example requests

```http
GET /api/imports/5f24e208-85a0-4a0f-8de6-2c7fc9adf8b2 HTTP/1.1
Cookie: better-auth.session_token=...
```

```js
await fetch(`/api/imports/${draftId}`, { credentials: "same-origin" });
```

### Example responses

`200 OK` uses the same full draft view as the create response above.

`404 NOT_FOUND`:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Import draft not found.",
    "requestId": "req_01JQ7X9M2P4Z6A8C"
  }
}
```

---

## 4. Review and set draft status

### Method and route

`PATCH /api/imports/{id}`

### Authentication

Required. Only the owning user in an accessible tenant may review the draft.

### Request body

| Field | Type | Required | Allowed values |
|---|---|---|---|
| `status` | string | Yes | `REVIEW_CONFIRMED`, `REJECTED` |

### Response

`200` with `{ data: ImportDraftView, meta }`.

`ImportDraftView`:

| Field | Type | Description |
|---|---|---|
| `id` | string | Draft UUID. |
| `title` | string | Display title. |
| `company` | string or null | Company hint. |
| `status` | string enum | `PENDING`, `REVIEW_CONFIRMED`, `REJECTED`, or `FAILED`. |
| `statusLabel` | string | Human-readable status. |
| `sourceTypeLabel` | string | Always `Job description`. |
| `charCount` | number | Stored text length. |
| `excerpt` | string | Plain-text excerpt. |
| `createdLabel` | string | Formatted creation time. |
| `updatedLabel` | string | Formatted update time. |
| `applicationId` | string or null | Linked application UUID. |
| `text` | string | Full untrusted plain text. |
| `titleHint` | string or null | User-entered title hint. |
| `companyHint` | string or null | User-entered company hint. |
| `sourceUrl` | string or null | User-entered posting URL. |
| `error` | string or null | Stored error note; `null` for drafts created by this feature. |

### Validation

Only a `PENDING` draft may be confirmed or rejected. A second decision returns `409 CONFLICT`; the current status is never silently overwritten. `FAILED` is a schema value that Feature 17 never writes.

### Possible errors

`401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `422 VALIDATION_ERROR`, `500 INTERNAL_ERROR`.

### Status codes

| Status | Meaning |
|---|---|
| `200` | Status updated. |
| `401` | No valid session. |
| `403` | No accessible workspace. |
| `404` | Draft not found. |
| `409` | Draft is no longer `PENDING`. |
| `422` | Malformed UUID or invalid body. |
| `500` | Unexpected server error. |

### Example requests

```http
PATCH /api/imports/5f24e208-85a0-4a0f-8de6-2c7fc9adf8b2 HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{ "status": "REVIEW_CONFIRMED" }
```

```js
await fetch(`/api/imports/${draftId}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  credentials: "same-origin",
  body: JSON.stringify({ status: "REJECTED" }),
});
```

### Example responses

`200 OK` returns the full `ImportDraftView` with the new status.

`409 CONFLICT`:

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "This draft is already Confirmed.",
    "requestId": "req_01JQ7X9M2P4Z6A8C"
  }
}
```

---

## 5. Create an application from a confirmed draft

### Method and route

`POST /api/imports/{id}/application`

### Authentication

Required. The draft must be owned by the session user, in an accessible tenant, and have status `REVIEW_CONFIRMED`.

### Request body

| Field | Type | Required | Default |
|---|---|---|---|
| `companyName` | string | Yes | — |
| `title` | string | Yes | — |
| `source` | enum | No | `OTHER` |
| `appliedAt` | `YYYY-MM-DD` or `""` | No | `""` |
| `sourceUrl` | string | No | Draft URL when present, otherwise `null` |
| `description` | string | No | `""` |

### Response

`201` with `{ data: { id: string }, meta }`, where `id` is the new or already linked application UUID. The application is stage `SAVED`, outcome `NONE`, priority `0`, and currency `INR`; location, work mode, and salary fields are empty. Only the short summary supplied in this request is copied to the application. The complete pasted text remains in the import draft.

### Validation

The endpoint re-checks draft status on the server. A `PENDING`, `REJECTED`, or `FAILED` draft returns `409 CONFLICT`. If the draft already points to a live application, the same application ID is returned without creating a duplicate. No apply, email, or employer submission occurs.

### Possible errors

`401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `422 VALIDATION_ERROR`, `500 INTERNAL_ERROR`.

### Status codes

| Status | Meaning |
|---|---|
| `201` | Application created or already linked. |
| `401` | No valid session. |
| `403` | No accessible workspace. |
| `404` | Draft not found. |
| `409` | Draft is not confirmed. |
| `422` | Malformed UUID or invalid application fields. |
| `500` | Unexpected server error. |

### Example requests

```http
POST /api/imports/5f24e208-85a0-4a0f-8de6-2c7fc9adf8b2/application HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{
  "companyName": "Example Labs",
  "title": "Frontend engineer",
  "source": "COMPANY_SITE",
  "appliedAt": "2026-11-26",
  "description": "Short summary written by the user."
}
```

```js
await fetch(`/api/imports/${draftId}/application`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  credentials: "same-origin",
  body: JSON.stringify({
    companyName: "Example Labs",
    title: "Frontend engineer",
    source: "COMPANY_SITE",
  }),
});
```

### Example responses

`201 Created`:

```json
{
  "data": {
    "id": "0d3f11b6-8a77-4e38-9c42-4d5b9e2a6f10"
  },
  "meta": {
    "requestId": "req_01JQ7X9M2P4Z6A8C"
  }
}
```

`409 CONFLICT`:

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Confirm this import draft before creating an application.",
    "requestId": "req_01JQ7X9M2P4Z6A8C"
  }
}
```

---

## Out of scope

Calendar sync, file-upload import, LinkedIn/GitHub import, external provider connections, AI/LLM parsing, automatic application creation, auto-apply, email sending, employer submission, plan quotas, and billing are not implemented by this contract.
