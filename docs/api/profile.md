# Profile and target roles API contract

Version: `1.0` · Feature: Profile Management and Target Roles

All endpoints require a Better Auth session cookie. Profile data is scoped to the authenticated user only; it is not tenant-scoped and does not require a workspace. No sample or synthetic records are returned. The examples below are illustrative shapes, not seeded data.

## Conventions

Success responses use:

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

### Status codes

| Status | Meaning |
|---|---|
| `200` | Read or update succeeded. |
| `201` | Collection item was created. |
| `204` | Item was deleted. No body is returned. |
| `401` | No valid session. |
| `404` | Resource does not exist for this user, or the UUID is unknown. |
| `409` | An active target role with the same title already exists for this user. |
| `422` | Request body or query parameter failed validation. |
| `500` | Unexpected server or database failure. |

### Possible errors

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No valid session. |
| `VALIDATION_ERROR` | 422 | Invalid body, path ID, or query parameter. `details` contains field-level messages. |
| `NOT_FOUND` | 404 | Resource not found for this user. |
| `CONFLICT` | 409 | Active target-role title already exists. |
| `INTERNAL_ERROR` | 500 | Unexpected server or database failure. |

---

## Profile completeness

`Profile.completeness` is an integer from `0` to `100`. Each area contributes a fixed, non-judgmental weight:

| Area | Weight | Complete when |
|---|---:|---|
| `basics` | 20 | Headline, summary, and location are all present. |
| `education` | 15 | At least one education entry exists. |
| `experience` | 20 | At least one experience entry exists. |
| `projects` | 15 | At least one project exists. |
| `skills` | 15 | At least three skills exist. |
| `links` | 5 | At least one custom link exists. |
| `targetRoles` | 10 | At least one target role exists. |

The value is recalculated in the same request as every profile or target-role write.

---

## `GET /api/profile`

### Authentication

Required. The user ID comes from the session; no user or tenant query parameter is accepted.

### Request body

None.

### Validation

None.

### Response

`200` returns the complete `ProfileDetail`:

| Field | Type | Description |
|---|---|---|
| `id` | `string \| null` | Profile ID, or `null` before any profile write. |
| `headline`, `summary`, `location`, `website`, `linkedinUrl`, `githubUrl` | `string` | Normalized text values. Empty string means unset. |
| `privacy`, `privacyLabel` | `string` | Stored privacy enum and display label. One of `PRIVATE`, `INTERNAL`, `SHAREABLE`. |
| `completeness` | `number` | Weight sum from 0 to 100. |
| `completion` | `CompletenessItem[]` | Per-area `id`, `label`, `weight`, `complete`, and `hint`. |
| `createdLabel`, `updatedLabel` | `string` | Formatted timestamps in the user's timezone. |
| `education`, `experiences`, `projects`, `skills`, `certifications`, `links` | arrays | Section items ordered by `sortOrder`, then creation time. |

### Example request

```bash
curl -i http://localhost:3000/api/profile \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

```json
{
  "data": {
    "id": "23a9e0b7-6bb3-4c9d-9d2a-6ad6d0e7d4d1",
    "headline": "Final-year computer science student",
    "summary": "Frontend-focused developer with real project experience.",
    "location": "Bengaluru, India",
    "website": "",
    "linkedinUrl": "",
    "githubUrl": "",
    "privacy": "PRIVATE",
    "privacyLabel": "Private",
    "completeness": 20,
    "completion": [
      {
        "id": "basics",
        "label": "Profile basics",
        "weight": 20,
        "complete": true,
        "hint": "Add a headline, summary, and location."
      }
    ],
    "createdLabel": "25 Nov, 10:42",
    "updatedLabel": "25 Nov, 11:05",
    "education": [],
    "experiences": [],
    "projects": [],
    "skills": [],
    "certifications": [],
    "links": []
  },
  "meta": {
    "requestId": "req_8f0fbc36-3f4f-4a24-a2a8-9a80d4f1e3c2"
  }
}
```

---

## `PATCH /api/profile`

### Authentication

Required.

### Request body

All fields are optional, but at least one field must be supplied.

| Field | Type | Validation |
|---|---|---|
| `headline` | string | Max 255 characters; empty allowed. |
| `summary` | string | Max 4000 characters; empty allowed. |
| `location` | string | Max 255 characters; empty allowed. |
| `website` | string | Valid URL up to 2048 characters, or empty. |
| `linkedinUrl` | string | Valid URL up to 2048 characters, or empty. |
| `githubUrl` | string | Valid URL up to 2048 characters, or empty. |
| `privacy` | enum | `PRIVATE`, `INTERNAL`, or `SHAREABLE`. |

Omitted fields keep their current values. Empty strings clear text and URL fields.

### Response

`200` returns the same `ProfileDetail` shape as `GET /api/profile`.

### Example request

```bash
curl -i -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -H "Cookie: better-auth.session_token=..." \
  -d '{"headline":"Frontend engineer","location":"Bengaluru, India","privacy":"PRIVATE"}'
