# Global Search API contract

Version: `1.0` · Feature: Global Search · Base route: `/api/search`

Global Search is a read-only search over records owned by the authenticated user in workspaces where that user has an `ACTIVE` membership on an active, non-deleted tenant. It searches applications, resume names and version labels, notes, adopted roadmap records, roadmap milestones and tasks, and DSA problems. It never returns another user's records, admin records, soft-deleted rows, or provider data. Archived notes remain searchable but are labelled `Archived`.

Standard success envelope:

```ts
{
  data: GlobalSearchResultList;
  meta: {
    requestId: string;
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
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
| Query `q` | Required trimmed substring, 2–120 characters. `%` and `_` are literal characters; no raw SQL LIKE pattern is built. |
| Query `type` | Optional. One of `ALL`, `APPLICATION`, `RESUME`, `NOTE`, `ROADMAP`, or `DSA_PROBLEM`. Default `ALL`. |
| Query `page` | Optional integer from 1 to 100. Default `1`. Page size is fixed at `20`. |
| Unknown query keys | Ignored. |
| Matching | Case-insensitive substring matching. For resume versions, `RESUME` covers both resume-name and version-label matches. For roadmaps, `ROADMAP` covers adopted roadmap, milestone, and task matches. |
| Ordering | Deterministic weighted relevance first (primary-title exact > primary-title prefix > primary-title contains > secondary exact > secondary prefix > secondary contains), then update time descending, then stable result id ascending. |
| Result snippets | Plain text with whitespace collapsed and truncated around the first match, at most 180 characters plus ellipses. HTML and Markdown are never interpreted. |
| Request body | None. `POST` is not defined and returns `405 METHOD_NOT_ALLOWED`. |

Standard possible errors used by this endpoint:

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `VALIDATION_ERROR` | 422 | One or more fields are invalid. |
| `METHOD_NOT_ALLOWED` | 405 | Use GET to search workspace records. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

---

## 1. Search workspace records

### Method and route

`GET /api/search`

### Authentication

Required. The handler reads the Better Auth session cookie. An absent or expired session returns `401 AUTH_REQUIRED`. A valid support-view session remains read-only and searches the signed-in user's own workspace data; impersonation never broadens scope.

### Request body

None. Query parameters:

| Parameter | Type | Required | Default |
|---|---|---|---|
| `q` | string | Yes | — |
| `type` | string enum | No | `ALL` |
| `page` | integer | No | `1` |

### Response

`200` with `{ data: GlobalSearchResultList, meta }`.

| Field | Type | Description |
|---|---|---|
| `data.items[]` | array | Up to 20 ranked results for the requested page. |
| `data.items[].id` | string | Stable namespaced id, such as `application:<uuid>` or `roadmap-task:<uuid>`. |
| `data.items[].type` | string | Result type enum. |
| `data.items[].typeLabel` | string | Human-readable type label. |
| `data.items[].title` | string | Primary matched text. |
| `data.items[].subtitle` | string | Context such as company, resume name, folder, roadmap status, or DSA difficulty. |
| `data.items[].snippet` | string or null | Plain-text excerpt around the first match when a longer text field exists. |
| `data.items[].href` | string | Protected detail route for the record. |
| `data.items[].updatedAt` | string | ISO 8601 update timestamp. |
| `data.items[].updatedLabel` | string | Update timestamp formatted in the user's timezone. |
| `data.total` | number | Total matching records for the applied type filter. |
| `data.page` | number | Applied page. |
| `data.pageSize` | number | Fixed `20`. |
| `data.totalPages` | number | At least `1`. |
| `data.query` | object | Applied `q`, `type`, `page`, and `pageSize`. |
| `data.groups[]` | array | Counts for each of the five result types, independent of the type filter. |

### Validation

Query values are parsed with the same Zod schema as the Search page. `q` is trimmed and must contain 2–120 characters. `type` must be one of the six documented values. `page` is coerced to an integer from 1 to 100. Invalid values produce `422 VALIDATION_ERROR` with one field entry per issue. Unknown keys are ignored.

### Possible errors

`AUTH_REQUIRED`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `405`, `422`, `500`.

### Example requests

```bash
curl -i 'http://localhost:3000/api/search?q=engineer&type=APPLICATION&page=1' \
  -H 'Cookie: better-auth.session_token=...'
```

```bash
curl -i 'http://localhost:3000/api/search?q=%25' \
  -H 'Cookie: better-auth.session_token=...'
```

The second request searches for a literal percent sign; it does not become a wildcard.

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "application:6ef0f6a7-8f5d-4fc2-9d55-ff6d4f26f4d1",
        "type": "APPLICATION",
        "typeLabel": "Application",
        "title": "Software Engineer",
        "subtitle": "Northwind · Bengaluru",
        "snippet": "Backend engineering role focused on TypeScript and PostgreSQL.",
        "href": "/applications/6ef0f6a7-8f5d-4fc2-9d55-ff6d4f26f4d1",
        "updatedAt": "2026-11-26T18:40:00.000Z",
        "updatedLabel": "26 Nov, 18:40"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20,
    "totalPages": 1,
    "query": {
      "q": "engineer",
      "type": "APPLICATION",
      "page": 1,
      "pageSize": 20
    },
    "groups": [
      { "type": "APPLICATION", "label": "Application", "count": 1 },
      { "type": "RESUME", "label": "Resume", "count": 0 },
      { "type": "NOTE", "label": "Note", "count": 0 },
      { "type": "ROADMAP", "label": "Roadmap item", "count": 0 },
      { "type": "DSA_PROBLEM", "label": "DSA problem", "count": 0 }
    ]
  },
  "meta": {
    "requestId": "req_0e5b6e3e-2a5b-4a70-9a5b-0a4f5e1b8f19",
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

### Example validation error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "details": [
      { "field": "q", "message": "Enter at least 2 characters" }
    ],
    "requestId": "req_3a9e9a2f-0e0c-4f68-9c4e-6e7d8a8f7c21"
  }
}
```
