# Notes API contract

Version: `1.0` · Feature: Notes · Base routes: `/api/notes`, `/api/note-folders`, `/api/note-tags`

Notes are private to the authenticated user and to workspaces where that user has an `ACTIVE` membership on an active, non-deleted tenant. Notes use Markdown text plus a generated parsed JSON envelope. Folders are flat in P0. Tags are workspace-scoped and reused with application tags. Links to career records are polymorphic rows; the target record is never modified.

Standard success envelope:

```ts
{
  data: T;
  meta: {
    requestId: string;
    tenantId?: string; // omitted by Notes endpoints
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
| `title` | Required trimmed string, 1–255 characters. |
| `content` | Required trimmed Markdown string, 1–20,000 characters. |
| `folderId` | Optional UUID of a folder owned by the session user in an accessible workspace; `""` or `null` means unfiled. |
| `tags` | Optional array of trimmed names, each 1–100 characters, at most 10 entries. Duplicates are deduplicated before write. |
| `isPinned` | Boolean, default `false`. |
| `archived` | Boolean, default `false`. Pin and archive are independent. |
| `name` | Folder or tag name: required trimmed string, 1–255 characters for folders and 1–100 for tags. |
| Path IDs | `id`, `folderId`, and `linkId` must be UUIDs; otherwise `422 VALIDATION_ERROR`. |
| `targetType` | `APPLICATION`, `RESUME_VERSION`, `ROADMAP_TASK`, `DSA_PROBLEM`, or `INTERVIEW_SESSION`. |
| `targetId` | UUID of a record the session user may access for the selected `targetType`. |
| `label` | Optional link label, at most 255 characters; empty input is stored as `null`. |
| Query `view` | `all`, `pinned`, or `archived`. Default `all`. |
| Query `folderId` | Optional folder UUID. Ignored for display when `unfiled=true`. |
| Query `unfiled` | Optional `"true"` or `"false"` only. |
| Query `tag` | Optional tag name, at most 100 characters. |
| Query `q` | Optional title substring, at most 255 characters. |
| Query `sort` | `updated`, `created`, or `title`. Default `updated`. |
| Query `order` | `asc` or `desc`. Default `desc`. |
| Query `page` | Integer from 1 to 10,000. Default `1`; page size is fixed at 20. |
| Request body | JSON object with `Content-Type: application/json`. Invalid JSON yields `422 VALIDATION_ERROR`. |

Standard possible errors used by all endpoints:

| Code | Status | Message |
|---|---|---|
| `AUTH_REQUIRED` | 401 | Authentication is required. |
| `FORBIDDEN` | 403 | No accessible workspace is available for notes. |
| `VALIDATION_ERROR` | 422 | One or more fields are invalid. |
| `NOT_FOUND` | 404 | The requested resource was not found. |
| `CONFLICT` | 409 | The request conflicts with current state. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. |

---

## 1. List notes

### Method and route

`GET /api/notes`

### Authentication

Required. Reads the Better Auth session cookie. Only notes owned by that user in accessible tenants are returned.

### Request body

None. Query parameters:

| Parameter | Type | Required | Default |
|---|---|---|---|
| `view` | string | No | `all` |
| `folderId` | UUID string | No | — |
| `unfiled` | `"true"` or `"false"` | No | — |
| `tag` | string | No | — |
| `q` | string | No | — |
| `sort` | string | No | `updated` |
| `order` | string | No | `desc` |
| `page` | integer | No | `1` |

### Response

`200` with `{ data: NoteList, meta }`.

| Field | Type | Description |
|---|---|---|
| `data.items[]` | array | Up to 20 note list views. |
| `data.items[].id` | string | Note UUID. |
| `data.items[].title` | string | Note title. |
| `data.items[].excerpt` | string | Plain-text Markdown excerpt, at most 180 characters plus ellipsis. |
| `data.items[].isPinned` | boolean | Explicit pin state. |
| `data.items[].archived` | boolean | Explicit archive state. |
| `data.items[].folderId` | string or null | Folder UUID or `null`. |
| `data.items[].folderName` | string or null | Folder name. |
| `data.items[].tags[]` | array | `{ id, name, color }` tag views. |
| `data.items[].linkCount` | number | Number of linked records. |
| `data.items[].createdLabel` | string | Formatted creation time in the user's timezone. |
| `data.items[].updatedLabel` | string | Formatted update time in the user's timezone. |
| `data.total` | number | Total matching notes. |
| `data.page` | number | Current page. |
| `data.pageSize` | number | Fixed `20`. |
| `data.totalPages` | number | At least `1`. |
| `data.view` | string | Applied view. |
| `data.folderId`, `data.tag`, `data.q` | string or null | Applied filters. |
| `data.sort`, `data.order` | string | Applied ordering. |

### Validation

Query values are parsed with the same Zod schema as the Notes page. `view`, `sort`, and `order` are enums; `unfiled` accepts only `"true"` or `"false"`; `page` is coerced to an integer. Unknown query keys are ignored.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `422`, `500`.

### Example request

```bash
curl -i 'http://localhost:3000/api/notes?view=pinned&sort=updated&order=desc' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "8d60d9aa-3f0e-4bd3-9f1a-1234567890ab",
        "title": "Frontend interview checklist",
        "excerpt": "Focus areas React rendering, accessibility, and system design…",
        "isPinned": true,
        "archived": false,
        "folderId": null,
        "folderName": null,
        "tags": [{ "id": "5d60d9aa-3f0e-4bd3-9f1a-1234567890ac", "name": "interview", "color": null }],
        "linkCount": 1,
        "createdLabel": "26 Nov 2026, 09:15",
        "updatedLabel": "26 Nov 2026, 10:40"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20,
    "totalPages": 1,
    "view": "pinned",
    "folderId": null,
    "tag": null,
    "q": null,
    "sort": "updated",
    "order": "desc"
  },
  "meta": { "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31" }
}
```

---

## 2. Create a note

### Method and route

`POST /api/notes`

### Authentication

Required. `tenantId` and `userId` are derived from the session and accessible workspaces.

### Request body

```json
{
  "title": "Frontend interview checklist",
  "content": "## Focus areas\n- React rendering\n- Accessibility\n- System design",
  "folderId": null,
  "tags": ["interview", "frontend"],
  "isPinned": true
}
```

| Field | Type | Required |
|---|---|---|
| `title` | string | Yes |
| `content` | string | Yes |
| `folderId` | string, `""`, or `null` | No |
| `tags` | string[] | No, default `[]` |
| `isPinned` | boolean | No, default `false` |

### Response

`201` with `{ data: NoteView, meta }`. `NoteView` includes the list fields plus full `content`, `links[]`, and tag views. Each link contains `id`, `noteId`, `targetType`, `targetTypeLabel`, `targetId`, `label`, `targetLabel`, `href`, and `createdLabel`.

### Validation

All shared note-field rules apply. A submitted `folderId` must resolve to the session user's folder; tags are deduplicated and find-or-created for the workspace. `contentJson` is generated server-side from `content` and cannot be supplied by the client.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND` (unknown folder), `INTERNAL_ERROR`.

