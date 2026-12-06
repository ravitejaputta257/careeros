# Resumes API contract

Version: `1.0` · Feature: Resume Builder (P0)

All endpoints require a Better Auth session cookie. Resumes are scoped to the authenticated user and to a workspace the user can access. The user ID and tenant are always taken from the session and stored records; no user or tenant query parameter is accepted. Template records are shared catalog data.

The examples below use illustrative UUIDs and content shapes. No sample or synthetic resume records are seeded.

## Conventions

JSON success responses use:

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

The PDF export endpoint is the only exception: it returns a binary `application/pdf` body with `Content-Disposition: attachment`.

### Common status codes

| Status | Meaning |
|---|---|
| `200` | Read, update, sync, status change, or reorder succeeded. |
| `201` | A resume, version, or section was created. |
| `204` | Deletion succeeded. No body is returned. |
| `401` | No valid session. |
| `404` | Resource does not exist for this user, or a path ID/version ID is unknown. |
| `409` | Request conflicts with a locked/submitted version, or the last version cannot be deleted. |
| `422` | Request body, path ID, or query parameter failed validation. |
| `500` | Unexpected server, database, or PDF-rendering failure. |

### Common possible errors

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No valid session. |
| `VALIDATION_ERROR` | 422 | Invalid body, path ID, or query parameter. `details` contains field-level messages. |
| `NOT_FOUND` | 404 | Template, resume, version, or section not found for this user. |
| `CONFLICT` | 409 | Locked/submitted version edits, or deleting the final version. |
| `INTERNAL_ERROR` | 500 | Unexpected failure. |

### Resource shapes

`ResumeTemplateItem`:

```ts
{
  key: "standard" | "compact";
  name: string;
  description: string;
  category: string;
  isPremium: boolean;
  density: "comfortable" | "compact";
}
```

`ResumeListItem`:

```ts
{
  id: string;
  name: string;
  templateName: string;
  isDefault: boolean;
  versionCount: number;
  activeVersionLabel: string | null;
  updatedLabel: string;
}
```

`ResumeVersionItem`:

```ts
{
  id: string;
  versionNumber: number;
  label: string;
  status: "DRAFT" | "ACTIVE" | "SUBMITTED" | "ARCHIVED";
  statusLabel: string;
  statusVariant: "default" | "success" | "warning" | "outline";
  isLocked: boolean;
  sectionCount: number;
  updatedLabel: string;
}
```

`ResumeSectionItem`:

```ts
{
  id: string;
  type:
    | "SUMMARY" | "EXPERIENCE" | "EDUCATION" | "PROJECTS" | "SKILLS"
    | "CERTIFICATIONS" | "AWARDS" | "PUBLICATIONS" | "LANGUAGES"
    | "LINKS" | "CUSTOM";
  typeLabel: string;
  title: string;
  content: {
    text?: string;
    items?: Array<Record<string, string | boolean>>;
    source?: { kind: "profile" | "manual"; key?: string; fingerprint?: string };
  };
  sortOrder: number;
  visible: boolean;
  sourceLabel: "Profile" | "Manual";
  editable: boolean;
}
```

`ResumeDetail`:

```ts
{
  id: string;
  name: string;
  templateKey: "standard" | "compact";
  templateName: string;
  isDefault: boolean;
  createdLabel: string;
  updatedLabel: string;
  versions: ResumeVersionItem[];
  selectedVersion: ResumeVersionItem & { sourceProfileSnapshot: unknown };
  sections: ResumeSectionItem[];
  document: ResumeDocument;
  quality: Array<{
    id: string;
    severity: "warning" | "info";
    message: string;
    sectionId?: string;
  }>;
  canEdit: boolean;
}
```

`ResumeDocument` is the normalized model shared by the browser preview and the PDF renderer. It contains `id`, `name`, `headline`, `summary`, `location`, `email`, `links`, `templateKey`, `templateName`, `density`, and `sections`. A document section contains `id`, `type`, `title`, and `blocks`; a block contains `id`, `title`, optional `subtitle`, `meta`, `dateLabel`, `detail`, `bullets`, `tags`, and `url`.

Quality findings are computed on demand and are never persisted. They check visible-section presence, summary length, dates, bullet length, weak openings, and unsupported claims.

### Version rules

