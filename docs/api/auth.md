# Authentication API contract

Version: `1.0` · Feature: Authentication · Base path: `/api/auth`

CareerOS uses Better Auth behind the catch-all route `src/app/api/auth/[...all]/route.ts`. All credential operations are cookie-based: a successful sign-up or sign-in sets a secure, HTTP-only session cookie. The response also returns the session token for protocol completeness, but browser clients must not store that token in local storage or send it manually.

The documented endpoints below are the only authentication endpoints used by the current UI. Email verification, password reset, MFA, and OAuth are intentionally not implemented yet.

## Conventions

- Content type: `application/json` or `application/x-www-form-urlencoded`.
- CSRF/origin check: sign-up and sign-in validate `Origin`/`Referer` against `BETTER_AUTH_URL`.
- Error body: `{ "message": string, "code"?: string }` for validation and business errors. Infrastructure failures currently return `500` with an empty body; clients fall back to a generic message.
- Rate limiting: Better Auth production defaults apply (100 requests per 10 seconds per key, in-memory for this feature). A limited request returns `429` with `X-Retry-After`.
- Session cookie: HTTP-only, `SameSite=Lax`, `Secure` in production.
- User status: Better Auth-created users receive `status: "ACTIVE"` because email verification is not enabled yet. The database column still defaults to `PENDING_VERIFICATION` for records created outside the auth flow.

---

## 1. Sign up with email and password

### Method and route

`POST /api/auth/sign-up/email`

### Authentication

None. The request must originate from the configured application origin.

### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string | Yes | 2–120 characters after trimming. |
| `email` | string | Yes | Valid email, max 320 characters; normalized to lowercase. |
| `password` | string | Yes | 12–128 characters. |
| `image` | string or null | No | Profile image URL. |
| `callbackURL` | string | No | Reserved for a future verification callback. |
| `rememberMe` | boolean | No | `false` creates a session that is not remembered. Defaults to `true`. |

### Validation

- Client: `signUpSchema` in `src/features/auth/schemas.ts` (React Hook Form + Zod).
- Server: Better Auth email/password rules configured in `src/lib/auth.ts`.
- `confirmPassword` is validated client-side only and is never sent to the API.

### Responses

| Status | Meaning |
|---|---|
| `200` | Account created; session created and cookie set because `autoSignIn` is enabled. |
| `400` | Invalid email, invalid password, password outside 12–128 characters, auth disabled, or trusted-origin failure. |
| `403` | Missing/invalid `Origin` or `Referer` header. |
| `422` | Email already registered or user creation failed. |
| `429` | Rate limit exceeded. |
| `500` | Unexpected server or database failure. |

### Possible errors

| Code | Status | Message |
|---|---|---|
| `INVALID_EMAIL` | 400 | Invalid email |
| `INVALID_PASSWORD` | 400 | Invalid password |
| `PASSWORD_TOO_SHORT` | 400 | Password too short |
| `PASSWORD_TOO_LONG` | 400 | Password too long |
| `EMAIL_PASSWORD_SIGN_UP_DISABLED` | 400 | Email and password sign up is not enabled |
| `INVALID_ORIGIN` | 403 | Invalid origin |
| `MISSING_OR_NULL_ORIGIN` | 403 | Missing or null Origin |
| `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` | 422 | User already exists. Use another email. |
| `FAILED_TO_CREATE_USER` | 422 | Failed to create user |
| — | 429 | Too many requests. Please try again later. |

### Example request

```bash
curl -i -X POST http://localhost:3000/api/auth/sign-up/email \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:3000" \
  --data '{
    "name": "Ravi Teja Putta",
    "email": "ravi@example.com",
    "password": "Correct-Horse-42"
  }'
```

### Example response

```http
HTTP/1.1 200 OK
Set-Cookie: better-auth.session_token=...; HttpOnly; SameSite=Lax; Path=/
```

```json
{
  "token": "3f6c...session-token...",
  "user": {
    "id": "9f1c1f3e-7a0d-4c5b-9f2a-6d3d9a0c1e11",
    "name": "Ravi Teja Putta",
    "email": "ravi@example.com",
    "emailVerified": false,
    "image": null,
    "platformRole": "USER",
    "status": "ACTIVE",
    "locale": "en",
    "timezone": "UTC",
    "createdAt": "2026-11-25T10:30:00.000Z",
    "updatedAt": "2026-11-25T10:30:00.000Z"
  }
}
```

---

## 2. Sign in with email and password

### Method and route

`POST /api/auth/sign-in/email`

### Authentication

None. The request must originate from the configured application origin.

### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `email` | string | Yes | Valid email; normalized to lowercase. |
| `password` | string | Yes | Non-empty and no longer than 128 characters. |
| `callbackURL` | string | No | When present, response sets `redirect: true` and returns the URL. |
| `rememberMe` | boolean | No | `false` creates a session that is not remembered. Defaults to `true`. |

### Validation

- Client: `signInSchema` in `src/features/auth/schemas.ts`.
- Server: Better Auth credential verification using the hashed password in the `credential` account.
- `requireEmailVerification` is currently `false`, so `emailVerified: false` does not block sign-in.

### Responses

| Status | Meaning |
|---|---|
| `200` | Credentials accepted; session created and cookie set. |
| `400` | Invalid email, over-long password, auth disabled, or trusted-origin failure. |
| `401` | Invalid email/password combination or session creation failed. |
| `403` | Email not verified (only if verification is enabled in a later feature) or trusted-origin failure. |
| `429` | Rate limit exceeded. |
| `500` | Unexpected server or database failure. |

### Possible errors

