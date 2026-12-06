# Calendar and Reminders API contract

Version: `1.0` · Feature: Calendar and Reminders · Base routes: `/api/calendar`, `/api/calendar/events`, `/api/calendar/application-dates`

Calendar items are private to the authenticated user and to workspaces where that user has an `ACTIVE` membership on an active, non-deleted tenant. The unified view combines manual calendar events, application-derived interview and follow-up events, scheduled practice interviews, and revision schedules. Reminders are `IN_APP`, `SCHEDULED` rows only; no email, push message, external calendar, or notification delivery is performed.

Standard success envelope:

```ts
{
  data: T;
  meta: { requestId: string };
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
| `title` | Required trimmed string, 1–255 characters. |
| `localDateTime` | `YYYY-MM-DDTHH:mm` string (no seconds, no offset). Interpreted in `timezone` and converted to UTC. |
| `timezone` | Required trimmed IANA time zone name, 1–64 characters, validated with `Intl.DateTimeFormat`. Example: `Asia/Kolkata`. |
| `allDay` | Boolean, default `false`. When `true`, the submitted clock time is ignored and stored as midnight in `timezone`. |
| `durationMinutes` | Integer 15–480. Default `60` on create. Derived application events always use `60`. |
| `status` | `CONFIRMED`, `TENTATIVE`, `CANCELED`, or `COMPLETED`. Default `CONFIRMED` on create. Canceled events are hidden from the calendar. |
| `description` | Optional trimmed string, at most 4,000 characters. Empty input is stored as `NULL`. |
| `reminderMinutesBefore` | `null` or one of `0`, `15`, `60`, `1440`, `10080`. `null` means no reminder. Default `null`. |
| `applicationId` | UUID of an application owned by the session user in an accessible workspace. |
| `kind` | `INTERVIEW` or `FOLLOW_UP`. |
| Path IDs | `id` must be a UUID; otherwise `422 VALIDATION_ERROR`. |
| Query `month` | Optional `YYYY-MM`. Defaults to the current month in the user's time zone. |
| Query `filter` | `ALL`, `PERSONAL`, `APPLICATION`, `INTERVIEW`, or `REVISION`. Default `ALL`. |
| Query `q` | Optional title/description substring, at most 255 characters. |
| Query `applicationId` | Optional UUID. When supplied, `data.applicationDates` is limited to that application. |
| Request body | JSON object with `Content-Type: application/json`. Invalid JSON yields `422 VALIDATION_ERROR`. |

Standard possible errors used by all endpoints:

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | No accessible workspace is available for the calendar, or the target record belongs to another user/workspace. |
| `VALIDATION_ERROR` | 422 | One or more fields are invalid. |
| `NOT_FOUND` | 404 | The requested resource was not found. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

`409 CONFLICT` is reserved for future external-sync conflicts and is not produced by these P0 endpoints. It is documented by the shared HTTP layer for completeness.

---

## 1. List unified calendar items

### Method and route

`GET /api/calendar`

### Authentication

Required. Reads the Better Auth session cookie. Only items owned by that user in accessible tenants are returned.

### Request body

None. Query parameters:

| Parameter | Type | Required | Default |
|---|---|---|---|
| `month` | `YYYY-MM` string | No | Current month in the user's time zone |
| `filter` | string enum | No | `ALL` |
| `q` | string | No | — |
| `applicationId` | UUID string | No | — |

### Response

`200` with `{ data: CalendarSnapshot, meta }`.

| Field | Type | Description |
|---|---|---|
| `data.month` | string | Applied month, `YYYY-MM`. |
| `data.filter` | string | Applied filter. |
| `data.q` | string or null | Applied search text. |
| `data.items[]` | array | Calendar items inside the month after search and type filtering. |
| `data.items[].id` | string | Stable synthetic ID; derived events use their UUID. |
| `data.items[].kind` | string | `MANUAL`, `APPLICATION_INTERVIEW`, `APPLICATION_FOLLOW_UP`, `APPLICATION`, `INTERVIEW_SESSION`, `DSA_REVISION`, `ROADMAP_REVISION`, `NOTE_REVISION`, or `ANSWER_REVISION`. |
| `data.items[].kindLabel` | string | Human-readable kind. |
| `data.items[].title` | string | Event, interview session, or revision title. |
| `data.items[].description` | string or null | Optional description or linked-record detail. |
| `data.items[].startAt`, `data.items[].endAt` | ISO strings | UTC instants. Revisions use the same UTC date for both. |
| `data.items[].dateKey` | `YYYY-MM-DD` | Local day for events/sessions, UTC day for revisions. |
| `data.items[].startLabel` | string | Formatted time in the user's time zone; `All day` for revisions. |
| `data.items[].allDay`, `data.items[].timezone` | boolean, string | All-day flag and IANA zone. |
| `data.items[].status`, `data.items[].statusLabel` | string | Source status and label. |
| `data.items[].href` | string or null | Safe in-app link when a detail page exists. |
| `data.items[].eventId`, `data.items[].applicationId` | string or null | Linked calendar event or application UUID. |
| `data.items[].isEditable` | boolean | `true` only for manual calendar events. |
| `data.items[].reminder` | object or null | Scheduled in-app reminder view. |
| `data.items[].reminder.minutesBefore` | number or null | Configured offset in minutes. |
| `data.reminders[]` | array | All scheduled in-app reminders for the user in accessible tenants. |
| `data.applicationDates[]` | array | Derived interview/follow-up dates; limited to `applicationId` when supplied. |
| `data.counts` | object | `all`, `personal`, `application`, `interview`, and `revision` totals before type filtering. |
| `meta.requestId` | string | Correlation ID. |

### Validation

Query values use the same Zod schema as the `/calendar` page. Invalid `month`, `filter`, `q`, or `applicationId` values yield `422`. Unknown query keys are ignored. Month bounds are widened by one day on each side so time-zone shifts do not drop boundary events; returned items are then filtered back to the requested month by day key.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `422`, `500`.

### Example request

```bash
curl -i 'http://localhost:3000/api/calendar?month=2026-11&filter=ALL' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```json
{
  "data": {
    "month": "2026-11",
    "filter": "ALL",
    "q": null,
    "items": [
      {
        "id": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
        "kind": "MANUAL",
        "kindLabel": "Personal event",
        "title": "Portfolio review",
        "description": "Update case studies",
        "startAt": "2026-11-28T09:00:00.000Z",
        "endAt": "2026-11-28T10:00:00.000Z",
        "dateKey": "2026-11-28",
        "startLabel": "28 Nov 2026, 09:00",
        "allDay": false,
        "timezone": "UTC",
        "status": "CONFIRMED",
        "statusLabel": "Confirmed",
        "href": null,
        "eventId": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
        "applicationId": null,
        "isEditable": true,
        "reminderTargetType": "CALENDAR_EVENT",
        "reminderTargetId": "7a1c0e3a-2f1f-4b7e-8e1c-0d7a4c9b2222",
        "reminder": {
          "id": "7a1c0e3a-2f1f-4b7e-8e1c-0d7a4c9b2222",
          "eventId": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
          "targetType": "CALENDAR_EVENT",
          "targetId": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
          "remindAt": "2026-11-28T08:45:00.000Z",
          "remindAtLabel": "28 Nov 2026, 08:45",
          "minutesBefore": 15,
          "status": "SCHEDULED",
          "statusLabel": "Scheduled"
        }
      }
    ],
    "reminders": [
      {
        "id": "7a1c0e3a-2f1f-4b7e-8e1c-0d7a4c9b2222",
        "eventId": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
        "targetType": "CALENDAR_EVENT",
        "targetId": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
        "remindAt": "2026-11-28T08:45:00.000Z",
        "remindAtLabel": "28 Nov 2026, 08:45",
        "minutesBefore": 15,
        "status": "SCHEDULED",
        "statusLabel": "Scheduled"
      }
    ],
    "applicationDates": [],
    "counts": {
      "all": 1,
      "personal": 1,
      "application": 0,
      "interview": 0,
      "revision": 0
    }
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## 2. Create a manual calendar event

### Method and route

`POST /api/calendar/events`

### Authentication

Required. The event is owned by the session user in the selected accessible workspace.

### Request body

JSON object:

| Field | Type | Required | Default |
|---|---|---|---|
| `title` | string | Yes | — |
| `localDateTime` | string | Yes | — |
| `timezone` | string | Yes | — |
| `allDay` | boolean | No | `false` |
| `durationMinutes` | integer | No | `60` |
| `status` | string enum | No | `CONFIRMED` |
| `description` | string | No | `null` |
| `reminderMinutesBefore` | number or null | No | `null` |

### Response

`201` with `{ data: CalendarEventView, meta }`. The response fields match `data.items[]` in section 1.

### Validation

All shared rules apply. `localDateTime` must match `YYYY-MM-DDTHH:mm` and represent a real calendar date. `timezone` must be a valid IANA name. The conversion rejects impossible dates. A `reminderMinutesBefore` value outside the five allowed offsets yields `422`.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.

### Status codes

`201`, `401`, `403`, `422`, `500`.

### Example request

```bash
curl -i -X POST 'http://localhost:3000/api/calendar/events' \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "Portfolio review",
    "localDateTime": "2026-11-28T09:00",
    "timezone": "UTC",
    "durationMinutes": 60,
    "status": "CONFIRMED",
    "description": "Update case studies",
    "reminderMinutesBefore": 15
  }'