- `DRAFT` and `ACTIVE` versions are editable.
- Setting a version to `SUBMITTED` locks it. Locked versions cannot be edited, renamed, deleted, or returned to `DRAFT`; duplicate them instead.
- `ARCHIVED` is allowed from a locked version but stays locked.
- Creating or activating a version demotes the previous `ACTIVE` version to `DRAFT`.
- A resume must keep at least one version.
- `POST .../sync` refreshes profile-sourced sections only when their stored content still matches the last profile fingerprint. Manual edits to those sections are preserved. Submitted or locked versions cannot be synced.

---

## `GET /api/resume-templates`

### Method and route

`GET /api/resume-templates`

### Authentication

Required. Any authenticated user can read the shared, active template catalog.

### Request body

None.

### Validation

None.

### Response

`200` with `{ data: { items: ResumeTemplateItem[] }, meta }`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `500`.

### Example request

```http
GET /api/resume-templates
Cookie: better-auth.session_token=...
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "key": "standard",
        "name": "Standard ATS",
        "description": "A balanced single-column layout with clear headings and selectable text.",
        "category": "ATS",
        "isPremium": false,
        "density": "comfortable"
      }
    ]
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `GET /api/resumes`

### Method and route

`GET /api/resumes`

### Authentication

Required. Only resumes owned by the session user are returned.

### Request body

None.

### Validation

| Query | Type | Default | Rules |
|---|---|---|---|
| `q` | string | empty | Maximum 100 characters; matches resume name or template name. |
| `sort` | string | `updated` | One of `updated`, `name`, `created`. |
| `order` | string | `desc` | One of `asc`, `desc`. |
| `page` | number | `1` | Integer from 1 to 10000. Page size is fixed at 10. |

### Response

`200` with a paginated `ResumeList`: `{ items, total, page, pageSize, totalPages, query }` inside `data`; pagination values are also mirrored in `meta`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `422`, `500`.

### Example request

```http
GET /api/resumes?q=frontend&sort=updated&order=desc&page=1
Cookie: better-auth.session_token=...
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01",
        "name": "Frontend Engineer resume",
        "templateName": "Standard ATS",
        "isDefault": true,
        "versionCount": 2,
        "activeVersionLabel": "Application version",
        "updatedLabel": "25 Nov 2026, 14:30"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1,
    "query": { "q": "frontend", "sort": "updated", "order": "desc", "page": 1, "pageSize": 10 }
  },
  "meta": {
    "requestId": "req_01JQ...",
    "page": 1,
    "pageSize": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

---

## `POST /api/resumes`

### Method and route

`POST /api/resumes`

### Authentication

Required. A personal workspace is created lazily if the user does not already have one.

### Request body

```ts
{
  name: string;
  templateKey: "standard" | "compact";
  startFromProfile: boolean;
  isDefault: boolean;
}
```

### Validation

- `name` is required, trimmed, and at most 255 characters.
- `templateKey` must be an active seeded template key.
- `startFromProfile` and `isDefault` are booleans.
- Creating a default resume clears the default flag on the user's other non-deleted resumes in the same transaction.

### Response

`201` with the complete `ResumeDetail` in `data`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND` (unknown template), `INTERNAL_ERROR`.

### Status codes

`201`, `401`, `404`, `422`, `500`.

### Example request

```http
POST /api/resumes
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{
  "name": "Frontend Engineer resume",
  "templateKey": "standard",
  "startFromProfile": true,
  "isDefault": false
}
```

### Example response

```json
{
  "data": {
    "id": "3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01",
    "name": "Frontend Engineer resume",
    "templateKey": "standard",
    "templateName": "Standard ATS",
    "isDefault": false,
    "versions": [
      {
        "id": "9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f",
        "versionNumber": 1,
        "label": "Initial draft",
        "status": "DRAFT",
        "isLocked": false,
        "sectionCount": 0,
        "updatedLabel": "25 Nov 2026, 14:30"
      }
    ],
    "canEdit": true
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `GET /api/resumes/{id}`

### Method and route

`GET /api/resumes/{id}` with optional `?version={versionId}`.

### Authentication

Required. The resume must belong to the session user and an accessible workspace.

### Request body

None.

### Validation

- `id` must be a UUID.
- If `version` is supplied it must be a UUID belonging to this resume; otherwise the response is `404`, not a silent fallback.
- The default selection is the newest version by `versionNumber`.

### Response

`200` with a complete `ResumeDetail`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```http
GET /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01?version=9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f
Cookie: better-auth.session_token=...
```

### Example response

```json
{
  "data": {
    "id": "3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01",
    "name": "Frontend Engineer resume",
    "templateKey": "compact",
    "templateName": "Compact ATS",
    "sections": [],
    "document": {
      "id": "3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01",
      "name": "Frontend Engineer resume",
      "headline": "",
      "summary": "",
      "location": "",
      "email": "user@example.com",
      "links": [],
      "templateKey": "compact",
      "templateName": "Compact ATS",
      "density": "compact",
      "sections": []
    },
    "quality": [
      {
        "id": "no-visible-sections",
        "severity": "warning",
        "message": "Add at least one visible section before exporting."
      }
    ],
    "canEdit": true
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `PATCH /api/resumes/{id}`

### Method and route

`PATCH /api/resumes/{id}`

### Authentication

Required; owner only.

### Request body

At least one of:

```ts
{
  name?: string;
  templateKey?: "standard" | "compact";
  isDefault?: boolean;
}
```

### Validation

- `id` must be a UUID.
- `name`, when supplied, is required, trimmed, and at most 255 characters.
- `templateKey`, when supplied, must be active.
- An empty body is rejected.
- Setting `isDefault: true` clears the flag on the user's other non-deleted resumes.

### Response

`200` with the updated `ResumeDetail`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```http
PATCH /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{ "name": "Product Engineer resume", "isDefault": true }
```

### Example response

```json
{
  "data": {
    "id": "3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01",
    "name": "Product Engineer resume",
    "isDefault": true,
    "canEdit": true
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `DELETE /api/resumes/{id}`

### Method and route

`DELETE /api/resumes/{id}`

### Authentication

Required; owner only.

### Request body

None.

### Validation

`id` must be a UUID. Deletion is soft: the resume and its versions remain in the database with `deletedAt` set and the default flag cleared.

### Response

`204` with no body.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`204`, `401`, `404`, `422`, `500`.

### Example request

```http
DELETE /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01
Cookie: better-auth.session_token=...
```

### Example response

```http
HTTP/1.1 204 No Content
```

---

## `GET /api/resumes/{id}/versions`

### Method and route

`GET /api/resumes/{id}/versions`

### Authentication

Required; owner only.

### Request body

None.

### Validation

`id` must be a UUID.

### Response

`200` with `{ items: ResumeVersionItem[] }`. Versions are ordered by descending `versionNumber`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```http
GET /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions
Cookie: better-auth.session_token=...
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f",
        "versionNumber": 1,
        "label": "Initial draft",
        "status": "DRAFT",
        "statusLabel": "Draft",
        "statusVariant": "outline",
        "isLocked": false,
        "sectionCount": 3,
        "updatedLabel": "25 Nov 2026, 14:30"
      }
    ]
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `POST /api/resumes/{id}/versions`

### Method and route

`POST /api/resumes/{id}/versions`

### Authentication

Required; owner only.

### Request body

```ts
{ label?: string; status: "DRAFT" | "ACTIVE" }
```

### Validation

- `id` must be a UUID.
- `label`, when supplied, is trimmed and at most 255 characters; otherwise `Version {n}` is used.
- `status` must be `DRAFT` or `ACTIVE`. `SUBMITTED` and `ARCHIVED` must be set through the status endpoint.
- An `ACTIVE` creation demotes the existing active version to `DRAFT`.

### Response

`201` with the created `ResumeVersionItem`. A newly created version starts with no sections; duplicate an existing version to copy its sections.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`201`, `401`, `404`, `422`, `500`.

### Example request

```http
POST /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{ "label": "Backend application", "status": "ACTIVE" }
```

### Example response

```json
{
  "data": {
    "id": "5d6e7f80-1a2b-4c3d-8e9f-0a1b2c3d4e60",
    "versionNumber": 2,
    "label": "Backend application",
    "status": "ACTIVE",
    "statusLabel": "Active",
    "statusVariant": "success",
    "isLocked": false,
    "sectionCount": 0,
    "updatedLabel": "25 Nov 2026, 16:05"
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `GET /api/resumes/{id}/versions/{versionId}`

### Method and route

`GET /api/resumes/{id}/versions/{versionId}`

### Authentication

Required; owner only.

### Request body

None.

### Validation

Both path IDs must be UUIDs and the version must belong to the resume.

### Response

`200` with the `ResumeVersionItem`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```http
GET /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f
Cookie: better-auth.session_token=...
```

### Example response

```json
{
  "data": {
    "id": "9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f",
    "versionNumber": 1,
    "label": "Initial draft",
    "status": "DRAFT",
    "statusLabel": "Draft",
    "statusVariant": "outline",
    "isLocked": false,
    "sectionCount": 3,
    "updatedLabel": "25 Nov 2026, 14:30"
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `PATCH /api/resumes/{id}/versions/{versionId}`

### Method and route

`PATCH /api/resumes/{id}/versions/{versionId}`

### Authentication

Required; owner only.

### Request body

```ts
{ label: string }
```

### Validation

- Both path IDs must be UUIDs.
- `label` is required, trimmed, and at most 255 characters.
- Locked or submitted versions cannot be renamed; duplicate them first.

### Response

`200` with the updated `ResumeVersionItem`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `409`, `422`, `500`.

### Example request

```http
PATCH /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{ "label": "Product company application" }
```

### Example response

```json
{
  "data": {
    "id": "9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f",
    "label": "Product company application",
    "status": "DRAFT",
    "isLocked": false
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `DELETE /api/resumes/{id}/versions/{versionId}`

### Method and route

`DELETE /api/resumes/{id}/versions/{versionId}`

### Authentication

Required; owner only.

### Request body

None.

### Validation

- Both path IDs must be UUIDs.
- Locked or submitted versions cannot be deleted.
- A resume's final version cannot be deleted.

### Response

`204` with no body.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Status codes

`204`, `401`, `404`, `409`, `422`, `500`.

### Example request

```http
DELETE /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f
Cookie: better-auth.session_token=...
```

### Example response

```http
HTTP/1.1 204 No Content
```

---

## `PATCH /api/resumes/{id}/versions/{versionId}/status`

### Method and route

`PATCH /api/resumes/{id}/versions/{versionId}/status`

### Authentication

Required; owner only.

### Request body

```ts
{ status: "DRAFT" | "ACTIVE" | "SUBMITTED" | "ARCHIVED" }
```

### Validation

- Both path IDs must be UUIDs.
- `status` must be one of the four version statuses.
- A locked version may only move to `ARCHIVED`.
- Setting `ACTIVE` demotes any other active version to `DRAFT`.
- Setting `SUBMITTED` sets `isLocked: true`.

### Response

`200` with the updated `ResumeVersionItem`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `409`, `422`, `500`.

### Example request

```http
PATCH /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f/status
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{ "status": "SUBMITTED" }
```

### Example response

```json
{
  "data": {
    "id": "9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f",
    "status": "SUBMITTED",
    "statusLabel": "Submitted",
    "statusVariant": "warning",
    "isLocked": true
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `POST /api/resumes/{id}/versions/{versionId}/duplicate`

### Method and route

`POST /api/resumes/{id}/versions/{versionId}/duplicate`

### Authentication

Required; owner only.

### Request body

Optional JSON body:

```ts
{ label?: string }
```

An omitted body or `{}` is accepted.

### Validation

- Both path IDs must be UUIDs.
- `label`, when supplied, is trimmed and at most 255 characters; otherwise `Version {n} copy` is used.
- The duplicate is always a new unlocked `DRAFT` with copied sections and a new snapshot. Submitted versions can be duplicated.

### Response

`201` with the new `ResumeVersionItem`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`201`, `401`, `404`, `422`, `500`.

### Example request

```http
POST /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f/duplicate
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{ "label": "Tailored draft" }
```

### Example response

```json
{
  "data": {
    "id": "7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d",
    "versionNumber": 2,
    "label": "Tailored draft",
    "status": "DRAFT",
    "isLocked": false,
    "sectionCount": 3
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `POST /api/resumes/{id}/versions/{versionId}/sync`

### Method and route

`POST /api/resumes/{id}/versions/{versionId}/sync`

### Authentication

Required; owner only.

### Request body

None. Any supplied body is ignored.

### Validation

Both path IDs must be UUIDs. Locked or submitted versions cannot be synced.

### Response

`200` with `{ synced: true, version: ResumeVersionItem }`. Profile-sourced sections are refreshed only when they still match their stored fingerprint; manual overrides are preserved. The version's profile snapshot is refreshed in the same transaction.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `409`, `422`, `500`.

### Example request

```http
POST /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f/sync
Cookie: better-auth.session_token=...
```

### Example response

```json
{
  "data": {
    "synced": true,
    "version": {
      "id": "9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f",
      "status": "DRAFT",
      "isLocked": false,
      "sectionCount": 4
    }
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `GET /api/resumes/{id}/versions/{versionId}/sections`

### Method and route

`GET /api/resumes/{id}/versions/{versionId}/sections`

### Authentication

Required; owner only.

### Request body

None.

### Validation

All path IDs must be UUIDs.

### Response

`200` with `{ items: ResumeSectionItem[] }` ordered by `sortOrder`, then creation time.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```http
GET /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f/sections
Cookie: better-auth.session_token=...
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "b1c2d3e4-5f60-4a7b-8c9d-0e1f2a3b4c5d",
        "type": "SUMMARY",
        "typeLabel": "Summary",
        "title": "Summary",
        "content": {
          "text": "Frontend engineer with four years of experience building accessible product interfaces.",
          "source": { "kind": "manual" }
        },
        "sortOrder": 0,
        "visible": true,
        "sourceLabel": "Manual",
        "editable": true
      }
    ]
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `POST /api/resumes/{id}/versions/{versionId}/sections`

### Method and route

`POST /api/resumes/{id}/versions/{versionId}/sections`

### Authentication

Required; owner only.

### Request body

```ts
{
  type:
    | "SUMMARY" | "EXPERIENCE" | "EDUCATION" | "PROJECTS" | "SKILLS"
    | "CERTIFICATIONS" | "AWARDS" | "PUBLICATIONS" | "LANGUAGES"
    | "LINKS" | "CUSTOM";
  title?: string;
  content: { text?: string; items?: Array<Record<string, string | boolean>>; source?: object };
  sortOrder: number;
  visible: boolean;
}
```

### Validation

- `type` determines the required content shape. `SUMMARY` and `CUSTOM` require non-empty `text`; all other types require a non-empty `items` array.
- Item fields are trimmed strings or booleans. Dates use `YYYY-MM-DD` or an empty string; URLs must be absolute `http(s)` URLs or an empty string.
- End dates cannot precede start dates, and current roles cannot have an end date.
- `title`, when supplied, is at most 255 characters; otherwise the type label is used.
- `sortOrder` is an integer from 0 to 9999; `visible` is required.
- Locked or submitted versions cannot accept sections.

### Response

`201` with the created `ResumeSectionItem`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Status codes

`201`, `401`, `404`, `409`, `422`, `500`.

### Example request

```http
POST /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f/sections
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{
  "type": "SUMMARY",
  "title": "Summary",
  "content": {
    "text": "Frontend engineer with four years of experience building accessible product interfaces."
  },
  "sortOrder": 0,
  "visible": true
}
```

### Example response

```json
{
  "data": {
    "id": "b1c2d3e4-5f60-4a7b-8c9d-0e1f2a3b4c5d",
    "type": "SUMMARY",
    "title": "Summary",
    "content": {
      "text": "Frontend engineer with four years of experience building accessible product interfaces."
    },
    "sortOrder": 0,
    "visible": true,
    "sourceLabel": "Manual",
    "editable": true
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `POST /api/resumes/{id}/versions/{versionId}/sections/reorder`

### Method and route

`POST /api/resumes/{id}/versions/{versionId}/sections/reorder`

### Authentication

Required; owner only.

### Request body

```ts
Array<{ id: string; sortOrder: number }>
```

### Validation

- The body is an array with 1 to 100 entries.
- Every `id` must be a UUID belonging to this version; otherwise the request is `404`.
- Every `sortOrder` is an integer from 0 to 9999.
- Locked or submitted versions cannot be reordered.

### Response

`200` with `{ items: ResumeSectionItem[] }` in the new order.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `409`, `422`, `500`.

### Example request

```http
POST /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f/sections/reorder
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
[
  { "id": "b1c2d3e4-5f60-4a7b-8c9d-0e1f2a3b4c5d", "sortOrder": 0 },
  { "id": "c2d3e4f5-6071-4b8c-9d0e-1f2a3b4c5d6e", "sortOrder": 10 }
]
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "b1c2d3e4-5f60-4a7b-8c9d-0e1f2a3b4c5d",
        "sortOrder": 0,
        "visible": true
      },
      {
        "id": "c2d3e4f5-6071-4b8c-9d0e-1f2a3b4c5d6e",
        "sortOrder": 10,
        "visible": true
      }
    ]
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `GET /api/resumes/{id}/versions/{versionId}/sections/{sectionId}`

### Method and route

`GET /api/resumes/{id}/versions/{versionId}/sections/{sectionId}`

### Authentication

Required; owner only.

### Request body

None.

### Validation

All path IDs must be UUIDs and the section must belong to the version.

### Response

`200` with the `ResumeSectionItem`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```http
GET /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f/sections/b1c2d3e4-5f60-4a7b-8c9d-0e1f2a3b4c5d
Cookie: better-auth.session_token=...
```

### Example response

```json
{
  "data": {
    "id": "b1c2d3e4-5f60-4a7b-8c9d-0e1f2a3b4c5d",
    "type": "SUMMARY",
    "title": "Summary",
    "content": { "text": "Frontend engineer with four years of experience." },
    "sortOrder": 0,
    "visible": true
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `PATCH /api/resumes/{id}/versions/{versionId}/sections/{sectionId}`

### Method and route

`PATCH /api/resumes/{id}/versions/{versionId}/sections/{sectionId}`

### Authentication

Required; owner only.

### Request body

Any subset of:

```ts
{
  type?: ResumeSectionType;
  title?: string;
  content?: { text?: string; items?: Array<Record<string, string | boolean>>; source?: object };
  sortOrder?: number;
  visible?: boolean;
}
```

### Validation

- All path IDs must be UUIDs.
- An empty body is rejected.
- When `content` is supplied it is validated against the resulting section type (the supplied `type`, or the stored type).
- `visible` and `sortOrder` may be changed without supplying content.
- The stored `source` fingerprint is preserved so profile sync can detect manual overrides.
- Locked or submitted versions cannot accept section edits.

### Response

`200` with the updated `ResumeSectionItem`.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `404`, `409`, `422`, `500`.

### Example request

```http
PATCH /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f/sections/b1c2d3e4-5f60-4a7b-8c9d-0e1f2a3b4c5d
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{ "visible": false }
```

### Example response

```json
{
  "data": {
    "id": "b1c2d3e4-5f60-4a7b-8c9d-0e1f2a3b4c5d",
    "type": "SUMMARY",
    "visible": false,
    "editable": true
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## `DELETE /api/resumes/{id}/versions/{versionId}/sections/{sectionId}`

### Method and route

`DELETE /api/resumes/{id}/versions/{versionId}/sections/{sectionId}`

### Authentication

Required; owner only.

### Request body

None.

### Validation

All path IDs must be UUIDs and the section must belong to the version. Locked or submitted versions cannot lose sections.

### Response

`204` with no body.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Status codes

`204`, `401`, `404`, `409`, `422`, `500`.

### Example request

```http
DELETE /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f/sections/b1c2d3e4-5f60-4a7b-8c9d-0e1f2a3b4c5d
Cookie: better-auth.session_token=...
```

### Example response

```http
HTTP/1.1 204 No Content
```

---

## `POST /api/resumes/{id}/versions/{versionId}/export`

### Method and route

`POST /api/resumes/{id}/versions/{versionId}/export`

### Authentication

Required; owner only.

### Request body

```ts
{ format: "PDF" }
```

### Validation

- All path IDs must be UUIDs.
- `format` must be exactly `PDF`.
- The export uses the same normalized `ResumeDocument` as the preview.
- A `ResumeExport` row is written as `PROCESSING` and becomes `COMPLETED` or `FAILED`.

### Response

`200` with `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="{safe-resume-name}.pdf"`, and `Cache-Control: no-store`. The PDF uses standard fonts and selectable text.

### Possible errors

Common errors: `AUTH_REQUIRED`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR` (including PDF renderer failure).

### Status codes

`200`, `401`, `404`, `422`, `500`.

### Example request

```http
POST /api/resumes/3f2b7b7a-8a1e-4c9d-9f2a-1f4c8a6d1e01/versions/9c1d5e4f-2b3a-4c6d-8e7f-0a1b2c3d4e5f/export
Content-Type: application/json
Cookie: better-auth.session_token=...
```

```json
{ "format": "PDF" }
```

### Example response

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: attachment; filename="Frontend-Engineer-resume.pdf"
Cache-Control: no-store

%PDF-1.7 ...
```
