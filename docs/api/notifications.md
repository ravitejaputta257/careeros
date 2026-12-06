# Notifications API contract

Version: `1.0` · Feature: Notifications (P0) · Routes: `/api/notifications`, `/api/notifications/{id}`, `/api/notifications/preferences`

The notifications page renders the same snapshot returned by `GET /api/notifications`. In-app items are derived only from records the session user already saved. Email is opt-in, uses a generic subject and body, and is disabled unless a server-only Resend configuration is present. No push notification, provider webhook, attachment, or external email subject detail is implemented.

## Authentication

All routes require a Better Auth session cookie. Requests without a valid session return `401 AUTH_REQUIRED`.

Every read and write is scoped to:

- the authenticated `userId`,
- tenants where the user has an `ACTIVE` membership and the tenant is active and not deleted.

A notification ID that does not exist, belongs to another user, or belongs to an inaccessible tenant returns `404 NOT_FOUND`. UUID syntax is checked before database access and returns `422 VALIDATION_ERROR`.

## Common response envelope

```ts
{
  data: T;
  meta: {
    requestId: string;
  };
}
```

Errors use:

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

## 1. List notifications and preferences

### Method and route

`GET /api/notifications`

Other methods on this route return `405 Method Not Allowed`.

### Authentication

Required. Reads the Better Auth session cookie through `getAuthSession()`.

### Request body

None. Only the query string below is accepted.

### Query parameters

| Parameter | Type | Required | Default | Validation |
|---|---|---|---|---|
| `status` | string | No | `unread` | One of `unread`, `all`. |
| `category` | string | No | `all` | `all` or one of `APPLICATION`, `CALENDAR`, `DSA`, `ROADMAP`, `AI`, `INTERVIEW`, `BILLING`, `SECURITY`, `PRODUCT`. |

Examples:

- `GET /api/notifications`
- `GET /api/notifications?status=all`
- `GET /api/notifications?status=all&category=CALENDAR`

### Validation

- Query values are parsed with `notificationQuerySchema` (Zod). Invalid values return `422 VALIDATION_ERROR` with field-level details.
- Unknown query parameters are ignored.
- `unread` returns in-app notifications with status `SENT` and `readAt = NULL`.
- `all` returns in-app notifications whose status is not `CANCELED`, including read items.
- At most 100 items are returned, newest first.

### Response

| Status | Meaning |
|---|---|
| `200` | Notification snapshot returned. |
| `401` | No valid session. |
| `422` | Invalid query parameter. |
| `405` | Method is not `GET`. |
| `500` | Unexpected server or database failure. |

This GET is deliberately idempotent but not strictly read-only: it materializes due notifications from saved records before returning the snapshot. Repeating the request does not duplicate a group because batches and notification IDs are deterministic and source keys are tracked in `data.sourceKeys`.

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `VALIDATION_ERROR` | 422 | One or more query parameters are invalid. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

`403`, `404`, and `409` are not applicable to this route.

### Example requests

```bash
curl -i http://localhost:3000/api/notifications \
  -H "Cookie: better-auth.session_token=..."
```

```bash
curl -i "http://localhost:3000/api/notifications?status=all&category=AI" \
  -H "Cookie: better-auth.session_token=..."
```

### Example response — empty workspace

```json
{
  "data": {
    "generatedAt": "2026-11-26T12:00:00.000Z",
    "workspace": null,
    "emailConfigured": false,
    "unreadCount": 0,
    "dailyEmailCap": 5,
    "filters": { "status": "unread", "category": "all" },
    "items": [],
    "preferences": [
      {
        "id": null,
        "category": "APPLICATION",
        "channel": "IN_APP",
        "enabled": true,
        "quietHoursStart": null,
        "quietHoursEnd": null,
        "available": true,
        "saved": false
      },
      {
        "id": null,
        "category": "APPLICATION",
        "channel": "EMAIL",
        "enabled": false,
        "quietHoursStart": null,
        "quietHoursEnd": null,
        "available": true,
        "saved": false
      },
      {
        "id": null,
        "category": "APPLICATION",
        "channel": "PUSH",
        "enabled": false,
        "quietHoursStart": null,
        "quietHoursEnd": null,
        "available": false,
        "saved": false
      }
    ],
    "deliveries": { "sent": 0, "failed": 0, "suppressed": 0, "pending": 0 },
    "notes": [
      "Notifications are generated only from records you saved in CareerOS. Nothing is sent to an external address unless an email provider is configured and you enable email notifications.",
      "Similar events are grouped per category and UTC day; a grouped item reports its source count.",
      "Quiet hours and the daily cap apply to email delivery. Dismissed groups are not recreated from the same source records."
    ]
  },
  "meta": { "requestId": "req_01JQEXAMPLE" }
}
```

