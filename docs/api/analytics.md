# Analytics API contract

Version: `1.0` · Feature: Analytics (P0) · Route: `/api/analytics`

The analytics page renders this snapshot directly on the server. This read-only endpoint returns the same snapshot for client refresh, integrations, and contract tests. Every value is derived from user-owned operational records; no sample, synthetic, predicted, or model-scored value is returned.

## Method and route

`GET /api/analytics`

Other methods are not implemented and return the framework's `405 Method Not Allowed` response.

## Authentication

Required. The endpoint reads the Better Auth session cookie through `getAuthSession()`. Requests without a valid session return `401 AUTH_REQUIRED`.

Data is scoped to:

- the authenticated `userId`,
- tenants where the user has an `ACTIVE` membership and the tenant is active and not deleted,
- target roles owned by the session user.

A syntactically valid `roleId` that is not owned by the session user returns `403 FORBIDDEN`.

## Request body

None. Only the query string below is accepted.

## Query parameters

| Parameter | Type | Required | Default | Validation |
|---|---|---|---|---|
| `range` | string | No | `30d` | One of `30d`, `90d`, `all`. |
| `roleId` | string | No | `all` | Either `all` or a UUID owned by the session user. |

Examples:

- `GET /api/analytics`
- `GET /api/analytics?range=90d`
- `GET /api/analytics?range=all&roleId=2d8c0f8c-0d6e-4e93-9a9c-1c5fd90fbcb7`

## Validation

- Query values are parsed with `analyticsQuerySchema` (Zod). Invalid values return `422 VALIDATION_ERROR` with field-level details.
- Unknown query parameters are ignored.
- Date buckets are computed in UTC: day buckets for `30d`, seven-day buckets for `90d`, and calendar-month buckets for `all`.
- Applications are selected by `appliedAt` when present, otherwise by `createdAt`.
- `30d` and `90d` include the current UTC day. `all` has no lower bound.
- The role filter applies to application metrics, skill progress, and actions linked to a target role. Roadmap progress and unlinked actions have no target-role FK and are not reattributed.
- Upcoming actions always show current scheduled work; the historical date range does not filter them.

## Response

| Status | Meaning |
|---|---|
| `200` | Analytics snapshot returned. |
| `401` | No valid session. |
| `403` | `roleId` is a UUID but is not owned by the session user. |
| `422` | Invalid query parameter. |
| `405` | Method is not `GET`. |
| `500` | Unexpected server or database failure. |

Success envelope follows the standard API format:

```ts
{
  data: AnalyticsSnapshot;
  meta: {
    requestId: string;
  };
}
```

### `AnalyticsSnapshot`

| Field | Type | Description |
|---|---|---|
| `generatedAt` | string | ISO 8601 timestamp when the snapshot was produced. |
| `workspace` | object or null | Preferred active workspace: `id`, `name`, `typeLabel`. `null` when the user has none. |
| `window` | object | Resolved date window: `range`, `label`, `bucket`, `start` (`ISO` or `null`), `end` (`ISO`). |
| `filters` | object | Human-readable `rangeLabel` and `roleLabel` used by the page. |
| `roles` | array | Target-role options owned by the user: `id`, `label`, `active`. |
| `summary` | object | Headline counts described below. |
| `applicationsOverTime` | array | `AnalyticsPoint[]` with `date`, `label`, and `count`. |
| `stageDistribution` | array | `AnalyticsBucket[]` for all nine application stages, including zero counts. |
| `sourceEffectiveness` | array | `AnalyticsBucket[]` for all eight sources, including zero counts. |
| `response` | object | Transparent response-rate calculation described below. |
| `skillProgress` | object | Target-role skills documented in the user's profile. |
| `roadmapProgress` | object | Explicit task completion in started, non-archived roadmaps. |
| `upcomingActions` | array | `DashboardAction[]` reused from the dashboard action query, optionally filtered by linked target role. |
| `notes` | array | Explanatory strings shown in the UI. |

