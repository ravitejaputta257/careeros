# Admin API contract

Version: `1.0` · Feature: Admin, Support, and Feature Flags (P0) · Base routes: `/api/admin`

Feature 18 exposes a role-gated admin console. It reuses existing `users`, `sessions`, `audit_logs`, `admin_actions`, `support_cases`, `support_case_messages`, `feature_flags`, `feature_flag_rules`, `memberships`, `tenants`, `plans`, and `subscriptions` tables. No new table, column, enum, dependency, migration, or environment variable is added. Billing is read-only; no invoice, refund, checkout, provider call, or plan limit is changed. Content management (`FR-ADM-03`) and abuse reports (`FR-ADM-05`) are out of scope.

## Authentication and role policy

All endpoints require the Better Auth session cookie. A missing or invalid session returns `401 AUTH_REQUIRED`. A `USER` account returns `403 FORBIDDEN` for every admin endpoint. Malformed UUID path parameters return `422 VALIDATION_ERROR` before any database lookup. Request bodies must be JSON objects with `Content-Type: application/json`; malformed JSON returns `422 VALIDATION_ERROR`.

| Role | Read access | Write access |
|---|---|---|
| `SUPPORT` | Overview, users, audit, flags, evaluations, support cases, impersonation requests and active view | Replies and internal notes on support cases |
| `ADMIN` | Everything above | User suspend/restore, feature flags and rules, support case create/update, impersonation request/start/stop |
| `SUPER_ADMIN` | Everything above | Everything, plus soft deletion and impersonation approval |

Hard safety rules:

- No self-suspend, self-restore through a self-targeted request, self-soft-delete, or self-role-change.
- The last active `SUPER_ADMIN` cannot be suspended or soft-deleted.
- An impersonation request cannot be approved by its requester; approval requires a different `SUPER_ADMIN`.
- Support view lasts at most 30 minutes, is read-only, never mints a Better Auth session, and never exposes a password or token in the UI.
- A valid active support-view cookie makes every state-changing admin endpoint return `403 IMPERSONATION_READ_ONLY`, except `POST /api/admin/impersonation/stop`, which is the exit action.

## Standard envelopes

Success:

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

Error:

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
| `reason` | Required trimmed string, 20–1000 characters. Required for every state-changing admin action. |
| `q` | Optional trimmed string, at most 120 characters. |
| `status` | Enum-specific value or `ALL`; see each list endpoint. |
| `role` | `ALL`, `USER`, `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`; default `ALL`. |
| `page` | Coerced integer, 1–10000; default `1`. |
| `pageSize` | Coerced integer, 1–100; default `20`. |
| `from`, `to` | Optional `YYYY-MM-DD` dates interpreted as UTC day boundaries. |
| `key` | Uppercase letters, digits, and underscores; 2–100 characters; unique. |
| `scopeValue` | Trimmed string, 1–255 characters. `GLOBAL` rules must use `global`. |
| `durationMinutes` | Integer 5–30. |

Audit context is sanitized. Only allow-listed scalar keys are stored (`event`, `operation`, `action`, `scope`, `status`, `key`, `reason`, `requesterId`, `targetUserId`, `approvedById`, `targetEmail`, `flagKey`, `caseId`, `durationMinutes`, `expiresAt`, `isInternal`, `requestId`). Every state-changing write copies its required `reason` into both `AdminAction.metadata` and `AuditLog.context` so the two records can be paired. Raw request bodies, passwords, tokens, and full user-agent strings are never written to audit context. IP addresses and user agents, when available from a route, are truncated and stored in their dedicated `AuditLog` columns.

---

## GET /api/admin/overview

**Method:** GET  
**Route:** `/api/admin/overview`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** None.  
**Query parameters:** None.

**Validation:** No input validation beyond the session and role guard.