```

### Example response

```json
{
  "data": {
    "headline": "Frontend engineer",
    "location": "Bengaluru, India",
    "privacy": "PRIVATE",
    "completeness": 20
  },
  "meta": {
    "requestId": "req_0c5a4dce-7b11-4b3c-8ed4-cd0f2ad91ac0"
  }
}
```

The full object is returned in practice; the example is abbreviated for clarity.

---

## Profile section endpoints

The same collection/item contract applies to every profile section. All routes are user-scoped. Section IDs in item routes must be UUIDs. Skill item IDs are the global `Skill.id`.

| Section | Collection route | Item route |
|---|---|---|
| Education | `/api/profile/education` | `/api/profile/education/{id}` |
| Experience | `/api/profile/experience` | `/api/profile/experience/{id}` |
| Projects | `/api/profile/projects` | `/api/profile/projects/{id}` |
| Skills | `/api/profile/skills` | `/api/profile/skills/{id}` |
| Certifications | `/api/profile/certifications` | `/api/profile/certifications/{id}` |
| Links | `/api/profile/links` | `/api/profile/links/{id}` |

### Common methods

| Method | Route | Authentication | Request body | Response | Status codes |
|---|---|---|---|---|---|
| `GET` | collection route | Required | None | `{ items: SectionItem[] }` | `200`, `401`, `500` |
| `POST` | collection route | Required | Full section object | Created `SectionItem` | `201`, `401`, `422`, `500` |
| `GET` | item route | Required | None | `SectionItem` | `200`, `401`, `404`, `422`, `500` |
| `PATCH` | item route | Required | Partial section object | Updated `SectionItem` | `200`, `401`, `404`, `422`, `500` |
| `DELETE` | item route | Required | None | No body | `204`, `401`, `404`, `422`, `500` |

### Section request fields

`POST` requires all listed fields. `PATCH` accepts any subset and requires at least one field. For skills, `name` and `category` are immutable on `PATCH`; only `proficiencyLevel`, `yearsOfExperience`, and `sortOrder` may be updated.

| Section | Fields |
|---|---|
| Education | `institution` (required), `degree`, `fieldOfStudy`, `startDate`, `endDate`, `current`, `grade`, `description`, `sortOrder` |
| Experience | `company` (required), `title` (required), `employmentType`, `location`, `startDate` (required), `endDate`, `current`, `description`, `sortOrder` |
| Projects | `name` (required), `description`, `role`, `techStack`, `url`, `repoUrl`, `startDate`, `endDate`, `sortOrder` |
| Skills | `name` (required on create), `category`, `proficiencyLevel`, `yearsOfExperience`, `sortOrder` |
| Certifications | `name` (required), `issuer`, `issuedAt`, `expiresAt`, `credentialId`, `credentialUrl`, `sortOrder` |
| Links | `label` (required), `url` (required), `type`, `isPublic`, `sortOrder` |

### Validation rules

- Dates use `YYYY-MM-DD` or an empty string where optional.
- URLs must be valid and at most 2048 characters.
- `sortOrder` is an integer string from `-999999` to `999999`.
- `proficiencyLevel` is `""` or an integer string from `0` to `5`.
- `yearsOfExperience` is `""` or a positive number with up to two decimal places and at most three digits before the decimal.
- Education, experience, project, and certification end dates must be on or after their start dates.
- A current education or experience entry must have an empty end date.
- `techStack` is a comma-separated string and is stored as a de-duplicated string array.
- `isPublic` is a boolean.

### Example collection request

```bash
curl -i -X POST http://localhost:3000/api/profile/education \
  -H "Content-Type: application/json" \
  -H "Cookie: better-auth.session_token=..." \
  -d '{
    "institution": "University of Mysore",
    "degree": "B.Tech",
    "fieldOfStudy": "Computer Science",
    "startDate": "2022-08-01",
    "endDate": "",
    "current": true,
    "grade": "",
    "description": "",
    "sortOrder": "0"
  }'