```

### Example response

```json
{
  "data": {
    "id": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
    "kind": "MANUAL",
    "kindLabel": "Personal event",
    "title": "Portfolio review",
    "description": "Update case studies",
    "startAt": "2026-11-28T09:00:00.000Z",
    "endAt": "2026-11-28T10:00:00.000Z",
    "dateKey": "2026-11-28",
    "startLabel": "28 Nov 2026, 09:00",
    "allDay": false,
    "timezone": "UTC",
    "status": "CONFIRMED",
    "statusLabel": "Confirmed",
    "href": null,
    "eventId": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
    "applicationId": null,
    "isEditable": true,
    "reminderTargetType": "CALENDAR_EVENT",
    "reminderTargetId": "7a1c0e3a-2f1f-4b7e-8e1c-0d7a4c9b2222",
    "reminder": {
      "id": "7a1c0e3a-2f1f-4b7e-8e1c-0d7a4c9b2222",
      "eventId": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
      "targetType": "CALENDAR_EVENT",
      "targetId": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
      "remindAt": "2026-11-28T08:45:00.000Z",
      "remindAtLabel": "28 Nov 2026, 08:45",
      "minutesBefore": 15,
      "status": "SCHEDULED",
      "statusLabel": "Scheduled"
    }
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## 3. Get one calendar event

### Method and route

`GET /api/calendar/events/{id}`

### Authentication

Required. The event must be owned by the session user in an accessible workspace and not soft-deleted.

### Request body

None. Path parameter:

| Parameter | Type | Required |
|---|---|---|
| `id` | UUID | Yes |

### Response

`200` with `{ data: CalendarEventView, meta }`. Derived events are returned read-only; their `isEditable` is `true` at the transport layer but the UI hides editing, and `PATCH` rejects them.

### Validation

Non-UUID path values yield `422`.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i 'http://localhost:3000/api/calendar/events/3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```json
{
  "data": {
    "id": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
    "kind": "MANUAL",
    "title": "Portfolio review",
    "startAt": "2026-11-28T09:00:00.000Z",
    "endAt": "2026-11-28T10:00:00.000Z",
    "dateKey": "2026-11-28",
    "startLabel": "28 Nov 2026, 09:00",
    "timezone": "UTC",
    "status": "CONFIRMED",
    "statusLabel": "Confirmed",
    "isEditable": true,
    "reminder": null
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## 4. Edit a manual calendar event

### Method and route

`PATCH /api/calendar/events/{id}`

### Authentication

Required. Only `MANUAL` events owned by the session user can be edited.

### Request body

Same required fields as create: `title`, `localDateTime`, `timezone`, `allDay`, `durationMinutes`, `status`, `description`, and `reminderMinutesBefore`. No partial updates are accepted; the full form payload is required.

### Response

`200` with the updated `CalendarEventView`.

### Validation

All shared rules apply. Editing an application-derived event returns `403 FORBIDDEN` with `You do not have access to this calendar event.` or `Application-derived events are edited from their application.` Changing reminder timing replaces the existing in-app reminder row with at most one new row.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X PATCH 'http://localhost:3000/api/calendar/events/3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111' \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "Portfolio review and fixups",
    "localDateTime": "2026-11-28T11:00",
    "timezone": "UTC",
    "allDay": false,
    "durationMinutes": 90,
    "status": "TENTATIVE",
    "description": "Include the new case study",
    "reminderMinutesBefore": null
  }'
```

### Example response

```json
{
  "data": {
    "id": "3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111",
    "title": "Portfolio review and fixups",
    "startAt": "2026-11-28T11:00:00.000Z",
    "endAt": "2026-11-28T12:30:00.000Z",
    "dateKey": "2026-11-28",
    "timezone": "UTC",
    "status": "TENTATIVE",
    "statusLabel": "Tentative",
    "reminder": null
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## 5. Delete a calendar event

### Method and route

`DELETE /api/calendar/events/{id}`

### Authentication

Required. The event must be owned by the session user in an accessible workspace. This endpoint hides manual and derived events; no other record is deleted.

### Request body

None. Path parameter `id` must be a UUID.

### Response

`204 No Content` with an empty body.

### Validation

Non-UUID path values yield `422`. The event is soft-deleted with `deletedAt`; scheduled in-app reminders for it are set to `CANCELED` in the same transaction.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`204`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X DELETE 'http://localhost:3000/api/calendar/events/3f9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b1111' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```http
HTTP/1.1 204 No Content
```

---

## 6. Set an application interview or follow-up date

### Method and route

`PUT /api/calendar/application-dates`

### Authentication

Required. The application must be owned by the session user in an accessible workspace and not soft-deleted.

### Request body

| Field | Type | Required | Default |
|---|---|---|---|
| `applicationId` | UUID | Yes | — |
| `kind` | `INTERVIEW` or `FOLLOW_UP` | Yes | — |
| `localDateTime` | string | Yes | — |
| `timezone` | string | Yes | — |
| `description` | string | No | `null` |
| `reminderMinutesBefore` | number or null | No | `null` |

### Response

`200` with:

| Field | Type | Description |
|---|---|---|
| `data.kind` | string | `INTERVIEW` or `FOLLOW_UP`. |
| `data.kindLabel` | string | Human-readable label. |
| `data.eventId` | string | Linked calendar event UUID. |
| `data.startAt` | ISO string | UTC instant. |
| `data.startLabel` | string | Formatted local time. |
| `data.timezone` | string | Stored IANA zone. |
| `data.description` | string or null | Optional notes. |
| `data.reminderMinutesBefore` | number or null | Configured offset. |

### Validation

All shared rules apply. One non-deleted event with `source = INTERVIEW` and one with `source = FOLLOW_UP` are maintained per application. Repeated writes update the existing linked event instead of creating a duplicate. There is no database unique constraint for this pair; the service selects the latest non-deleted row. No field on `applications` is modified.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X PUT 'http://localhost:3000/api/calendar/application-dates' \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{
    "applicationId": "1c9f0e3a-2f1f-4b7e-8e1c-0d7a4c9b3333",
    "kind": "INTERVIEW",
    "localDateTime": "2026-12-02T14:30",
    "timezone": "Asia/Kolkata",
    "description": "Round 2 with the frontend lead",
    "reminderMinutesBefore": 1440
  }'
```

### Example response

```json
{
  "data": {
    "kind": "INTERVIEW",
    "kindLabel": "Interview",
    "eventId": "5b9c0e3a-2f1f-4b7e-8e1c-0d7a4c9b4444",
    "startAt": "2026-12-02T09:00:00.000Z",
    "startLabel": "2 Dec 2026, 14:30",
    "timezone": "Asia/Kolkata",
    "description": "Round 2 with the frontend lead",
    "reminderMinutesBefore": 1440
  },
  "meta": { "requestId": "req_01JQ..." }
}
```

---

## 7. Remove an application interview or follow-up date

### Method and route

`DELETE /api/calendar/application-dates`

### Authentication

Required. The application must be owned by the session user in an accessible workspace and not soft-deleted.

### Request body

| Field | Type | Required |
|---|---|---|
| `applicationId` | UUID | Yes |
| `kind` | `INTERVIEW` or `FOLLOW_UP` | Yes |

### Response

`204 No Content` with an empty body. If no active derived event exists for that application and kind, the request is a successful no-op.

### Validation

Invalid UUIDs or invalid `kind` values yield `422`. Removing the date soft-deletes the linked calendar event and cancels its scheduled in-app reminders in the same transaction. The application record is not modified.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`204`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X DELETE 'http://localhost:3000/api/calendar/application-dates' \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{
    "applicationId": "1c9f0e3a-2f1f-4b7e-8e1c-0d7a4c9b3333",
    "kind": "INTERVIEW"
  }'
```

### Example response

```http
HTTP/1.1 204 No Content
```

---

## P0 exclusions

The following requirements are intentionally out of scope for this contract:

- `FR-CAL-05` duplicate-reminder prevention across multiple sources (P1).
- `FR-CAL-06` standard-format calendar export (P1).
- `FR-CAL-07` two-way sync with external calendars (P2).
- Email, push, or webhook delivery; no reminder row is ever marked `SENT` by Feature 14.
- Reminder configuration on practice interview sessions or revision schedules; only calendar events expose `reminderMinutesBefore`.