**Response:** `200 OK` with `data: AdminOverviewData`: readiness checks, counts for users/active users/suspended users/active subscriptions/open cases/active flags/audit events in the last seven days, subscription-status breakdown, and six recent audit rows.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`.

**Status codes:** `200`.

**Example request:**

```http
GET /api/admin/overview HTTP/1.1
Cookie: better-auth.session_token=...
```

**Example response:**

```json
{
  "data": {
    "health": { "status": "ok", "checks": [], "checkedAt": "2026-11-27T10:00:00.000Z" },
    "counts": {
      "users": 12,
      "activeUsers": 10,
      "suspendedUsers": 1,
      "activeSubscriptions": 4,
      "openCases": 2,
      "activeFlags": 1,
      "auditLast7Days": 18
    },
    "subscriptions": [{ "status": "ACTIVE", "label": "Active", "count": 4 }],
    "recentAudit": [],
    "generatedAt": "2026-11-27T10:00:00.000Z"
  },
  "meta": { "requestId": "req_..." }
}
```

---

## GET /api/admin/users

**Method:** GET  
**Route:** `/api/admin/users`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** None.  
**Query parameters:** `q`, `status`, `role`, `sort` (`created`, `email`, `status`), `order` (`asc`, `desc`), `page`, `pageSize`.

**Validation:** `adminUserListQuerySchema`. Invalid query values return `422 VALIDATION_ERROR` with field details.

**Response:** `200 OK` with `data.items: AdminUserListItem[]` and pagination meta. Each item includes the latest plan key and subscription status when present.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`.

**Status codes:** `200`.

**Example request:**

```http
GET /api/admin/users?status=ACTIVE&role=USER&sort=email&order=asc&page=1&pageSize=20 HTTP/1.1
Cookie: better-auth.session_token=...
```

**Example response:**

```json
{
  "data": {
    "items": [
      {
        "id": "3f1d...",
        "name": "Asha Rao",
        "email": "asha@example.com",
        "status": "ACTIVE",
        "statusLabel": "Active",
        "platformRole": "USER",
        "roleLabel": "User",
        "createdAt": "2026-11-01T08:00:00.000Z",
        "createdLabel": "01 Nov 2026, 08:00 UTC",
        "lastLoginLabel": "27 Nov 2026, 09:12 UTC",
        "planKey": "FREE",
        "subscriptionStatus": "ACTIVE",
        "subscriptionLabel": "Active"
      }
    ],
    "page": 1,
    "pageSize": 20,
    "total": 12,
    "totalPages": 1,
    "q": "",
    "status": "ACTIVE",
    "role": "USER",
    "sort": "email",
    "order": "asc"
  },
  "meta": { "requestId": "req_...", "page": 1, "pageSize": 20, "total": 12, "totalPages": 1 }
}
```

---

## GET /api/admin/users/{id}

**Method:** GET  
**Route:** `/api/admin/users/{id}`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** None.  
**Query parameters:** None.

**Validation:** `{id}` must be a UUID.