```

### Example collection response

```json
{
  "data": {
    "id": "fa1a4b6c-8dc2-4476-b1ca-fb2d8b5a9cb4",
    "institution": "University of Mysore",
    "degree": "B.Tech",
    "fieldOfStudy": "Computer Science",
    "startDate": "2022-08-01",
    "endDate": "",
    "startDateLabel": "2022-08-01",
    "endDateLabel": "Current",
    "current": true,
    "grade": null,
    "description": null,
    "sortOrder": 0
  },
  "meta": {
    "requestId": "req_173f2dbf-c46d-4a27-8a6f-4fbd4c5b9e19"
  }
}
```

### Example item request

```bash
curl -i -X PATCH http://localhost:3000/api/profile/education/fa1a4b6c-8dc2-4476-b1ca-fb2d8b5a9cb4 \
  -H "Content-Type: application/json" \
  -H "Cookie: better-auth.session_token=..." \
  -d '{"grade":"8.4","current":false,"endDate":"2026-06-30"}'
```

### Example item response

```json
{
  "data": {
    "id": "fa1a4b6c-8dc2-4476-b1ca-fb2d8b5a9cb4",
    "institution": "University of Mysore",
    "degree": "B.Tech",
    "fieldOfStudy": "Computer Science",
    "startDate": "2022-08-01",
    "endDate": "2026-06-30",
    "startDateLabel": "2022-08-01",
    "endDateLabel": "2026-06-30",
    "current": false,
    "grade": "8.4",
    "description": null,
    "sortOrder": 0
  },
  "meta": {
    "requestId": "req_56b92fc3-9d41-4d24-b2c0-63312c8c4af7"
  }
}
```

### Example delete request and response

```bash
curl -i -X DELETE http://localhost:3000/api/profile/education/fa1a4b6c-8dc2-4476-b1ca-fb2d8b5a9cb4 \
  -H "Cookie: better-auth.session_token=..."