### `summary`

| Field | Type | Description |
|---|---|---|
| `applications` | number | All non-deleted applications in the selected date range and role. |
| `eligible` | number | Applications used as the response-rate denominator. |
| `responded` | number | Eligible applications with employer movement or a recorded positive/rejection outcome. |
| `noResponse` | number | Eligible applications with no recorded employer response. |
| `rejected` | number | Subset of `responded` with a rejection stage or outcome. |
| `documentedSkills` | number | Number of target-role skills also saved in the user's profile. |
| `completedRoadmapTasks` | number | Number of explicit `COMPLETED` user-task-progress rows. |

### Response-rate transparency

| Field | Type | Description |
|---|---|---|
| `eligible` | number | Applications in stage `APPLIED`, `SCREENING`, `ASSESSMENT`, `INTERVIEW`, `OFFER`, or `REJECTED`, excluding `SAVED`, `WITHDRAWN`, `CLOSED`, and outcome `WITHDRAWN`. |
| `responded` | number | Eligible applications in `SCREENING`, `ASSESSMENT`, `INTERVIEW`, `OFFER`, or `REJECTED`, or with outcome `OFFER`, `REJECTED`, or `ACCEPTED`. |
| `noResponse` | number | Eligible applications that do not meet the `responded` rule. |
| `rejected` | number | Eligible applications with stage `REJECTED` or outcome `REJECTED`. Rejection is never labelled "no response". |
| `rate` | number | `responded / eligible * 100`, rounded to one decimal. `0` when `eligible` is `0`. |
| `formula` | string | Visible formula shown in the UI. |
| `explanation` | string | Visible explanation of eligibility and rejection handling. |

`noResponse + rejected` is not expected to equal `responded`: rejection is already inside `responded` and is shown separately for clarity.

### `AnalyticsBucket`

| Field | Type | Description |
|---|---|---|
| `id` | string | Stage or source enum value. |
| `label` | string | Humanized label. |
| `count` | number | Application count in this bucket. |
| `percent` | number | Share of all applications in the selection, rounded to one decimal. |
| `responded` | number or undefined | Present on source-effectiveness rows only. |
| `rate` | number or undefined | Response rate for that source, rounded to one decimal. |

### `skillProgress`

| Field | Type | Description |
|---|---|---|
| `roleLabel` | string | Selected target-role title or `All target roles`. |
| `total` | number | Unique skills attached to the selected target role(s). |
| `documented` | number | Unique selected-role skills that exist in `profile_skills` for the session user. |
| `percent` | number | `documented / total * 100`, rounded to one decimal. `0` when `total` is `0`. |
| `items` | array | `id`, `name`, `documented` for each unique skill, sorted by name. |
| `note` | string | Explains that resume text is never inferred. |

### `roadmapProgress`

| Field | Type | Description |
|---|---|---|
| `totalTasks` | number | All tasks in started, non-archived roadmaps owned through `user_roadmaps`. |
| `completedTasks` | number | Tasks with an explicit `COMPLETED` `user_task_progress` row for the session user. |
| `percent` | number | `completedTasks / totalTasks * 100`, rounded to one decimal. `0` when `totalTasks` is `0`. |
| `items` | array | Per-roadmap `id`, `label`, `totalTasks`, `completedTasks`, `percent`. Roadmaps have a role name but no target-role FK, so the role filter does not change this section. |
| `note` | string | Explains that completion requires an explicit saved status. |

## Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | That target role is not available to you. |
| `VALIDATION_ERROR` | 422 | One or more query parameters are invalid. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

`201`, `204`, `404`, and `409` are not applicable because this is a read-only snapshot endpoint with no resource ID path and no external sync conflict path.

## Example requests

```bash
curl -i http://localhost:3000/api/analytics \
  -H "Cookie: better-auth.session_token=..."
```

```bash
curl -i "http://localhost:3000/api/analytics?range=90d&roleId=2d8c0f8c-0d6e-4e93-9a9c-1c5fd90fbcb7" \
  -H "Cookie: better-auth.session_token=..."
```