**Response:** `200 OK` with `AdminUserDetail`: user fields, memberships, subscriptions, recent audit rows, and open support-case count.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`.

**Status codes:** `200`.

**Example request:**

```http
GET /api/admin/users/3f1d0f5e-8a2b-4f5a-9c31-24f05b6a3f11 HTTP/1.1
Cookie: better-auth.session_token=...
```

**Example response:**

```json
{
  "data": {
    "id": "3f1d0f5e-8a2b-4f5a-9c31-24f05b6a3f11",
    "email": "asha@example.com",
    "status": "ACTIVE",
    "statusLabel": "Active",
    "roleLabel": "User",
    "memberships": [],
    "subscriptions": [],
    "recentAudit": [],
    "openCases": 0
  },
  "meta": { "requestId": "req_..." }
}
```

---

## POST /api/admin/users/{id}/actions

**Method:** POST  
**Route:** `/api/admin/users/{id}/actions`  
**Authentication:** `ADMIN` or `SUPER_ADMIN`. `SOFT_DELETE` additionally requires `SUPER_ADMIN`.  
**Request body:** `{ "action": "SUSPEND" | "RESTORE" | "SOFT_DELETE", "reason": string }`.  
**Query parameters:** None.

**Validation:** `{id}` must be a UUID. `userActionSchema` requires a 20–1000 character reason. Self-targeting is rejected. The last active super admin cannot be suspended or soft-deleted. A repeated no-op transition returns `409 CONFLICT`. A valid active support-view cookie returns `403 IMPERSONATION_READ_ONLY`.

**Response:** `200 OK` with the updated `AdminUserDetail`.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `422 VALIDATION_ERROR`, `403 IMPERSONATION_READ_ONLY`.

**Status codes:** `200`.

**Example request:**

```http
POST /api/admin/users/3f1d0f5e-8a2b-4f5a-9c31-24f05b6a3f11/actions HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{ "action": "SUSPEND", "reason": "Confirmed account-sharing report from the support queue." }
```

**Example response:**

```json
{
  "data": {
    "id": "3f1d0f5e-8a2b-4f5a-9c31-24f05b6a3f11",
    "status": "SUSPENDED",
    "statusLabel": "Suspended"
  },
  "meta": { "requestId": "req_..." }
}
```

---

## GET /api/admin/audit

**Method:** GET  
**Route:** `/api/admin/audit`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** None.  
**Query parameters:** `action`, `actorId`, `targetType`, `from`, `to`, `page`, `pageSize`.

**Validation:** `auditListQuerySchema`. `action` accepts `ALL` or any `AuditAction` value. `actorId` must be a UUID when supplied. Dates use `YYYY-MM-DD` UTC day boundaries.

**Response:** `200 OK` with `items: AuditListItem[]` and pagination meta.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`.

**Status codes:** `200`.

**Example request:**

```http
GET /api/admin/audit?action=ADMIN_IMPERSONATION&from=2026-11-01&to=2026-11-27 HTTP/1.1
Cookie: better-auth.session_token=...
```

**Example response:**

```json
{
  "data": {
    "items": [
      {
        "id": "a1...",
        "action": "ADMIN_IMPERSONATION",
        "actionLabel": "Support view",
        "actorLabel": "Super Admin",
        "targetType": "IMPERSONATION_REQUEST",
        "targetId": "c2...",
        "contextSummary": "event: REQUESTED · scope: APPLICATIONS",
        "occurredLabel": "27 Nov 2026, 09:30 UTC",
        "ipAddress": null
      }
    ],
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  },
  "meta": { "requestId": "req_...", "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

---

## GET /api/admin/flags

**Method:** GET  
**Route:** `/api/admin/flags`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** None.  
**Query parameters:** None.

**Validation:** None beyond the session and role guard.

**Response:** `200 OK` with `FlagListItem[]`, including rule counts and last-updated labels.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`.

**Status codes:** `200`.

**Example request:**

```http
GET /api/admin/flags HTTP/1.1
Cookie: better-auth.session_token=...
```

**Example response:**

```json
{
  "data": [
    {
      "id": "f1...",
      "key": "ADMIN_CONSOLE",
      "description": "Role-gated admin console",
      "status": "ACTIVE",
      "statusLabel": "Active",
      "defaultEnabled": true,
      "ruleCount": 2,
      "updatedLabel": "27 Nov 2026, 09:00 UTC"
    }
  ],
  "meta": { "requestId": "req_..." }
}
```

---

## POST /api/admin/flags

**Method:** POST  
**Route:** `/api/admin/flags`  
**Authentication:** `ADMIN` or `SUPER_ADMIN`.  
**Request body:** `{ key, description?, status?, defaultEnabled?, reason }`.  
**Query parameters:** None.

**Validation:** `flagCreateSchema`. `status` defaults to `DRAFT`; `defaultEnabled` defaults to `false`. Duplicate keys return `409 CONFLICT`. The audit context records the flag key and operation only.

**Response:** `201 CREATED` with `FlagDetail`, including an empty rules array.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `409 CONFLICT`, `422 VALIDATION_ERROR`, `403 IMPERSONATION_READ_ONLY`.

**Status codes:** `201`.

**Example request:**