### Status codes

`201`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X POST 'http://localhost:3000/api/notes' \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{"title":"Frontend interview checklist","content":"## Focus areas\n- React rendering","tags":["interview"],"isPinned":true}'
```

### Example response

```json
{
  "data": {
    "id": "8d60d9aa-3f0e-4bd3-9f1a-1234567890ab",
    "title": "Frontend interview checklist",
    "content": "## Focus areas\n- React rendering",
    "excerpt": "Focus areas React rendering",
    "isPinned": true,
    "archived": false,
    "folderId": null,
    "folderName": null,
    "tags": [{ "id": "5d60d9aa-3f0e-4bd3-9f1a-1234567890ac", "name": "interview", "color": null }],
    "links": [],
    "createdLabel": "26 Nov 2026, 09:15",
    "updatedLabel": "26 Nov 2026, 09:15"
  },
  "meta": { "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31" }
}
```

---

## 3. Get one note

### Method and route

`GET /api/notes/{id}`

### Authentication

Required. The note must be owned by the session user, non-deleted, and in an accessible workspace.

### Request body

None.

### Response

`200` with `{ data: NoteView, meta }`, using the fields described in endpoint 2.

### Validation

`id` must be a UUID.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i 'http://localhost:3000/api/notes/8d60d9aa-3f0e-4bd3-9f1a-1234567890ab' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```json
{
  "data": {
    "id": "8d60d9aa-3f0e-4bd3-9f1a-1234567890ab",
    "title": "Frontend interview checklist",
    "content": "## Focus areas\n- React rendering",
    "excerpt": "Focus areas React rendering",
    "isPinned": true,
    "archived": false,
    "folderId": null,
    "folderName": null,
    "tags": [],
    "links": [],
    "createdLabel": "26 Nov 2026, 09:15",
    "updatedLabel": "26 Nov 2026, 09:15"
  },
  "meta": { "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31" }
}
```

---

## 4. Update a note

### Method and route

`PATCH /api/notes/{id}`

### Authentication

Required. Ownership and accessible workspace are checked before any write.

### Request body

Same object shape as endpoint 2. Every field is applied as submitted; omitted `tags` becomes an empty list, and omitted/null/empty `folderId` means unfiled.

```json
{
  "title": "Frontend interview checklist v2",
  "content": "## Focus areas\n- React rendering\n- Accessibility",
  "folderId": null,
  "tags": ["interview", "react"],
  "isPinned": false
}
```

### Response

`200` with `{ data: NoteView, meta }`.

### Validation

All shared note-field rules apply. `id` must be a UUID. `contentJson` is regenerated from `content` in the same transaction that replaces `note_tags` rows.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND` (note or folder), `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X PATCH 'http://localhost:3000/api/notes/8d60d9aa-3f0e-4bd3-9f1a-1234567890ab' \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{"title":"Frontend interview checklist v2","content":"## Focus areas\n- React rendering","tags":["interview"],"isPinned":false}'
```