The `preferences` array contains all nine categories for each of the three channels (27 rows). Only the first three rows are shown above.

### `NotificationItem`

| Field | Type | Description |
|---|---|---|
| `id` | string | Notification UUID. Use it as `{id}` for mark-read and dismiss. |
| `category` | string | One of `NotificationCategory`. |
| `channel` | string | Always `IN_APP` in this list. |
| `title` | string | Generic grouped title. |
| `body` | string | Safe summary without sensitive details. |
| `status` | string | `SENT`, `READ`, `FAILED`, or `CANCELED`. `CANCELED` items are hidden from both filters. |
| `readAt` | string or null | ISO timestamp of explicit read/dismiss action. |
| `sentAt` | string or null | ISO timestamp when the item was generated. |
| `createdAt` | string | ISO creation timestamp. |
| `count` | number | Unique source records in this group. |
| `href` | string | Internal application path, never an external URL. |

### `NotificationPreferenceView`

| Field | Type | Description |
|---|---|---|
| `id` | string or null | Saved preference UUID; `null` when the effective default is in use. |
| `category` | string | One of `NotificationCategory`. |
| `channel` | string | `IN_APP`, `EMAIL`, or `PUSH`. |
| `enabled` | boolean | Effective state. Default `true` for `IN_APP`, `false` for `EMAIL` and `PUSH`. |
| `quietHoursStart` | string or null | `HH:mm` in 24-hour time; email only in P0. |
| `quietHoursEnd` | string or null | `HH:mm` in 24-hour time; email only in P0. |
| `available` | boolean | `false` only for `PUSH`. |
| `saved` | boolean | `true` when a preference row exists. |

### `NotificationDeliverySummary`

| Field | Type | Description |
|---|---|---|
| `sent` | number | Deliveries with status `DELIVERED`. |
| `failed` | number | Deliveries with status `FAILED`. |
| `suppressed` | number | Deliveries with status `SUPPRESSED` (no provider, quiet hours, or cap). |
| `pending` | number | Deliveries in any other status. P0 writes no new pending row. |

---

## 2. Mark read or dismiss a notification

### Method and route

`PATCH /api/notifications/{id}`

Example: `PATCH /api/notifications/2d8c0f8c-0d6e-4e93-9a9c-1c5fd90fbcb7`

`GET`, `POST`, `PUT`, and `DELETE` are not implemented and return `405 Method Not Allowed`.

### Authentication

Required. The notification must belong to the session user and an accessible tenant.

### Request body

| Field | Type | Required | Validation |
|---|---|---|---|
| `action` | string | Yes | Exactly `read` or `dismiss`. Unknown fields are rejected. |

Examples:

```json
{ "action": "read" }
```

```json
{ "action": "dismiss" }
```

### Validation

- `{id}` must be a UUID; otherwise `422 VALIDATION_ERROR` with field `id`.
- The JSON body must be an object with only `action`; invalid bodies return `422 VALIDATION_ERROR`.
- `read` sets `status = READ` and `readAt = now()`.
- `dismiss` sets `status = CANCELED` and `readAt = now()`. A dismissed group is not recreated from the same source records.
- The route never deletes a row and never changes the underlying reminder, revision, follow-up, artifact, or audit record.

### Response

| Status | Meaning |
|---|---|
| `200` | Updated `NotificationItem` returned. |
| `401` | No valid session. |
| `404` | Notification not found or outside the user's accessible tenants. |
| `422` | Invalid notification ID or request body. |
| `405` | Method is not `PATCH`. |
| `500` | Unexpected server or database failure. |

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `NOT_FOUND` | 404 | Notification not found. |
| `VALIDATION_ERROR` | 422 | One or more body parameters are invalid, or Notification ID must be a UUID. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

`403` and `409` are not applicable: a foreign notification is indistinguishable from a missing one and returns `404`.

### Example requests

```bash
curl -i -X PATCH http://localhost:3000/api/notifications/2d8c0f8c-0d6e-4e93-9a9c-1c5fd90fbcb7 \
  -H "Cookie: better-auth.session_token=..." \
  -H "Content-Type: application/json" \
  -d '{"action":"read"}'
```

```bash
curl -i -X PATCH http://localhost:3000/api/notifications/2d8c0f8c-0d6e-4e93-9a9c-1c5fd90fbcb7 \
  -H "Cookie: better-auth.session_token=..." \
  -H "Content-Type: application/json" \
  -d '{"action":"dismiss"}'
```

### Example response