```http
POST /api/admin/flags HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{ "key": "BETA_IMPORTS", "status": "DRAFT", "defaultEnabled": false, "reason": "Staged rollout for import review after QA sign-off." }
```

**Example response:**

```json
{
  "data": {
    "id": "f2...",
    "key": "BETA_IMPORTS",
    "status": "DRAFT",
    "statusLabel": "Draft",
    "defaultEnabled": false,
    "ruleCount": 0,
    "rules": []
  },
  "meta": { "requestId": "req_..." }
}
```

---

## GET /api/admin/flags/evaluations

**Method:** GET  
**Route:** `/api/admin/flags/evaluations`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** None.  
**Query parameters:** None.

**Validation:** The current user's memberships and plan keys are resolved server-side from the session.

**Response:** `200 OK` with `FlagEvaluationItem[]`. Only `ACTIVE` flags are returned. Each result states the effective value and the source that decided it.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`.

**Status codes:** `200`.

**Example request:**

```http
GET /api/admin/flags/evaluations HTTP/1.1
Cookie: better-auth.session_token=...
```

**Example response:**

```json
{
  "data": [
    { "key": "ADMIN_CONSOLE", "enabled": true, "source": "Flag default", "statusLabel": "Active" }
  ],
  "meta": { "requestId": "req_..." }
}
```

**Evaluation precedence:** `USER` → `TENANT` → `PLAN` → `ENVIRONMENT` → `GLOBAL` → flag default. An inactive or draft flag evaluates to `false`. No existing feature is removed when no flag row exists. The admin console itself is enabled by default and may be disabled by an explicit `ADMIN_CONSOLE` flag; a `SUPER_ADMIN` always retains console access to restore it.

---

## GET /api/admin/flags/{id}

**Method:** GET  
**Route:** `/api/admin/flags/{id}`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** None.  
**Query parameters:** None.

**Validation:** `{id}` must be a UUID.

**Response:** `200 OK` with `FlagDetail` and ordered rules.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`.

**Status codes:** `200`.

**Example request:**

```http
GET /api/admin/flags/f2aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa HTTP/1.1
Cookie: better-auth.session_token=...
```

**Example response:**

```json
{
  "data": {
    "id": "f2aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "key": "BETA_IMPORTS",
    "status": "ACTIVE",
    "defaultEnabled": false,
    "ruleCount": 1,
    "rules": [
      {
        "id": "r1...",
        "scope": "TENANT",
        "scopeLabel": "Workspace",
        "scopeValue": "9c...",
        "enabled": true,
        "createdLabel": "27 Nov 2026, 09:05 UTC"
      }
    ]
  },
  "meta": { "requestId": "req_..." }
}
```

---

## PATCH /api/admin/flags/{id}

**Method:** PATCH  
**Route:** `/api/admin/flags/{id}`  
**Authentication:** `ADMIN` or `SUPER_ADMIN`.  
**Request body:** At least one of `description`, `status`, `defaultEnabled`, plus `reason`.  
**Query parameters:** None.

**Validation:** `flagUpdateSchema`. `status` accepts `DRAFT`, `ACTIVE`, `INACTIVE`, or `ARCHIVED`. Empty `description` is stored as `null`. A request with no mutable field returns `422 VALIDATION_ERROR`.