### Example response

```json
{
  "data": {
    "id": "8d60d9aa-3f0e-4bd3-9f1a-1234567890ab",
    "title": "Frontend interview checklist v2",
    "content": "## Focus areas\n- React rendering",
    "excerpt": "Focus areas React rendering",
    "isPinned": false,
    "archived": false,
    "folderId": null,
    "folderName": null,
    "tags": [{ "id": "5d60d9aa-3f0e-4bd3-9f1a-1234567890ac", "name": "interview", "color": null }],
    "links": [],
    "createdLabel": "26 Nov 2026, 09:15",
    "updatedLabel": "26 Nov 2026, 11:05"
  },
  "meta": { "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31" }
}
```

---

## 5. Delete a note

### Method and route

`DELETE /api/notes/{id}`

### Authentication

Required. The note must be owned by the session user and in an accessible workspace.

### Request body

None.

### Response

`204 No Content`.

### Validation

`id` must be a UUID. Deletion is a soft delete: `deletedAt` is set and the note disappears from list/read queries. Tags and links are retained but inaccessible through this note.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`204`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X DELETE 'http://localhost:3000/api/notes/8d60d9aa-3f0e-4bd3-9f1a-1234567890ab' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```http
HTTP/1.1 204 No Content
```

---

## 6. Update pin or archive state

### Method and route

`PATCH /api/notes/{id}/state`

### Authentication

Required. Ownership and accessible workspace are checked before any write.

### Request body

At least one of `isPinned` or `archived`:

```json
{ "isPinned": true, "archived": false }
```

### Response

`200` with `{ data: NoteView, meta }`.

### Validation

`id` must be a UUID. A body with neither field yields `422 VALIDATION_ERROR`. Pinning does not unarchive; archiving does not unpin.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X PATCH 'http://localhost:3000/api/notes/8d60d9aa-3f0e-4bd3-9f1a-1234567890ab/state' \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{"isPinned":true}'
```

### Example response

```json
{
  "data": {
    "id": "8d60d9aa-3f0e-4bd3-9f1a-1234567890ab",
    "title": "Frontend interview checklist",
    "content": "## Focus areas\n- React rendering",
    "excerpt": "Focus areas React rendering",
    "isPinned": true,
    "archived": false,
    "folderId": null,
    "folderName": null,
    "tags": [],
    "links": [],
    "createdLabel": "26 Nov 2026, 09:15",
    "updatedLabel": "26 Nov 2026, 11:10"
  },
  "meta": { "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31" }
}
```

---

## 7. List link targets

### Method and route

`GET /api/notes/link-targets?type={targetType}`

### Authentication

Required. Only records owned by or accessible to the session user are returned. Curated roadmap tasks are global and filtered to the curated catalogue.

### Request body

None. Query parameter:

| Parameter | Type | Required |
|---|---|---|
| `type` | enum | Yes |

### Response

`200` with `{ data: LinkTargetList, meta }`.

| Field | Type | Description |
|---|---|---|
| `data.items[]` | array | Up to 50 eligible targets, newest first where applicable. |
| `data.items[].id` | string | Target UUID. |
| `data.items[].targetType` | enum | Requested type. |
| `data.items[].label` | string | Human-readable target label. |
| `data.items[].href` | string | In-app route to the target. |

### Validation

`type` must be one of the five P0 target types. Other enum values yield `422 VALIDATION_ERROR`.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `422`, `500`.

### Example request

```bash
curl -i 'http://localhost:3000/api/notes/link-targets?type=APPLICATION' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "b9e2f4f0-1f8d-4c0e-9f9b-1234567890ad",
        "targetType": "APPLICATION",
        "label": "Acme — Frontend Engineer",
        "href": "/applications/b9e2f4f0-1f8d-4c0e-9f9b-1234567890ad"
      }
    ]
  },
  "meta": { "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31" }
}
```

---

## 8. Add a link to a note

### Method and route

`POST /api/notes/{id}/links`

### Authentication

Required. The note must be owned by the session user. The target must be accessible for the selected type.

### Request body

```json
{
  "targetType": "APPLICATION",
  "targetId": "b9e2f4f0-1f8d-4c0e-9f9b-1234567890ad",
  "label": "Applied 20 Nov"
}
```

### Response

`201` with `{ data: NoteLinkView, meta }`.

| Field | Type | Description |
|---|---|---|
| `data.id` | string | Link UUID. |
| `data.noteId` | string | Owning note UUID. |
| `data.targetType` | enum | P0 target type. |
| `data.targetTypeLabel` | string | Human-readable type. |
| `data.targetId` | string | Target UUID. |
| `data.label` | string or null | Optional custom label. |
| `data.targetLabel` | string | Resolved target label, or `Linked record unavailable`. |
| `data.href` | string | In-app target route, or `#` if unresolved. |
| `data.createdLabel` | string | Formatted creation time. |