```

```http
HTTP/1.1 204 No Content
```

---

## `GET /api/target-roles`

### Authentication

Required. User ID comes from the session.

### Request body

None.

### Query parameters

| Parameter | Type | Default | Validation |
|---|---|---|---|
| `q` | string | `""` | Max 100 characters. Matches title, description, and location preference case-insensitively. |
| `active` | enum | `all` | `all`, `active`, or `inactive`. |
| `sort` | enum | `updated` | `updated`, `title`, or `priority`. |
| `order` | enum | `desc` | `asc` or `desc`. |
| `page` | integer | `1` | 1–10000. Page size is fixed at 20. |

### Response

`200` returns a `TargetRoleList` with `items`, `total`, `page`, `pageSize`, `totalPages`, and the normalized `query`.

`TargetRoleListItem`:

```ts
{
  id: string;
  title: string;
  locationPreference: string | null;
  workMode: string | null;
  salaryLabel: string | null;
  currency: string;
  priority: number;
  isActive: boolean;
  updatedLabel: string;
  skillCount: number;
}
```

### Example request

```bash
curl -i "http://localhost:3000/api/target-roles?active=active&sort=priority&order=desc&page=1" \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "a6b7e5b1-0d1f-4fd0-9a76-1e70e1e5fdda",
        "title": "Frontend Engineer",
        "locationPreference": "Bengaluru, India",
        "workMode": "Hybrid",
        "salaryLabel": "₹6,00,000 – ₹9,00,000",
        "currency": "INR",
        "priority": 2,
        "isActive": true,
        "updatedLabel": "25 Nov, 11:20",
        "skillCount": 3
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20,
    "totalPages": 1,
    "query": {
      "q": "",
      "active": "active",
      "sort": "priority",
      "order": "desc",
      "page": 1,
      "pageSize": 20
    }
  },
  "meta": {
    "requestId": "req_9f8f0a5c-88fd-42c5-a55a-3c3f2c146c08",
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

---

## `POST /api/target-roles`

### Authentication

Required.

### Request body

| Field | Type | Required | Validation |
|---|---|---|---|
| `title` | string | Yes | 1–255 characters. Must be unique among active roles for this user. |
| `description` | string | Yes | Max 4000 characters; empty allowed. |
| `locationPreference` | string | Yes | Max 255 characters; empty allowed. |
| `workMode` | string | Yes | Max 100 characters; empty allowed. |
| `minSalary` | string | Yes | Positive number with up to two decimals, or empty. |
| `maxSalary` | string | Yes | Positive number with up to two decimals, or empty. Must be `>= minSalary` when both are set. |
| `currency` | string | Yes | Exactly three letters; stored uppercase. |
| `isActive` | boolean | Yes | Whether the role is active. |
| `priority` | string | Yes | Integer string from `-999999` to `999999`. |
| `skills` | string | Yes | Comma-separated skill names, or empty. |

### Response

`201` returns the `TargetRoleDetail` shape documented under `GET /api/target-roles/{id}`.

### Example request

```bash
curl -i -X POST http://localhost:3000/api/target-roles \
  -H "Content-Type: application/json" \
  -H "Cookie: better-auth.session_token=..." \
  -d '{
    "title": "Frontend Engineer",
    "description": "React and TypeScript product roles.",
    "locationPreference": "Bengaluru, India",
    "workMode": "Hybrid",
    "minSalary": "600000",
    "maxSalary": "900000",
    "currency": "INR",
    "isActive": true,
    "priority": "2",
    "skills": "React, TypeScript, Next.js"
  }'
```

### Example response

```json
{
  "data": {
    "id": "a6b7e5b1-0d1f-4fd0-9a76-1e70e1e5fdda",
    "title": "Frontend Engineer",
    "description": "React and TypeScript product roles.",
    "locationPreference": "Bengaluru, India",
    "workMode": "Hybrid",
    "salaryMin": "600000.00",
    "salaryMax": "900000.00",
    "currency": "INR",
    "salaryLabel": "₹6,00,000 – ₹9,00,000",
    "isActive": true,
    "priority": 2,
    "skills": [
      { "skillId": "4a6c5e39-d0d6-4c5f-a2c8-2c9e5d1a1e1a", "name": "React", "category": null, "importance": 0 },
      { "skillId": "b8e7a5a6-3c63-41d0-9f70-5b9d5fc23f42", "name": "TypeScript", "category": "Languages", "importance": 0 },
      { "skillId": "9d6cfe5c-3ad1-4d4b-bd36-5d2a8d8f7cbd", "name": "Next.js", "category": null, "importance": 0 }
    ],
    "createdLabel": "25 Nov, 11:20",
    "updatedLabel": "25 Nov, 11:20"
  },
  "meta": {
    "requestId": "req_22f0f411-5acd-43d7-9b76-d5d410f0b3e8"
  }
}
```

---

## `GET /api/target-roles/{id}`

### Authentication

Required. The role must belong to the authenticated user.

### Request body

None.

### Validation

`id` must be a UUID.

### Response

`200` returns `TargetRoleDetail`: `id`, `title`, `description`, `locationPreference`, `workMode`, `salaryMin`, `salaryMax`, `currency`, `salaryLabel`, `isActive`, `priority`, `skills`, `createdLabel`, and `updatedLabel`.

### Example request

```bash
curl -i http://localhost:3000/api/target-roles/a6b7e5b1-0d1f-4fd0-9a76-1e70e1e5fdda \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

The same object shape as the `POST /api/target-roles` example above.

---

## `PATCH /api/target-roles/{id}`

### Authentication

Required.

### Request body

Any subset of the `POST /api/target-roles` fields. At least one field is required. `skills`, when supplied, replaces the entire skill list for the role. Changing an active role to a title that already exists for the user returns `409`.

### Response

`200` returns the updated `TargetRoleDetail`.

### Example request

```bash
curl -i -X PATCH http://localhost:3000/api/target-roles/a6b7e5b1-0d1f-4fd0-9a76-1e70e1e5fdda \
  -H "Content-Type: application/json" \
  -H "Cookie: better-auth.session_token=..." \
  -d '{"priority":"5","skills":"React, TypeScript, Next.js, Testing Library"}'
```

### Example response

```json
{
  "data": {
    "id": "a6b7e5b1-0d1f-4fd0-9a76-1e70e1e5fdda",
    "title": "Frontend Engineer",
    "priority": 5,
    "skills": [
      { "skillId": "4a6c5e39-d0d6-4c5f-a2c8-2c9e5d1a1e1a", "name": "React", "category": null, "importance": 0 },
      { "skillId": "b8e7a5a6-3c63-41d0-9f70-5b9d5fc23f42", "name": "TypeScript", "category": "Languages", "importance": 0 },
      { "skillId": "9d6cfe5c-3ad1-4d4b-bd36-5d2a8d8f7cbd", "name": "Next.js", "category": null, "importance": 0 },
      { "skillId": "1f5f7c6a-98af-4c0f-9c93-8c2d0e0a4f2c", "name": "Testing Library", "category": null, "importance": 0 }
    ]
  },
  "meta": {
    "requestId": "req_6f7e0b4a-c0e1-4e70-9f4a-8c47f86f8e7f"
  }
}
```

The full object is returned in practice; the example is abbreviated for clarity.

---

## `DELETE /api/target-roles/{id}`

### Authentication

Required.

### Request body

None.

### Validation

`id` must be a UUID.

### Response

`204` with no body. Applications linked to the role keep their own details and have their `targetRoleId` cleared by the database.

### Example request

```bash
curl -i -X DELETE http://localhost:3000/api/target-roles/a6b7e5b1-0d1f-4fd0-9a76-1e70e1e5fdda \
  -H "Cookie: better-auth.session_token=..."
```

### Example response

```http
HTTP/1.1 204 No Content
```

---

## `PATCH /api/target-roles/{id}/active`

### Authentication

Required.

### Request body

| Field | Type | Required | Validation |
|---|---|---|---|
| `isActive` | boolean | Yes | `true` or `false`. |

Activating a role whose title already exists as another active role returns `409`.

### Response

`200` returns the updated `TargetRoleDetail`.

### Example request

```bash
curl -i -X PATCH http://localhost:3000/api/target-roles/a6b7e5b1-0d1f-4fd0-9a76-1e70e1e5fdda/active \
  -H "Content-Type: application/json" \
  -H "Cookie: better-auth.session_token=..." \
  -d '{"isActive":false}'
```

### Example response

```json
{
  "data": {
    "id": "a6b7e5b1-0d1f-4fd0-9a76-1e70e1e5fdda",
    "title": "Frontend Engineer",
    "isActive": false
  },
  "meta": {
    "requestId": "req_4ee9e5bb-1c2e-49a8-b9a7-6b1e6d3e9a11"
  }
}
```

The full object is returned in practice; the example is abbreviated for clarity.