**Response:** `200 OK` with `FlagDetail`.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`, `403 IMPERSONATION_READ_ONLY`.

**Status codes:** `200`.

**Example request:**

```http
PATCH /api/admin/flags/f2aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{ "status": "ACTIVE", "reason": "Enabling the flag for the approved support cohort after verification." }
```

**Example response:**

```json
{
  "data": { "id": "f2aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "status": "ACTIVE", "statusLabel": "Active" },
  "meta": { "requestId": "req_..." }
}
```

---

## POST /api/admin/flags/{id}/rules

**Method:** POST  
**Route:** `/api/admin/flags/{id}/rules`  
**Authentication:** `ADMIN` or `SUPER_ADMIN`.  
**Request body:** `{ scope, scopeValue, enabled, reason }`.  
**Query parameters:** None.

**Validation:** `flagRuleCreateSchema`. `scope` is one of `GLOBAL`, `PLAN`, `TENANT`, `USER`, `ENVIRONMENT`. A duplicate `(flagId, scope, scopeValue)` returns `409 CONFLICT`. `GLOBAL` scope values other than `global` are rejected.

**Response:** `201 CREATED` with the updated `FlagDetail`.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `422 VALIDATION_ERROR`, `403 IMPERSONATION_READ_ONLY`.

**Status codes:** `201`.

**Example request:**

```http
POST /api/admin/flags/f2aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/rules HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{ "scope": "ENVIRONMENT", "scopeValue": "development", "enabled": true, "reason": "Limiting the flag to development while production verification is pending." }
```

**Example response:**

```json
{
  "data": {
    "id": "f2aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "rules": [
      {
        "id": "r2...",
        "scope": "ENVIRONMENT",
        "scopeValue": "development",
        "enabled": true
      }
    ]
  },
  "meta": { "requestId": "req_..." }
}
```

---

## DELETE /api/admin/flags/{id}/rules/{ruleId}

**Method:** DELETE  
**Route:** `/api/admin/flags/{id}/rules/{ruleId}`  
**Authentication:** `ADMIN` or `SUPER_ADMIN`.  
**Request body:** `{ "reason": string }`.  
**Query parameters:** None.

**Validation:** Both path IDs must be UUIDs. The rule must belong to the flag or the endpoint returns `404 NOT_FOUND`. The reason must be 20–1000 characters.

**Response:** `200 OK` with the updated `FlagDetail`.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`, `403 IMPERSONATION_READ_ONLY`.

**Status codes:** `200`.

**Example request:**

```http
DELETE /api/admin/flags/f2aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/rules/r2bbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{ "reason": "Removing the development override after the rollout check was completed." }
```

**Example response:**

```json
{
  "data": { "id": "f2aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "ruleCount": 0, "rules": [] },
  "meta": { "requestId": "req_..." }
}
```

---

## GET /api/admin/support/cases

**Method:** GET  
**Route:** `/api/admin/support/cases`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** None.  
**Query parameters:** `q`, `status`, `page`, `pageSize`.

**Validation:** `supportCaseListQuerySchema`. `status` accepts `ALL`, `OPEN`, `IN_PROGRESS`, `WAITING`, `RESOLVED`, or `CLOSED`.