### Validation

`id` and `targetId` must be UUIDs. `targetType` must be a P0 type. The service rejects a target the user cannot access with `422 VALIDATION_ERROR` on `targetId`, and rejects a duplicate note/type/target tuple with `409 CONFLICT`.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND` (note), `CONFLICT`, `INTERNAL_ERROR`.

### Status codes

`201`, `401`, `403`, `404`, `409`, `422`, `500`.

### Example request

```bash
curl -i -X POST 'http://localhost:3000/api/notes/8d60d9aa-3f0e-4bd3-9f1a-1234567890ab/links' \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{"targetType":"APPLICATION","targetId":"b9e2f4f0-1f8d-4c0e-9f9b-1234567890ad","label":"Applied 20 Nov"}'
```

### Example response

```json
{
  "data": {
    "id": "c7d4e1a2-2b9c-4a1d-8f3e-1234567890ae",
    "noteId": "8d60d9aa-3f0e-4bd3-9f1a-1234567890ab",
    "targetType": "APPLICATION",
    "targetTypeLabel": "Application",
    "targetId": "b9e2f4f0-1f8d-4c0e-9f9b-1234567890ad",
    "label": "Applied 20 Nov",
    "targetLabel": "Acme — Frontend Engineer",
    "href": "/applications/b9e2f4f0-1f8d-4c0e-9f9b-1234567890ad",
    "createdLabel": "26 Nov 2026, 11:15"
  },
  "meta": { "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31" }
}
```

---

## 9. Remove a link from a note

### Method and route

`DELETE /api/notes/{id}/links/{linkId}`

### Authentication

Required. The link must belong to a note owned by the session user in an accessible workspace.

### Request body

None.

### Response

`204 No Content`.

### Validation

`id` and `linkId` must be UUIDs. Removing a link never changes the target record.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`204`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X DELETE 'http://localhost:3000/api/notes/8d60d9aa-3f0e-4bd3-9f1a-1234567890ab/links/c7d4e1a2-2b9c-4a1d-8f3e-1234567890ae' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```http
HTTP/1.1 204 No Content
```

---

## 10. List note folders

### Method and route

`GET /api/note-folders`

### Authentication

Required. Only folders owned by the session user in accessible workspaces are returned.

### Request body

None.

### Response

`200` with `{ data: NoteFolderList, meta }`.

| Field | Type | Description |
|---|---|---|
| `data.items[]` | array | Folders sorted by name. |
| `data.items[].id` | string | Folder UUID. |
| `data.items[].name` | string | Folder name. |
| `data.items[].noteCount` | number | Non-deleted, non-archived notes in the folder. |
| `data.items[].createdLabel` | string | Formatted creation time. |
| `data.items[].updatedLabel` | string | Formatted update time. |

### Validation

No query validation. P0 exposes only top-level folders.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `500`.

### Example request

```bash
curl -i 'http://localhost:3000/api/note-folders' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "d1e2f3a4-4b5c-4d6e-8f90-1234567890af",
        "name": "Interview prep",
        "noteCount": 3,
        "createdLabel": "26 Nov 2026, 08:00",
        "updatedLabel": "26 Nov 2026, 09:10"
      }
    ]
  },
  "meta": { "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31" }
}
```

---

## 11. Create a folder

### Method and route

`POST /api/note-folders`

### Authentication

Required. `tenantId` and `userId` are derived from the session.

### Request body

```json
{ "name": "Interview prep" }
```

### Response

`201` with `{ data: NoteFolderView, meta }`, using the fields from endpoint 10. `noteCount` is `0`.

### Validation

`name` is a required trimmed string of at most 255 characters. A duplicate top-level name for the same user in accessible tenants yields `409 CONFLICT`.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `CONFLICT`, `INTERNAL_ERROR`.

### Status codes

`201`, `401`, `403`, `409`, `422`, `500`.

### Example request

```bash
curl -i -X POST 'http://localhost:3000/api/note-folders' \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{"name":"Interview prep"}'
```

### Example response

```json
{
  "data": {
    "id": "d1e2f3a4-4b5c-4d6e-8f90-1234567890af",
    "name": "Interview prep",
    "noteCount": 0,
    "createdLabel": "26 Nov 2026, 08:00",
    "updatedLabel": "26 Nov 2026, 08:00"
  },
  "meta": { "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31" }
}
```

---

## 12. Rename a folder

### Method and route

`PATCH /api/note-folders/{id}`

### Authentication

Required. The folder must be owned by the session user and in an accessible workspace.

### Request body

```json
{ "name": "Interview preparation" }
```

### Response

`200` with `{ data: NoteFolderView, meta }` and the current active-note count.

### Validation

`id` must be a UUID. `name` follows the shared folder rule. Renaming to another top-level folder name owned by the same user yields `409 CONFLICT`.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `404`, `409`, `422`, `500`.

### Example request

```bash
curl -i -X PATCH 'http://localhost:3000/api/note-folders/d1e2f3a4-4b5c-4d6e-8f90-1234567890af' \
  -H 'Cookie: better-auth.session_token=...' \
  -H 'Content-Type: application/json' \
  -d '{"name":"Interview preparation"}'