```json
{
  "data": {
    "id": "2d8c0f8c-0d6e-4e93-9a9c-1c5fd90fbcb7",
    "category": "CALENDAR",
    "channel": "IN_APP",
    "title": "Calendar update",
    "body": "2 reminders recorded from your saved records. Open CareerOS to review.",
    "status": "READ",
    "readAt": "2026-11-26T12:05:00.000Z",
    "sentAt": "2026-11-26T09:00:00.000Z",
    "createdAt": "2026-11-26T09:00:00.000Z",
    "count": 2,
    "href": "/calendar"
  },
  "meta": { "requestId": "req_01JQEXAMPLE" }
}
```

---

## 3. Update notification preferences

### Method and route

`PATCH /api/notifications/preferences`

Other methods on this route return `405 Method Not Allowed`.

### Authentication

Required. The preference row is upserted only for the session user. No tenant ID is supplied by the client.

### Request body

| Field | Type | Required | Validation |
|---|---|---|---|
| `category` | string | Yes | One of `NotificationCategory`. |
| `channel` | string | Yes | `IN_APP`, `EMAIL`, or `PUSH`. `PUSH` returns `403`. |
| `enabled` | boolean | Yes | Explicit user choice. |
| `quietHoursStart` | string or null | No | `HH:mm`, 24-hour clock; must be paired with `quietHoursEnd`. |
| `quietHoursEnd` | string or null | No | `HH:mm`, 24-hour clock; must be paired with `quietHoursStart`. |
| Unknown fields | — | — | Rejected by strict schema validation. |

Examples:

```json
{
  "category": "APPLICATION",
  "channel": "IN_APP",
  "enabled": true
}
```

```json
{
  "category": "CALENDAR",
  "channel": "EMAIL",
  "enabled": true,
  "quietHoursStart": "22:00",
  "quietHoursEnd": "07:00"
}
```

### Validation

- Parsed with `notificationPreferenceUpdateSchema` (Zod). Invalid values return `422 VALIDATION_ERROR`.
- `PUSH` is rejected with `403 FORBIDDEN` because it is unavailable in this release.
- Both quiet-hour fields must be present or both absent; one-sided input returns `422`.
- When `enabled` is `false`, quiet hours are cleared even if times were submitted.
- Provider configuration is not part of this endpoint. Email preferences can be saved when the provider is absent; delivery remains suppressed until `RESEND_API_KEY` and `NOTIFICATION_EMAIL_FROM` are configured.

### Response

| Status | Meaning |
|---|---|
| `200` | Updated `NotificationPreferenceView` returned. |
| `401` | No valid session. |
| `403` | `channel` is `PUSH`. |
| `422` | Invalid body, invalid time format, or one-sided quiet hours. |
| `405` | Method is not `PATCH`. |
| `500` | Unexpected server or database failure. |

### Possible errors

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | Push notifications are not available in this release. |
| `VALIDATION_ERROR` | 422 | One or more body parameters are invalid. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

`404` and `409` are not applicable because upsert creates or updates the single row for `(userId, category, channel)`.

### Example requests

```bash
curl -i -X PATCH http://localhost:3000/api/notifications/preferences \
  -H "Cookie: better-auth.session_token=..." \
  -H "Content-Type: application/json" \
  -d '{"category":"APPLICATION","channel":"IN_APP","enabled":false}'
```

```bash
curl -i -X PATCH http://localhost:3000/api/notifications/preferences \
  -H "Cookie: better-auth.session_token=..." \
  -H "Content-Type: application/json" \
  -d '{"category":"CALENDAR","channel":"EMAIL","enabled":true,"quietHoursStart":"22:00","quietHoursEnd":"07:00"}'
```

### Example response

```json
{
  "data": {
    "id": "3f2504e0-4f89-4c1a-9c1e-4a6f2e7e1f20",
    "category": "CALENDAR",
    "channel": "EMAIL",
    "enabled": true,
    "quietHoursStart": "22:00",
    "quietHoursEnd": "07:00",
    "available": true,
    "saved": true
  },
  "meta": { "requestId": "req_01JQEXAMPLE" }
}
```

## Delivery and security rules

- Similar events are grouped by category, event noun, and UTC day. The grouped item reports its unique source count.
- In-app and email source keys are tracked separately. Enabling email after an in-app item exists still evaluates the same sources for suppression or delivery; the group count does not double-count them.
- Quiet hours apply to email delivery in the session user's IANA time zone. They support overnight windows such as `22:00`–`07:00`.
- The daily email cap is five accepted email notifications per user since UTC midnight. Suppressed rows do not consume the cap.
- Email subject and body are the constants `CareerOS notification` and a generic instruction to open the app. They contain no company, job title, salary, token, IP address, user agent, or audit context.
- All stored links are internal paths. No external tracking pixel, redirect URL, or attachment is used.
- No push provider, email webhook, bounce processor, or notification deletion endpoint exists in P0.
