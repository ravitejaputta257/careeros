# Applications API contract

Version: `1.0` · Feature: Job Application Tracker

All endpoints require a Better Auth session cookie and are scoped to the authenticated user plus tenants where the user has an `ACTIVE` membership and the tenant is active and not deleted. If no active workspace exists, `POST /api/applications` creates one `PERSONAL` workspace for the user in the same request. No sample or synthetic records are returned.

## Conventions

Success responses use:

```ts
{
  data: T;
  meta: {
    requestId: string;
    tenantId?: string;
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

---

## `GET /api/applications`

### Authentication

Required. Identity and tenant scope come from the session; no user or tenant query parameter is accepted.

### Request body

None.

### Query parameters

| Parameter | Type | Default | Validation |
|---|---|---|---|
| `q` | string | `""` | Max 100 characters. Matches title, company name, or location case-insensitively. |
| `stage` | `ALL` or application stage | `ALL` | One of `SAVED`, `APPLIED`, `SCREENING`, `ASSESSMENT`, `INTERVIEW`, `OFFER`, `REJECTED`, `WITHDRAWN`, `CLOSED`. |
| `view` | enum | `active` | `active`, `archived`, or `all`. |
| `sort` | enum | `updated` | `updated`, `applied`, `company`, or `title`. |
| `order` | enum | `desc` | `asc` or `desc`. |
| `page` | integer | `1` | 1–10000. Page size is fixed at 20. |

### Response

`200` returns an `ApplicationList`:

| Field | Type | Description |
|---|---|---|
| `items` | array | Up to 20 `ApplicationListItem` objects. |
| `total` | number | Matching non-deleted applications. |
| `page` | number | Current page. |
| `pageSize` | number | Always `20`. |
| `totalPages` | number | Always at least `1`. |
| `query` | object | Normalized query used for this response. |

`ApplicationListItem`:

```ts
{
  id: string;
  company: string;
  title: string;
  stage: ApplicationStage;
  stageLabel: string;
  sourceLabel: string;
  location: string | null;
  appliedLabel: string;
  updatedLabel: string;
  salaryLabel: string | null;
  archived: boolean;
}
```

### Possible errors

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No valid session. |
| `VALIDATION_ERROR` | 422 | Invalid query parameter. |
| `INTERNAL_ERROR` | 500 | Unexpected server or database failure. |

### Example request

```bash
curl -i "http://localhost:3000/api/applications?q=cognizant&stage=APPLIED&view=active&sort=updated&order=desc&page=1" \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "3f6d0a78-7c1a-4e9b-9a4b-2d1f8c0a5e11",
        "company": "Cognizant",
        "title": "GenC Software Engineer",
        "stage": "APPLIED",
        "stageLabel": "Applied",
        "sourceLabel": "Company Site",
        "location": "Bengaluru, India",
        "appliedLabel": "23 Nov",
        "updatedLabel": "25 Nov",
        "salaryLabel": "₹6,00,000 – ₹9,00,000",
        "archived": false
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20,
    "totalPages": 1,
    "query": {
      "q": "cognizant",
      "stage": "APPLIED",
      "view": "active",
      "sort": "updated",
      "order": "desc",
      "page": 1,
      "pageSize": 20
    }
  },
  "meta": {
    "requestId": "req_9d3d5b21-0e5a-4b8c-9c2f-1f7a6b0d4c33",
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

---

## `POST /api/applications`

### Authentication

Required.

### Request body

| Field | Type | Required | Validation |
|---|---|---|---|
| `companyName` | string | Yes | 1–255 characters. Upserted per tenant. |
| `title` | string | Yes | 1–255 characters. |
| `stage` | enum | Yes | Any application stage. Defaults in UI to `SAVED`. |
| `source` | enum | Yes | `JOB_BOARD`, `REFERRAL`, `COMPANY_SITE`, `RECRUITER`, `CAMPUS`, `LINKEDIN`, `COLD_EMAIL`, or `OTHER`. |
| `appliedAt` | string or `""` | Yes | `YYYY-MM-DD` or empty. |
| `location` | string | Yes | Max 255 characters; empty allowed. |
| `workMode` | string | Yes | Max 100 characters; empty allowed. |
| `salaryMin` | string | Yes | Positive number with up to two decimals, or empty. |
| `salaryMax` | string | Yes | Positive number with up to two decimals, or empty. Must be `>= salaryMin` when both are set. |
| `currency` | string | Yes | Exactly three letters. Defaults in UI to `INR`. |
| `sourceUrl` | string | Yes | Valid URL up to 2048 characters, or empty. |
| `description` | string | Yes | Max 4000 characters; empty allowed. |
| `outcome` | enum | Yes | `NONE`, `OFFER`, `REJECTED`, `WITHDRAWN`, `NO_RESPONSE`, or `ACCEPTED`. |
| `priority` | string | Yes | Integer string from `-100` to `100`. |

### Response

`201` returns the same `ApplicationDetail` shape documented under `GET /api/applications/{id}`. A `CREATED` timeline event is stored with the initial stage.

### Possible errors

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No valid session. |
| `VALIDATION_ERROR` | 422 | Invalid body. `details` contains field-level messages. |
| `CONFLICT` | 409 | Personal workspace could not be created due to a slug race. |
| `INTERNAL_ERROR` | 500 | Unexpected server or database failure. |

### Example request

```bash
curl -i -X POST http://localhost:3000/api/applications \
  -H "Content-Type: application/json" \
  -H "Cookie: better-auth.session_token=..." \
  -d '{
    "companyName": "Cognizant",
    "title": "GenC Software Engineer",
    "stage": "APPLIED",
    "source": "COMPANY_SITE",
    "appliedAt": "2026-11-23",
    "location": "Bengaluru, India",
    "workMode": "Hybrid",
    "salaryMin": "600000",
    "salaryMax": "900000",
    "currency": "INR",
    "sourceUrl": "",
    "description": "Applied through campus drive.",
    "outcome": "NONE",
    "priority": "2"
  }'
```

### Example response

```json
{
  "data": {
    "id": "3f6d0a78-7c1a-4e9b-9a4b-2d1f8c0a5e11",
    "companyName": "Cognizant",
    "title": "GenC Software Engineer",
    "stage": "APPLIED",
    "stageLabel": "Applied",
    "outcome": "NONE",
    "outcomeLabel": "None",
    "source": "COMPANY_SITE",
    "sourceLabel": "Company Site",
    "sourceUrl": null,
    "location": "Bengaluru, India",
    "workMode": "Hybrid",
    "salaryMin": "600000.00",
    "salaryMax": "900000.00",
    "currency": "INR",
    "salaryLabel": "₹6,00,000 – ₹9,00,000",
    "description": "Applied through campus drive.",
    "appliedAt": "2026-11-23",
    "appliedLabel": "23 Nov",
    "priority": 2,
    "archived": false,
    "createdLabel": "25 Nov, 11:40",
    "updatedLabel": "25 Nov, 11:40",
    "timeline": [
      {
        "id": "b8c1f4e0-2d6a-4f2a-9c31-6e0f8a5d3b22",
        "type": "CREATED",
        "typeLabel": "Created",
        "fromStageLabel": null,
        "toStageLabel": "Applied",
        "note": null,
        "occurredAt": "2026-11-25T11:40:00.000Z",
        "occurredLabel": "25 Nov, 11:40"
      }
    ]
  },
  "meta": {
    "requestId": "req_1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d"
  }
}
```

---

## `GET /api/applications/{id}`

### Authentication

Required.

### Request body

None.

### Path parameters

| Parameter | Type | Validation |
|---|---|---|
| `id` | UUID | Must be a valid UUID. |

### Response

`200` returns `ApplicationDetail`:

| Field | Type | Description |
|---|---|---|
| `id` | string | Application UUID. |
| `companyName` | string | Linked company name. |
| `title` | string | Role title. |
| `stage`, `stageLabel` | string | Current stage and display label. |
| `outcome`, `outcomeLabel` | string | Outcome and display label. |
| `source`, `sourceLabel` | string | Source and display label. |
| `sourceUrl` | string or null | Original job posting URL. |
| `location`, `workMode` | string or null | Optional location fields. |
| `salaryMin`, `salaryMax` | string or null | Decimal strings for editing. |
| `currency` | string | Three-letter currency code. |
| `salaryLabel` | string or null | Formatted display value. |
| `description` | string or null | Role notes. |
| `appliedAt` | string or null | `YYYY-MM-DD` for editing. |
| `appliedLabel` | string | Display date. |
| `priority` | number | Priority from -100 to 100. |
| `archived` | boolean | Archive state. |
| `createdLabel`, `updatedLabel` | string | User-timezone display timestamps. |
| `timeline` | array | Up to 50 newest `ApplicationEvent` records. |

`timeline[]` fields: `id`, `type`, `typeLabel`, `fromStageLabel`, `toStageLabel`, `note`, `occurredAt`, `occurredLabel`.

### Possible errors

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No valid session. |
| `VALIDATION_ERROR` | 422 | Invalid UUID. |
| `NOT_FOUND` | 404 | Application does not exist in the user's active tenants. |
| `INTERNAL_ERROR` | 500 | Unexpected server or database failure. |

### Example request

```bash
curl -i http://localhost:3000/api/applications/3f6d0a78-7c1a-4e9b-9a4b-2d1f8c0a5e11 \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

See the `POST` example response above; the shape is identical.

---

## `PATCH /api/applications/{id}`

### Authentication

Required.

### Request body

Any subset of the `POST /api/applications` fields, plus:

| Field | Type | Description |
|---|---|---|
| `archived` | boolean | Hides the application from the active view without deleting it. |

At least one field must be supplied. Fields set to empty strings are cleared to `null` where the column is nullable. Changing `stage` writes a `STAGE_CHANGED` timeline event.

### Response

`200` returns the updated `ApplicationDetail`.

### Possible errors

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No valid session. |
| `VALIDATION_ERROR` | 422 | Invalid UUID, invalid body, or empty update. |
| `NOT_FOUND` | 404 | Application does not exist in the user's active tenants. |
| `INTERNAL_ERROR` | 500 | Unexpected server or database failure. |

### Example request

```bash
curl -i -X PATCH http://localhost:3000/api/applications/3f6d0a78-7c1a-4e9b-9a4b-2d1f8c0a5e11 \
  -H "Content-Type: application/json" \
  -H "Cookie: better-auth.session_token=..." \
  -d '{"stage":"INTERVIEW","priority":"4"}'
```

### Example response

```json
{
  "data": {
    "id": "3f6d0a78-7c1a-4e9b-9a4b-2d1f8c0a5e11",
    "stage": "INTERVIEW",
    "stageLabel": "Interview",
    "priority": 4,
    "timeline": [
      {
        "type": "STAGE_CHANGED",
        "typeLabel": "Stage Changed",
        "fromStageLabel": "Applied",
        "toStageLabel": "Interview",
        "note": null,
        "occurredAt": "2026-11-25T12:05:00.000Z",
        "occurredLabel": "25 Nov, 12:05"
      }
    ]
  },
  "meta": {
    "requestId": "req_2b3c4d5e-6f70-481b-9c2d-3e4f5a6b7c8d"
  }
}
```

The abbreviated response above shows changed fields and one timeline item; the real response contains the full `ApplicationDetail`.

---

## `DELETE /api/applications/{id}`

### Authentication

Required.

### Request body

None.

### Response

`204 No Content`. The application is soft-deleted by setting `deletedAt`; related records remain for audit history.

### Possible errors

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No valid session. |
| `VALIDATION_ERROR` | 422 | Invalid UUID. |
| `NOT_FOUND` | 404 | Application does not exist in the user's active tenants. |
| `INTERNAL_ERROR` | 500 | Unexpected server or database failure. |

### Example request

```bash
curl -i -X DELETE http://localhost:3000/api/applications/3f6d0a78-7c1a-4e9b-9a4b-2d1f8c0a5e11 \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

```http
HTTP/1.1 204 No Content
```

---

## `POST /api/applications/{id}/events`

### Authentication

Required.

### Request body

| Field | Type | Required | Validation |
|---|---|---|---|
| `note` | string | Yes | 1–2000 characters after trimming. |

### Response

`201` returns the created `ApplicationEvent` identifier:

```ts
{ id: string }
```

The event is stored with type `NOTE_ADDED` and appears in the application timeline.

### Possible errors

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No valid session. |
| `VALIDATION_ERROR` | 422 | Invalid UUID or note. |
| `NOT_FOUND` | 404 | Application does not exist in the user's active tenants. |
| `INTERNAL_ERROR` | 500 | Unexpected server or database failure. |

### Example request

```bash
curl -i -X POST http://localhost:3000/api/applications/3f6d0a78-7c1a-4e9b-9a4b-2d1f8c0a5e11/events \
  -H "Content-Type: application/json" \
  -H "Cookie: better-auth.session_token=..." \
  -d '{"note":"Recruiter confirmed the technical round for Friday."}'
```

### Example response

```json
{
  "data": {
    "id": "c9d2e5f8-1a3b-4c6d-8e0f-2b4a6c8d0e12"
  },
  "meta": {
    "requestId": "req_3c4d5e6f-7081-492c-ad3e-4f5a6b7c8d9e"
  }
}
```

---

## Shared error example

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "details": [
      {
        "field": "salaryMax",
        "message": "Maximum salary must be greater than or equal to minimum salary"
      }
    ],
    "requestId": "req_4d5e6f70-8192-4a3d-be4f-5a6b7c8d9e01"
  }
}
```