```

### Example response

```json
{
  "data": {
    "id": "d1e2f3a4-4b5c-4d6e-8f90-1234567890af",
    "name": "Interview preparation",
    "noteCount": 3,
    "createdLabel": "26 Nov 2026, 08:00",
    "updatedLabel": "26 Nov 2026, 11:20"
  },
  "meta": { "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31" }
}
```

---

## 13. Delete a folder

### Method and route

`DELETE /api/note-folders/{id}`

### Authentication

Required. The folder must be owned by the session user and in an accessible workspace.

### Request body

None.

### Response

`204 No Content`.

### Validation

`id` must be a UUID. Deleting a folder sets `notes.folderId` to `NULL` through the database `ON DELETE SET NULL` relation; notes are not deleted.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### Status codes

`204`, `401`, `403`, `404`, `422`, `500`.

### Example request

```bash
curl -i -X DELETE 'http://localhost:3000/api/note-folders/d1e2f3a4-4b5c-4d6e-8f90-1234567890af' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```http
HTTP/1.1 204 No Content
```

---

## 14. List workspace tags

### Method and route

`GET /api/note-tags`

### Authentication

Required. Returns tags from accessible workspaces, including tags shared with application records.

### Request body

None.

### Response

`200` with `{ data: NoteTagList, meta }`.

| Field | Type | Description |
|---|---|---|
| `data.items[]` | array | Tags sorted by name. |
| `data.items[].id` | string | Tag UUID. |
| `data.items[].name` | string | Tag name. |
| `data.items[].color` | string or null | Optional colour. |
| `data.items[].noteCount` | number | Non-deleted notes using the tag. |

### Validation

No query validation. Tag creation happens only through note create/update; P0 does not expose standalone tag writes.

### Possible errors

`AUTH_REQUIRED`, `FORBIDDEN`, `INTERNAL_ERROR`.

### Status codes

`200`, `401`, `403`, `500`.

### Example request

```bash
curl -i 'http://localhost:3000/api/note-tags' \
  -H 'Cookie: better-auth.session_token=...'
```

### Example response

```json
{
  "data": {
    "items": [
      {
        "id": "5d60d9aa-3f0e-4bd3-9f1a-1234567890ac",
        "name": "interview",
        "color": null,
        "noteCount": 2
      }
    ]
  },
  "meta": { "requestId": "req_2f9c9b11-1e4a-4c50-9a21-1c9b5d7a4e31" }
}
```