## Example response — empty workspace

```json
{
  "data": {
    "generatedAt": "2026-11-26T10:30:00.000Z",
    "workspace": null,
    "window": {
      "range": "30d",
      "label": "Last 30 days",
      "bucket": "day",
      "start": "2026-10-28T00:00:00.000Z",
      "end": "2026-11-26T00:00:00.000Z"
    },
    "filters": { "rangeLabel": "Last 30 days", "roleLabel": "All target roles" },
    "roles": [],
    "summary": {
      "applications": 0,
      "eligible": 0,
      "responded": 0,
      "noResponse": 0,
      "rejected": 0,
      "documentedSkills": 0,
      "completedRoadmapTasks": 0
    },
    "applicationsOverTime": [],
    "stageDistribution": [],
    "sourceEffectiveness": [],
    "response": {
      "eligible": 0,
      "responded": 0,
      "noResponse": 0,
      "rejected": 0,
      "rate": 0,
      "formula": "Response rate = responded applications ÷ eligible applications, shown as a percentage.",
      "explanation": "Eligible applications were applied or later and were not withdrawn or closed by you. A rejection is a response and is shown separately; it is never counted as no response."
    },
    "skillProgress": {
      "roleLabel": "All target roles",
      "total": 0,
      "documented": 0,
      "percent": 0,
      "items": [],
      "note": "A role skill counts only when it is saved in your profile. Resume text is never inferred."
    },
    "roadmapProgress": {
      "totalTasks": 0,
      "completedTasks": 0,
      "percent": 0,
      "items": [],
      "note": "Tasks count as complete only when you explicitly saved that status."
    },
    "upcomingActions": [],
    "notes": []
  },
  "meta": { "requestId": "req_83ceb9b8-1ac1-4f39-a419-17f2e1f4c9d0" }
}
```

The abbreviated arrays above show their item shapes; the real response contains thirty daily points, nine stages, eight sources, and up to six upcoming actions.

## Example response — single role with responses

```json
{
  "data": {
    "filters": { "rangeLabel": "Last 30 days", "roleLabel": "Frontend Engineer" },
    "summary": {
      "applications": 6,
      "eligible": 5,
      "responded": 2,
      "noResponse": 3,
      "rejected": 1,
      "documentedSkills": 4,
      "completedRoadmapTasks": 7
    },
    "sourceEffectiveness": [
      {
        "id": "REFERRAL",
        "label": "Referral",
        "count": 2,
        "percent": 33.3,
        "responded": 1,
        "rate": 50
      }
    ],
    "response": {
      "eligible": 5,
      "responded": 2,
      "noResponse": 3,
      "rejected": 1,
      "rate": 40,
      "formula": "Response rate = responded applications ÷ eligible applications, shown as a percentage.",
      "explanation": "Eligible applications were applied or later and were not withdrawn or closed by you. A rejection is a response and is shown separately; it is never counted as no response."
    }
  },
  "meta": { "requestId": "req_33c830f3-b121-44d4-aa4b-6b0ed2f3c8e1" }
}
```

Only fields relevant to the example are shown; the endpoint always returns the full `AnalyticsSnapshot`.

## Example response — unauthenticated

```json
{
  "error": {
    "code": "AUTH_REQUIRED",
    "message": "Authentication is required.",
    "requestId": "req_1a1d98d1-1eb6-42f5-b1fd-f3d56d7732cb"
  }
}
```

## Example response — inaccessible role

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "That target role is not available to you.",
    "requestId": "req_f9be6e40-3d39-4a12-a7ef-4b3b8ddd7a83"
  }
}
```

## Example response — invalid range

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "details": [{ "field": "range", "message": "Invalid option: expected one of \"30d\"|\"90d\"|\"all\"" }],
    "requestId": "req_9e4d0c99-640a-4a7c-a2c7-e7e4e0f6b23d"
  }
}
```