**Response:** `200 OK` with `items: SupportCaseListItem[]` and pagination meta.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`.

**Status codes:** `200`.

**Example request:**

```http
GET /api/admin/support/cases?status=OPEN&page=1&pageSize=20 HTTP/1.1
Cookie: better-auth.session_token=...
```

**Example response:**

```json
{
  "data": {
    "items": [
      {
        "id": "s1...",
        "subject": "Cannot export resume",
        "status": "OPEN",
        "statusLabel": "Open",
        "priority": 2,
        "userEmail": "asha@example.com",
        "assignedAdminEmail": null,
        "messageCount": 0,
        "createdLabel": "27 Nov 2026, 09:00 UTC"
      }
    ],
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  },
  "meta": { "requestId": "req_...", "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

---

## POST /api/admin/support/cases

**Method:** POST  
**Route:** `/api/admin/support/cases`  
**Authentication:** `ADMIN` or `SUPER_ADMIN`.  
**Request body:** `{ userId, subject, description, priority? }`.  
**Query parameters:** None.

**Validation:** `supportCaseCreateSchema`. `userId` must be a UUID of an existing user. `subject` is 3–255 characters. `description` is 20–1000 characters and is the initial justification. `priority` is an integer 0–5, default `0`. The case tenant is derived from the target user's first membership; no tenant may be supplied by the caller.

**Response:** `201 CREATED` with `SupportCaseDetail`.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`, `403 IMPERSONATION_READ_ONLY`.

**Status codes:** `201`.

**Example request:**

```http
POST /api/admin/support/cases HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{
  "userId": "3f1d0f5e-8a2b-4f5a-9c31-24f05b6a3f11",
  "subject": "Cannot export resume",
  "description": "User reported a failed export during the QA review call and provided a reproducible example.",
  "priority": 2
}
```

**Example response:**

```json
{
  "data": {
    "id": "s1cccccc-cccc-4ccc-8ccc-cccccccccccc",
    "subject": "Cannot export resume",
    "status": "OPEN",
    "statusLabel": "Open",
    "description": "User reported a failed export during the QA review call and provided a reproducible example.",
    "messages": []
  },
  "meta": { "requestId": "req_..." }
}
```

---

## GET /api/admin/support/cases/{id}

**Method:** GET  
**Route:** `/api/admin/support/cases/{id}`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** None.  
**Query parameters:** None.

**Validation:** `{id}` must be a UUID.

**Response:** `200 OK` with `SupportCaseDetail`, including all messages and internal-note flags.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`.

**Status codes:** `200`.

**Example request:**

```http
GET /api/admin/support/cases/s1cccccc-cccc-4ccc-8ccc-cccccccccccc HTTP/1.1
Cookie: better-auth.session_token=...
```

**Example response:**

```json
{
  "data": {
    "id": "s1cccccc-cccc-4ccc-8ccc-cccccccccccc",
    "subject": "Cannot export resume",
    "status": "OPEN",
    "description": "User reported a failed export.",
    "resolvedLabel": null,
    "messages": []
  },
  "meta": { "requestId": "req_..." }
}
```

---

## PATCH /api/admin/support/cases/{id}

**Method:** PATCH  
**Route:** `/api/admin/support/cases/{id}`  
**Authentication:** `ADMIN` or `SUPER_ADMIN`.  
**Request body:** `{ status, assignedAdminId?, reason }`.  
**Query parameters:** None.

**Validation:** `supportCaseUpdateSchema`. `status` is `OPEN`, `IN_PROGRESS`, `WAITING`, `RESOLVED`, or `CLOSED`. `assignedAdminId` may be `null` to unassign or a UUID belonging to a `SUPPORT`, `ADMIN`, or `SUPER_ADMIN` user. Resolving or closing sets `resolvedAt` once; reopening clears it.

**Response:** `200 OK` with `SupportCaseDetail`.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`, `403 IMPERSONATION_READ_ONLY`.

**Status codes:** `200`.

**Example request:**

```http
PATCH /api/admin/support/cases/s1cccccc-cccc-4ccc-8ccc-cccccccccccc HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{ "status": "RESOLVED", "assignedAdminId": null, "reason": "Confirmed the export succeeded after the user cleared their browser cache." }
```

**Example response:**

```json
{
  "data": { "id": "s1cccccc-cccc-4ccc-8ccc-cccccccccccc", "status": "RESOLVED", "statusLabel": "Resolved" },
  "meta": { "requestId": "req_..." }
}
```

---

## POST /api/admin/support/cases/{id}/messages

**Method:** POST  
**Route:** `/api/admin/support/cases/{id}/messages`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** `{ body, isInternal?, reason }`.  
**Query parameters:** None.

**Validation:** `supportMessageSchema`. `body` is 1–4000 characters. `reason` is 20–1000 characters. `isInternal` defaults to `false`. Internal notes are visible only in the admin case detail.

**Response:** `201 CREATED` with the updated `SupportCaseDetail`.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`, `403 IMPERSONATION_READ_ONLY`.

**Status codes:** `201`.

**Example request:**

```http
POST /api/admin/support/cases/s1cccccc-cccc-4ccc-8ccc-cccccccccccc/messages HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{ "body": "Please try exporting again after refreshing your session.", "isInternal": false, "reason": "Provided the verified workaround recorded in this support case." }
```

**Example response:**

```json
{
  "data": {
    "id": "s1cccccc-cccc-4ccc-8ccc-cccccccccccc",
    "messageCount": 1,
    "messages": [
      {
        "id": "m1...",
        "authorEmail": "support@example.com",
        "body": "Please try exporting again after refreshing your session.",
        "isInternal": false
      }
    ]
  },
  "meta": { "requestId": "req_..." }
}
```

---

## GET /api/admin/impersonation/requests

**Method:** GET  
**Route:** `/api/admin/impersonation/requests`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** None.  
**Query parameters:** None.

**Validation:** Requests are derived from `AuditLog` rows with `action = ADMIN_IMPERSONATION` and `targetType = IMPERSONATION_REQUEST`. At most 500 events are read.

**Response:** `200 OK` with `ImpersonationRequestView[]`. Status is `PENDING`, `APPROVED`, `ACTIVE`, `EXPIRED`, or `STOPPED`.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`.

**Status codes:** `200`.

**Example request:**

```http
GET /api/admin/impersonation/requests HTTP/1.1
Cookie: better-auth.session_token=...
```

**Example response:**

```json
{
  "data": [
    {
      "id": "i1dddddd-dddd-4ddd-8ddd-dddddddddddd",
      "status": "PENDING",
      "requesterLabel": "Admin One",
      "targetLabel": "Asha Rao",
      "scope": "APPLICATIONS",
      "scopeLabel": "Applications",
      "reason": "Investigating the reported missing application after explicit support consent.",
      "durationMinutes": 15,
      "requestedLabel": "27 Nov 2026, 09:30 UTC"
    }
  ],
  "meta": { "requestId": "req_..." }
}
```

---

## POST /api/admin/impersonation/requests

**Method:** POST  
**Route:** `/api/admin/impersonation/requests`  
**Authentication:** `ADMIN` or `SUPER_ADMIN`.  
**Request body:** `{ targetUserId, scope, reason, durationMinutes }`.  
**Query parameters:** None.

**Validation:** `impersonationRequestSchema`. `scope` is `USER_PROFILE`, `APPLICATIONS`, `AUDIT`, or `SUBSCRIPTIONS`. `durationMinutes` is 5–30. The target must be a different active user. Self-targeting returns `403 FORBIDDEN`; an unavailable target returns `404 NOT_FOUND`.

**Response:** `201 CREATED` with `ImpersonationRequestView` in `PENDING` status.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`, `403 IMPERSONATION_READ_ONLY`.

**Status codes:** `201`.

**Example request:**

```http
POST /api/admin/impersonation/requests HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{
  "targetUserId": "3f1d0f5e-8a2b-4f5a-9c31-24f05b6a3f11",
  "scope": "APPLICATIONS",
  "reason": "Investigating the reported missing application after explicit support consent.",
  "durationMinutes": 15
}
```

**Example response:**

```json
{
  "data": {
    "id": "i1dddddd-dddd-4ddd-8ddd-dddddddddddd",
    "status": "PENDING",
    "scope": "APPLICATIONS",
    "durationMinutes": 15
  },
  "meta": { "requestId": "req_..." }
}
```

---

## POST /api/admin/impersonation/{id}/approve

**Method:** POST  
**Route:** `/api/admin/impersonation/{id}/approve`  
**Authentication:** `SUPER_ADMIN` only.  
**Request body:** `{ reason }`.  
**Query parameters:** None.

**Validation:** `{id}` must be a UUID. The request must be `PENDING`, and the approver must be a different super admin. A self-approval returns `403 FORBIDDEN`; a non-pending request returns `409 CONFLICT`.

**Response:** `200 OK` with the updated `ImpersonationRequestView` in `APPROVED` status.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `422 VALIDATION_ERROR`, `403 IMPERSONATION_READ_ONLY`.

**Status codes:** `200`.

**Example request:**

```http
POST /api/admin/impersonation/i1dddddd-dddd-4ddd-8ddd-dddddddddddd/approve HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{ "reason": "Independently verified the support consent and the requested application-only scope." }
```

**Example response:**

```json
{
  "data": { "id": "i1dddddd-dddd-4ddd-8ddd-dddddddddddd", "status": "APPROVED", "approvedByLabel": "Super Admin Two" },
  "meta": { "requestId": "req_..." }
}
```

---

## POST /api/admin/impersonation/{id}/start

**Method:** POST  
**Route:** `/api/admin/impersonation/{id}/start`  
**Authentication:** `ADMIN` or `SUPER_ADMIN`; only the original requester may start.  
**Request body:** `{}`.  
**Query parameters:** None.

**Validation:** `{id}` must be a UUID. The request must be `APPROVED`, the target must still be active, and the requester may not have another active support-view session. The response sets a signed, HTTP-only, same-site `careeros_support_view` cookie with a maximum age of 30 minutes. No Better Auth session is minted and no impersonation token is returned in the response body.

**Response:** `200 OK` with the updated `ImpersonationRequestView` in `ACTIVE` status and an expiry timestamp.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `422 VALIDATION_ERROR`, `403 IMPERSONATION_READ_ONLY`.

**Status codes:** `200`.

**Example request:**

```http
POST /api/admin/impersonation/i1dddddd-dddd-4ddd-8ddd-dddddddddddd/start HTTP/1.1
Content-Type: application/json
Cookie: better-auth.session_token=...

{}
```

**Example response:**

```http
HTTP/1.1 200 OK
Set-Cookie: careeros_support_view=<signed-token>; HttpOnly; SameSite=Lax; Path=/; Max-Age=1800
```

```json
{
  "data": {
    "id": "i1dddddd-dddd-4ddd-8ddd-dddddddddddd",
    "status": "ACTIVE",
    "startedAt": "2026-11-27T09:35:00.000Z",
    "expiresAt": "2026-11-27T09:50:00.000Z"
  },
  "meta": { "requestId": "req_..." }
}
```

---

## POST /api/admin/impersonation/stop

**Method:** POST  
**Route:** `/api/admin/impersonation/stop`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`; only the support-view owner may stop the active session.  
**Request body:** None.  
**Query parameters:** None.

**Validation:** This is the only state-changing endpoint allowed while a support-view cookie is active. It is idempotent when no valid cookie is present. On success the cookie is cleared and a `STOPPED` audit event is written when a valid session exists.

**Response:** `200 OK` with `{ "stopped": true }`.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`.

**Status codes:** `200`.

**Example request:**

```http
POST /api/admin/impersonation/stop HTTP/1.1
Cookie: better-auth.session_token=...; careeros_support_view=<signed-token>
```

**Example response:**

```http
HTTP/1.1 200 OK
Set-Cookie: careeros_support_view=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0
```

```json
{
  "data": { "stopped": true },
  "meta": { "requestId": "req_..." }
}
```

---

## GET /api/admin/impersonation/active

**Method:** GET  
**Route:** `/api/admin/impersonation/active`  
**Authentication:** `SUPPORT`, `ADMIN`, or `SUPER_ADMIN`.  
**Request body:** None.  
**Query parameters:** None.

**Validation:** The signed cookie is verified with `BETTER_AUTH_SECRET`, bound to the current admin user, checked against its expiry, and checked for a matching `STARTED` audit event with no later `STOPPED` event.

**Response:** `200 OK` with `ImpersonationActiveView` or `null`.

**Possible errors:** `401 AUTH_REQUIRED`, `403 FORBIDDEN`; an invalid or expired cookie is treated as `null`, not an error.

**Status codes:** `200`.

**Example request:**

```http
GET /api/admin/impersonation/active HTTP/1.1
Cookie: better-auth.session_token=...; careeros_support_view=<signed-token>
```

**Example response:**

```json
{
  "data": {
    "requestId": "i1dddddd-dddd-4ddd-8ddd-dddddddddddd",
    "targetUserId": "3f1d0f5e-8a2b-4f5a-9c31-24f05b6a3f11",
    "targetEmail": "asha@example.com",
    "scope": "APPLICATIONS",
    "scopeLabel": "Applications",
    "expiresAt": "2026-11-27T09:50:00.000Z",
    "expiresLabel": "27 Nov 2026, 09:50 UTC"
  },
  "meta": { "requestId": "req_..." }
}
```
