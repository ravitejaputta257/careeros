# Dashboard API contract

Version: `1.0` · Feature: Dashboard · Route: `/api/dashboard/summary`

The dashboard page renders this snapshot directly on the server. The HTTP endpoint exists for client refresh, integrations, and contract tests; it returns the same data as the page.

## Method and route

`GET /api/dashboard/summary`

## Authentication

Required. The endpoint reads the Better Auth session cookie through `getAuthSession()`. Requests without a valid session return `401 AUTH_REQUIRED`.

Data is scoped to:

- the authenticated `userId`, and
- tenants where the user has an `ACTIVE` membership and the tenant is active and not deleted.

When more than one tenant is available, a `PERSONAL` tenant is preferred for the workspace label. All counts still cover every accessible tenant.

## Request body

None. Query parameters are not accepted.

## Validation

- No request validation; identity and tenant scope come from the server session.
- Response values are derived from database records only. No sample or synthetic data is returned.
- Timestamps are ISO 8601 strings. Display labels are formatted using the authenticated user's `timezone`.

## Response

| Status | Meaning |
|---|---|
| `200` | Dashboard snapshot returned. |
| `401` | No valid session. |
| `500` | Unexpected server or database failure. |

Success envelope follows the standard API format:

```ts
{
  data: DashboardSnapshot;
  meta: {
    requestId: string;
    tenantId?: string;
  };
}
```

### `DashboardSnapshot`

| Field | Type | Description |
|---|---|---|
| `generatedAt` | string | ISO timestamp when the snapshot was produced. |
| `workspace` | object or null | Preferred active workspace. `null` when the user has none. |
| `workspace.id` | string | Tenant UUID. |
| `workspace.name` | string | Tenant display name. |
| `workspace.typeLabel` | string | Humanized tenant type, e.g. `Personal`. |
| `metrics` | array | Five KPI objects: `id`, `label`, `value`, `hint`. |
| `pipeline` | array | Non-deleted, non-archived application counts by stage. |
| `recentApplications` | array | Five most recently updated applications. |
| `nextActions` | array | Up to six active or upcoming interviews, calendar events, and revisions, sorted by due time. Practice sessions without `scheduledAt` use their start or creation time. |
| `nextActions[].href` | string or undefined | Optional in-app link. Interview actions link to `/interviews/sessions/{id}`; DSA revision actions link to `/dsa/{problemId}`. |
| `nextActions[].roleId` | string, null, or undefined | Optional target-role FK from a linked application. Revision actions have `null`. Feature 15 uses this to filter actions by role without duplicating the query. |
| `activity` | array | Fourteen daily activity points with `date`, `label`, and `count`. |
| `activityTotal` | number | Sum of `activity[].count`. |

`metrics[].id` is one of `totalApplications`, `activeApplications`, `upcomingInterviews`, `solvedProblems`, or `completedRoadmapTasks`. The roadmap metric counts only `user_task_progress` rows with `status = COMPLETED` in accessible workspaces; a link, visit, or generated answer never increments it.

`nextActions[].kind` is one of `interview`, `calendar`, or `revision`.

## Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

## Example request

```bash
curl -i http://localhost:3000/api/dashboard/summary \
  -H "Cookie: better-auth.session_token=..."
```

## Example response — empty workspace

```json
{
  "data": {
    "generatedAt": "2026-11-25T11:15:00.000Z",
    "workspace": null,
    "metrics": [
      {
        "id": "totalApplications",
        "label": "Applications",
        "value": 0,
        "hint": "All tracked applications"
      },
      {
        "id": "activeApplications",
        "label": "In progress",
        "value": 0,
        "hint": "Applied through offer stage"
      },
      {
        "id": "upcomingInterviews",
        "label": "Upcoming interviews",
        "value": 0,
        "hint": "Scheduled practice and real interviews"
      },
      {
        "id": "solvedProblems",
        "label": "DSA solved",
        "value": 0,
        "hint": "Solved or mastered problems"
      },
      {
        "id": "completedRoadmapTasks",
        "label": "Roadmap tasks",
        "value": 0,
        "hint": "Tasks explicitly marked complete"
      }
    ],
    "pipeline": [
      { "stage": "SAVED", "label": "Saved", "count": 0 }
    ],
    "recentApplications": [],
    "nextActions": [],
    "activity": [
      { "date": "2026-11-12", "label": "12 Nov", "count": 0 }
    ],
    "activityTotal": 0
  },
  "meta": {
    "requestId": "req_8c1f2a4e-9b70-4b3c-a6f1-2d5e8c0a7b44"
  }
}
```

The abbreviated `pipeline` and `activity` arrays above show their item shapes; the real response contains all nine stages and fourteen days.

## Example response — unauthenticated

```json
{
  "error": {
    "code": "AUTH_REQUIRED",
    "message": "Authentication is required.",
    "requestId": "req_3a7d9c21-5f84-4e2b-9a10-6c8d4f1e2b77"
  }
}
```