| Code | Status | Message |
|---|---|---|
| `INVALID_EMAIL` | 400 | Invalid email |
| `PASSWORD_TOO_LONG` | 400 | Password too long |
| `EMAIL_PASSWORD_DISABLED` | 400 | Email and password is not enabled |
| `INVALID_ORIGIN` | 403 | Invalid origin |
| `MISSING_OR_NULL_ORIGIN` | 403 | Missing or null Origin |
| `EMAIL_NOT_VERIFIED` | 403 | Email not verified |
| `INVALID_EMAIL_OR_PASSWORD` | 401 | Invalid email or password |
| `FAILED_TO_CREATE_SESSION` | 401 | Failed to create session |
| — | 429 | Too many requests. Please try again later. |

### Example request

```bash
curl -i -X POST http://localhost:3000/api/auth/sign-in/email \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:3000" \
  --data '{
    "email": "ravi@example.com",
    "password": "Correct-Horse-42",
    "rememberMe": true
  }'
```

### Example response

```http
HTTP/1.1 200 OK
Set-Cookie: better-auth.session_token=...; HttpOnly; SameSite=Lax; Path=/
```

```json
{
  "redirect": false,
  "token": "8ad2...session-token...",
  "url": null,
  "user": {
    "id": "9f1c1f3e-7a0d-4c5b-9f2a-6d3d9a0c1e11",
    "name": "Ravi Teja Putta",
    "email": "ravi@example.com",
    "emailVerified": false,
    "image": null,
    "platformRole": "USER",
    "status": "ACTIVE",
    "locale": "en",
    "timezone": "UTC",
    "createdAt": "2026-11-25T10:30:00.000Z",
    "updatedAt": "2026-11-25T10:30:00.000Z"
  }
}
```

---

## 3. Sign out

### Method and route

`POST /api/auth/sign-out`

### Authentication

Session cookie optional. The endpoint is idempotent and returns success even when no valid session exists.

### Request body

All fields are optional.

| Field | Type | Notes |
|---|---|---|
| `callbackURL` | string | Redirect target after logout. Not used by the current UI. |
| `disableRedirect` | boolean | Keep provider logout as a JSON response. |
| `state` | string | Provider logout state. Not used for credential-only accounts. |

### Validation

- No client-side schema; the UI calls `authClient.signOut()`.
- The current session token is read from the signed cookie and deleted from the database.

### Responses

| Status | Meaning |
|---|---|
| `200` | Session deleted and cookie cleared. |
| `429` | Rate limit exceeded. |
| `500` | Unexpected server failure. |

### Possible errors

| Code | Status | Message |
|---|---|---|
| — | 429 | Too many requests. Please try again later. |

### Example request

```bash
curl -i -X POST http://localhost:3000/api/auth/sign-out \
  -H "Origin: http://localhost:3000" \
  -H "Cookie: better-auth.session_token=..." \
  -H "Content-Type: application/json" \
  --data '{}'
```

### Example response

```http
HTTP/1.1 200 OK
Set-Cookie: better-auth.session_token=; Max-Age=0; HttpOnly; SameSite=Lax; Path=/
```

```json
{
  "success": true
}
```

---

## 4. Get current session

### Method and route

`GET /api/auth/get-session`

`POST` is rejected unless deferred session refresh is configured; the UI uses `GET`.

### Authentication

Session cookie required to return a session object. Without a valid cookie the endpoint returns `null` with `200`, not `401`.

### Request body

None. This endpoint takes no request body.

### Validation

- Query parameters are managed by the Better Auth client.
- Response is always `Cache-Control: no-store`.

### Responses

| Status | Meaning |
|---|---|
| `200` | `{ "session": ..., "user": ... }` when authenticated, otherwise `null`. |
| `405` | `POST` used without deferred session refresh enabled. |
| `429` | Rate limit exceeded. |
| `500` | Unexpected server or database failure. |

### Possible errors

| Code | Status | Message |
|---|---|---|
| `METHOD_NOT_ALLOWED_DEFER_SESSION_REQUIRED` | 405 | POST method requires deferSessionRefresh to be enabled in session config |
| — | 429 | Too many requests. Please try again later. |

### Example request

```bash
curl -i http://localhost:3000/api/auth/get-session \
  -H "Cookie: better-auth.session_token=..."
```

### Example response — authenticated

```json
{
  "session": {
    "id": "7d0b6f2a-3c1e-4a8b-9c5d-2e8f1a6b4d90",
    "token": "8ad2...session-token...",
    "userId": "9f1c1f3e-7a0d-4c5b-9f2a-6d3d9a0c1e11",
    "expiresAt": "2026-12-09T10:30:00.000Z",
    "ipAddress": "127.0.0.1",
    "userAgent": "Mozilla/5.0",
    "impersonatedByUserId": null,
    "createdAt": "2026-11-25T10:30:00.000Z",
    "updatedAt": "2026-11-25T10:30:00.000Z"
  },
  "user": {
    "id": "9f1c1f3e-7a0d-4c5b-9f2a-6d3d9a0c1e11",
    "name": "Ravi Teja Putta",
    "email": "ravi@example.com",
    "emailVerified": false,
    "image": null,
    "platformRole": "USER",
    "status": "ACTIVE",
    "locale": "en",
    "timezone": "UTC",
    "createdAt": "2026-11-25T10:30:00.000Z",
    "updatedAt": "2026-11-25T10:30:00.000Z"
  }
}
```

### Example response — unauthenticated

```json
null
```

---

## Server-side guard

Protected App Router routes do not call the HTTP API. `src/server/auth/session.ts` calls `auth.api.getSession({ headers })` directly and redirects unauthenticated visitors to `/sign-in`. The guard is cached per request with React `cache`.
