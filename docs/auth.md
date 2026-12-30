# Auth API

Authentication endpoints for the Portfolio Server.

This document covers registration, password login, email OTP login, password reset, and which API routes require a JWT. The shared request lifecycle is described in [nestjs-lifecycle.md](./nestjs-lifecycle.md).

Source of truth: the NestJS code under `server/src/modules/auth`, `server/src/guards`, and `server/src/decorators`.  
Postman collection: `server/docs/Portfolio Server.postman_collection.json`.

---

## Base URLs

| Environment | Base URL |
| --- | --- |
| Local | `http://localhost:4000/api/v1` |
| Production (Postman `baseUrl`) | `https://universal-portfolio-server.vercel.app/api/v1` |

All auth routes are mounted on `AuthController`:

```ts
@Public()
@Controller('api/v1/auth')
```

There is no `setGlobalPrefix()`. The `api/v1` prefix is part of the controller path. `@Public()` on the class makes its routes public, and `@Public(false)` on `GET /auth/me` makes that one route protected.

---

## Endpoints

| Method | Path | Purpose | Auth required |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Create a user with name, email, and password | No |
| `POST` | `/api/v1/auth/login` | Verify email and password, return a JWT | No |
| `GET` | `/api/v1/auth/me` | Return the authenticated user's `name` and `email` for a valid JWT | Yes |
| `POST` | `/api/v1/auth/otp/send` | Send a login OTP | Guest only |
| `POST` | `/api/v1/auth/otp/resend` | Send a new login OTP after the resend wait | Guest only |
| `POST` | `/api/v1/auth/otp/verify` | Verify a login OTP and return a JWT | Guest only |
| `POST` | `/api/v1/auth/forgot-password` | Email a reset OTP | No |
| `POST` | `/api/v1/auth/forgot-password/resend-otp` | Resend the reset OTP after the resend wait | No |
| `POST` | `/api/v1/auth/forgot-password/verify-otp` | Verify a reset OTP and email a password-change link | No |
| `POST` | `/api/v1/auth/forgot-password/reset` | Set a new password using the reset token | No |

---

## Common request headers

```http
Content-Type: application/json
Accept: application/json
```

Public routes do not require `Authorization`. Login OTP send, resend, and verify are guest-only: they work without a token, and a valid `Authorization: Bearer <accessToken>` returns `409 You are already signed in.` Invalid or expired tokens are ignored on those routes so a stale session cannot block sign-in. Protected routes require:

```http
Authorization: Bearer <accessToken>
```

The full protected-route list is in [Protected and public routes](#protected-and-public-routes). A missing token returns `401 Authentication required.` An invalid or expired token returns `401 Invalid or expired token.` Requesting the id of a record owned by another user returns that module's not-found response (`404`).

---

## Common response envelopes

Every JSON success response is wrapped by `SuccessResponseInterceptor`.

### Success

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Authentication successful.",
  "data": {
    "accessToken": "<jwt>"
  },
  "timeStamp": "2026-04-08T06:09:30.000Z",
  "path": "/api/v1/auth/login"
}
```

| Field | Type | Description |
| --- | --- | --- |
| `success` | `boolean` | Always `true` |
| `statusCode` | `number` | HTTP status used by NestJS |
| `message` | `string` | Human-readable result |
| `data` | `object` | Endpoint payload |
| `timeStamp` | `string` | ISO timestamp added by the interceptor |
| `path` | `string` | Request path, for example `/api/v1/auth/login` |

### Error

Every JSON error is formatted by `AllExceptionsFilter`.

```json
{
  "success": false,
  "statusCode": 401,
  "message": "Invalid email or password",
  "error": "Unauthorized",
  "timeStamp": "2026-04-08T06:09:35.000Z",
  "path": "/api/v1/auth/login"
}
```

| Field | Type | Description |
| --- | --- | --- |
| `success` | `boolean` | Always `false` |
| `statusCode` | `number` | HTTP status |
| `message` | `string \| string[]` | One message, or many validation messages |
| `error` | `string` | HTTP error name |
| `timeStamp` | `string` | ISO timestamp |
| `path` | `string` | Request path |
| `retryAfter` | `number` | Optional seconds to wait, included for OTP rate-limit errors |

If validation fails on more than one field, `message` is an array:

```json
{
  "success": false,
  "statusCode": 400,
  "message": [
    "email: email must be a valid email address",
    "password: password must be at least 8 characters long"
  ],
  "error": "Bad Request",
  "timeStamp": "2026-04-08T06:09:35.000Z",
  "path": "/api/v1/auth/login"
}
```

---

## Auth module map

| File | Role |
| --- | --- |
| `server/src/modules/auth/auth.module.ts` | Registers auth controllers, services, models, JWT, SQS module, and the global `JwtAuthGuard` through `APP_GUARD`. Exports nothing. |
| `server/src/modules/auth/auth.controller.ts` | Authentication routes, public by default through `@Public()` |
| `server/src/modules/auth/auth.service.ts` | Register, password login, JWT issue, and `/auth/me` |
| `server/src/modules/auth/otp.service.ts` | OTP login and password reset |
| `server/src/guards/jwt-auth.guard.ts` | Global guard that verifies `Authorization: Bearer` tokens, skips `@Public()` routes, and rejects valid tokens on `@GuestOnly()` routes |
| `server/src/decorators/current-user.decorator.ts` | `@CurrentUser()` reads the authenticated user attached by `JwtAuthGuard` |
| `server/src/decorators/public.decorator.ts` | Exports `IS_PUBLIC_KEY` and `Public(isPublic = true)` |
| `server/src/decorators/guest-only.decorator.ts` | Exports `IS_GUEST_ONLY_KEY` and `GuestOnly()` |
| `server/src/modules/auth/notification.service.ts` | Renders and queues authentication emails |
| `server/src/modules/auth/template/` | Portfolio Admin email templates |
| `server/src/modules/auth/common/auth.dto.ts` | Request validation |
| `server/src/modules/auth/common/auth.exceptions.ts` | Authentication exceptions |
| `server/src/modules/user/common/user.exceptions.ts` | `UserEmailAlreadyExistsException` (`400`) |
| `server/src/utils/auth.ts` | Email normalization, password hashing and verification, OTP and reset-token hashing, and hash comparison |
| `server/src/schema/user.schema.ts` | User document, unique email, hidden `password_hash` |
| `server/src/schema/auth-otp.schema.ts` | OTP and reset-token storage |
| `server/src/services/aws/sqs/` | Publishes email messages to AWS SQS |

---

## POST `/api/v1/auth/register`

Creates a user and returns an empty `data` object.

### Request

```http
POST /api/v1/auth/register
Content-Type: application/json
Accept: application/json
```

```json
{
  "name": "Ashu Goyal",
  "email": "ashu@example.com",
  "password": "strongPass123"
}
```

### Body fields

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `name` | `string` | Yes | Non-empty string |
| `email` | `string` | Yes | Valid email |
| `password` | `string` | Yes | String, minimum 8 characters |

Unknown fields such as `role` are rejected because `forbidNonWhitelisted` is enabled.

### Success response

HTTP `200 OK`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "User registered successfully.",
  "data": {},
  "timeStamp": "2026-04-08T06:09:00.000Z",
  "path": "/api/v1/auth/register"
}
```

Register uses `@HttpCode(HttpStatus.OK)`, so it returns `200` instead of the NestJS `POST` default of `201`.

### Error responses

#### Validation failed — `400`

Example request with a short password:

```json
{
  "name": "Ashu Goyal",
  "email": "ashu@example.com",
  "password": "short"
}
```

```json
{
  "success": false,
  "statusCode": 400,
  "message": "password: password must be at least 8 characters long",
  "error": "Bad Request",
  "timeStamp": "2026-04-08T06:09:05.000Z",
  "path": "/api/v1/auth/register"
}
```

#### Email already exists — `400`

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Email already exists",
  "error": "Bad Request",
  "timeStamp": "2026-04-08T06:09:05.000Z",
  "path": "/api/v1/auth/register"
}
```

The Postman example named `Auth register request is invalid` currently stores this duplicate-email body. That case is a business rule failure, not a DTO validation failure.

#### Unexpected server error — `500`

```json
{
  "success": false,
  "statusCode": 500,
  "message": "Failed to register user: <error message>",
  "error": "Internal Server Error",
  "timeStamp": "2026-04-08T06:09:05.000Z",
  "path": "/api/v1/auth/register"
}
```

### Register flow

1. The server normalizes the email by trimming whitespace and converting it to lowercase.
2. If a user already exists with that email, the server throws `UserEmailAlreadyExistsException`.
3. Otherwise, it hashes the password with bcrypt, creates the user, and returns an empty `data` object.

Stored user fields from this endpoint:

- `name`
- `email` (normalized)
- `password_hash` (bcrypt hash, `select: false`)

---

## POST `/api/v1/auth/login`

Verifies credentials and returns a JWT.



### Request

```http
POST /api/v1/auth/login
Content-Type: application/json
Accept: application/json
```

```json
{
  "email": "ashu@example.com",
  "password": "strongPass123"
}
```

curl:

```bash
curl -X POST "http://localhost:4000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "email": "ashu@example.com",
    "password": "strongPass123"
  }'
```

### Body fields

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `email` | `string` | Yes | Valid email |
| `password` | `string` | Yes | String, minimum 8 characters |

Login does not accept `name`. Sending extra fields returns `400`.

### Success response

HTTP `200 OK`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Authentication successful.",
  "data": {
    "accessToken": "<jwt>"
  },
  "timeStamp": "2026-04-08T06:09:30.000Z",
  "path": "/api/v1/auth/login"
}
```

Send `accessToken` as `Authorization: Bearer <accessToken>` on later protected requests. The user id is carried only in the JWT `sub` claim, and the server reads it from there. The frontend stores only the access token.

### Error responses

#### Missing email — `400`

```json
{
  "email": "",
  "password": "strongPass123"
}
```

```json
{
  "success": false,
  "statusCode": 400,
  "message": "email: email is required",
  "error": "Bad Request",
  "timeStamp": "2026-04-08T06:09:35.000Z",
  "path": "/api/v1/auth/login"
}
```

#### Invalid email format — `400`

```json
{
  "email": "not-an-email",
  "password": "strongPass123"
}
```

```json
{
  "success": false,
  "statusCode": 400,
  "message": "email: email must be a valid email address",
  "error": "Bad Request",
  "timeStamp": "2026-04-08T06:09:35.000Z",
  "path": "/api/v1/auth/login"
}
```

#### Short password — `400`

```json
{
  "email": "ashu@example.com",
  "password": "short"
}
```

```json
{
  "success": false,
  "statusCode": 400,
  "message": "password: password must be at least 8 characters long",
  "error": "Bad Request",
  "timeStamp": "2026-04-08T06:09:35.000Z",
  "path": "/api/v1/auth/login"
}
```

#### Unknown field — `400`

```json
{
  "email": "ashu@example.com",
  "password": "strongPass123",
  "rememberMe": true
}
```

```json
{
  "success": false,
  "statusCode": 400,
  "message": "property rememberMe should not exist",
  "error": "Bad Request",
  "timeStamp": "2026-04-08T06:09:35.000Z",
  "path": "/api/v1/auth/login"
}
```

The Postman login example named `Validation error` currently stores a copied user-route payload (`name: name must be a string` and path `/api/v1/user`). Replace it with a real login validation body.

#### Invalid credentials — `401`

Returned when:

- no user exists for the normalized email
- the user has no `password_hash`
- the password does not match the stored hash

```json
{
  "success": false,
  "statusCode": 401,
  "message": "Invalid email or password",
  "error": "Unauthorized",
  "timeStamp": "2026-04-08T06:09:35.000Z",
  "path": "/api/v1/auth/login"
}
```

The API uses one message for both unknown email and wrong password.

#### Unexpected server error — `500`

```json
{
  "success": false,
  "statusCode": 500,
  "message": "Failed to authenticate user: <error message>",
  "error": "Internal Server Error",
  "timeStamp": "2026-04-08T06:09:35.000Z",
  "path": "/api/v1/auth/login"
}
```

---

## GET `/api/v1/auth/me`

Returns the `name` and `email` of the signed-in user for a valid JWT. `@Public(false)` overrides the class-level `@Public()` on `AuthController`.

```http
GET /api/v1/auth/me
Authorization: Bearer <accessToken>
Accept: application/json
```

Success `data`:

```json
{
  "name": "Ashu Goyal",
  "email": "ashu@example.com"
}
```

Missing, invalid, or expired tokens return `401`.

---

## Protected and public routes

`AuthModule` registers `JwtAuthGuard` globally through `APP_GUARD`, so every route requires `Authorization: Bearer <accessToken>` by default. Controllers do not declare `@UseGuards(JwtAuthGuard)`, and feature modules do not import `AuthModule`.

`JwtAuthGuard` uses `Reflector` to read the `IS_PUBLIC_KEY` metadata set by `@Public()` and skips authentication on public routes. A handler-level value overrides a class-level one, which is how `@Public(false)` protects `GET /auth/me`.

### Ownership

Handlers read the authenticated user with `@CurrentUser()` and pass `user.userId` to their services. Clients do not send a user id in the path or body.

- `POST /api/v1/achievement` and `POST /api/v1/experience` no longer accept `user_id` in the body. Sending it returns `400`.
- Stored records still contain `user_id`, set by the server from the token.
- Accessing another user's record id returns that module's not-found response (`404`).
- `GET /api/v1/user` and `GET /api/v1/user/search` have been removed.

```http
GET /api/v1/achievement
Authorization: Bearer <accessToken>
Accept: application/json
```

### Protected

| Method | Path |
| --- | --- |
| `GET` | `/api/v1/auth/me` |
| `GET` | `/` |
| `POST` | `/api/v1/cloudinary/signed-uploads` |
| `POST` | `/api/v1/contact-us` |
| `GET` | `/api/v1/analytics/profile-data` |
| `GET` | `/api/v1/analytics/insights` |
| `GET` | `/api/v1/analytics/recent-data` |
| `POST` | `/api/v1/achievement` |
| `GET` | `/api/v1/achievement` |
| `GET` | `/api/v1/achievement/search` |
| `GET` | `/api/v1/achievement/:id` |
| `PATCH` | `/api/v1/achievement/:id` |
| `DELETE` | `/api/v1/achievement/:id` |
| `POST` | `/api/v1/blog` |
| `GET` | `/api/v1/blog` |
| `GET` | `/api/v1/blog/search` |
| `GET` | `/api/v1/blog/:id` |
| `PATCH` | `/api/v1/blog/:id` |
| `DELETE` | `/api/v1/blog/:id` |
| `POST` | `/api/v1/experience` |
| `GET` | `/api/v1/experience` |
| `GET` | `/api/v1/experience/search` |
| `GET` | `/api/v1/experience/:id` |
| `PATCH` | `/api/v1/experience/:id` |
| `DELETE` | `/api/v1/experience/:id` |
| `POST` | `/api/v1/project` |
| `GET` | `/api/v1/project` |
| `GET` | `/api/v1/project/search` |
| `GET` | `/api/v1/project/:id` |
| `PATCH` | `/api/v1/project/:id` |
| `DELETE` | `/api/v1/project/:id` |
| `POST` | `/api/v1/testimonial` |
| `GET` | `/api/v1/testimonial` |
| `GET` | `/api/v1/testimonial/search` |
| `GET` | `/api/v1/testimonial/:id` |
| `PATCH` | `/api/v1/testimonial/:id` |
| `DELETE` | `/api/v1/testimonial/:id` |
| `GET` | `/api/v1/user/me` |
| `PATCH` | `/api/v1/user/me` |
| `DELETE` | `/api/v1/user/me` |
| `GET` | `/api/v1/user/me/download-resume` |
| `GET` | `/api/v1/user/me/contributions` |
| `GET` | `/api/v1/skills` |
| `GET` | `/api/v1/skills/search` |
| `GET` | `/api/v1/skills/:id` |
| `POST` | `/api/v1/skills` |
| `PATCH` | `/api/v1/skills/:id` |
| `DELETE` | `/api/v1/skills/:id` |

### Cloudinary upload folders

The `folder` field of `POST /api/v1/cloudinary/signed-uploads` must be one of the values below. Any other value returns `400`. The server builds the actual Cloudinary path.

| `folder` | Cloudinary path |
| --- | --- |
| `skills` | `portfolio/skills` |
| `experience` | `portfolio/<userId>/experience` |
| `testimonials` | `portfolio/<userId>/testimonials` |
| `achievements/images` | `portfolio/<userId>/achievements/images` |
| `achievements/certificates` | `portfolio/<userId>/achievements/certificates` |
| `blogs/images` | `portfolio/<userId>/blogs/images` |
| `projects/images` | `portfolio/<userId>/projects/images` |
| `avatars` | `portfolio/<userId>/avatars` |
| `about` | `portfolio/<userId>/about` |
| `resumes` | `portfolio/<userId>/resumes` |

### Public

| Method | Path |
| --- | --- |
| `POST` | `/api/v1/auth/register` |
| `POST` | `/api/v1/auth/login` |
| `POST` | `/api/v1/auth/forgot-password` |
| `POST` | `/api/v1/auth/forgot-password/resend-otp` |
| `POST` | `/api/v1/auth/forgot-password/verify-otp` |
| `POST` | `/api/v1/auth/forgot-password/reset` |

### Guest only

These login OTP routes use `@GuestOnly()` and work without a token. `JwtAuthGuard` checks `@GuestOnly()` before `@Public()`. A valid `Authorization: Bearer <accessToken>` returns `409 You are already signed in.` An invalid or expired token is ignored.

| Method | Path |
| --- | --- |
| `POST` | `/api/v1/auth/otp/send` |
| `POST` | `/api/v1/auth/otp/resend` |
| `POST` | `/api/v1/auth/otp/verify` |

---

## OTP login and password reset

The OTP endpoints below return HTTP `200` on success. The examples show the `data` field of the standard success envelope. Send OTPs as strings so that leading zeroes are preserved.

### POST `/api/v1/auth/otp/send`

Sends a login OTP. Call this again, or `/api/v1/auth/otp/resend`, to request another code after the 30-second wait. A new OTP invalidates the previous login OTP for that email. A valid JWT returns `409`.

```json
{
  "email": "ashu@example.com"
}
```

```json
{
  "success": true,
  "statusCode": 200,
  "message": "If that account exists, a code was sent.",
  "data": {
    "expiresIn": 300,
    "retryAfter": 30
  },
  "timeStamp": "2026-04-08T06:09:30.000Z",
  "path": "/api/v1/auth/otp/send"
}
```

`expiresIn` and `retryAfter` are in seconds. The response is the same for registered and unregistered email addresses. A new OTP invalidates the previous OTP for the same flow.

### POST `/api/v1/auth/otp/resend`

Request: `{ "email": "ashu@example.com" }`.

Sends a new login OTP. This is the same flow as `/otp/send`, including the 30-second wait. The response has the same structure and generic message as the initial send endpoint. A valid JWT returns `409`.

### POST `/api/v1/auth/otp/verify`

```json
{
  "email": "ashu@example.com",
  "otp": "123456"
}
```

Success `data`:

```json
{
  "accessToken": "<jwt>"
}
```

The OTP is consumed and cannot be used again. A login OTP cannot be used to reset a password. A valid JWT returns `409`.

### POST `/api/v1/auth/forgot-password`

Request: `{ "email": "ashu@example.com" }`.

If the account exists, the server emails a 6-digit OTP only. No reset token or password-change link is created at this step.

The response has the same structure and generic message as the login OTP send endpoint. Requesting a new reset OTP invalidates any previous reset OTP and any outstanding reset token.

### POST `/api/v1/auth/forgot-password/resend-otp`

Request: `{ "email": "ashu@example.com" }`.

Sends a new reset OTP. This is the same flow as `/forgot-password`, including the 30-second wait. The response has the same structure and generic message.

### POST `/api/v1/auth/forgot-password/verify-otp`

```json
{
  "email": "ashu@example.com",
  "otp": "123456"
}
```

If the OTP is valid, the server creates a reset token and emails a password-change link:

```text
<CLIENT_URL>/reset-password?token=<resetToken>
```

The reset token is not returned in the API response. Success `data`:

```json
{
  "expiresIn": 900
}
```

`expiresIn` is the reset-link lifetime in seconds. The OTP is consumed after the link is queued.

### POST `/api/v1/auth/forgot-password/reset`

```json
{
  "resetToken": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  "password": "newPassword123",
  "confirmPassword": "newPassword123"
}
```

The reset token comes from the password-change email sent after OTP verification. Both password fields must match and contain 8 to 128 characters. The reset token is single-use. The server stores the new password hash, deletes outstanding OTP records for that email, and queues a password-changed email. Success `data` is `{}`. The user can then log in with the new password.

### OTP and JWT configuration

Login and password reset keep separate OTP records for each normalized email and purpose. Missing values use the defaults below. Restart the server after changing them.

| Environment variable | Default | Meaning |
| --- | --- | --- |
| `JWT_SECRET` | falls back to `ENCRYPTION_SECRET` in development | Secret used to sign access tokens |
| `JWT_EXPIRES_IN` | `7d` | Access token lifetime |
| `RESEND_COOLDOWN_SECOND` | `30` | Minimum seconds between OTP emails |
| `OTP_ATTEMPTS` | `5` | Incorrect entries allowed before that OTP is invalidated |
| `OTP_EXPIRATION_MINUTES` | `5` | OTP lifetime |
| `RESET_TOKEN_EXPIRATION_MINUTES` | `15` | Reset token and email-link lifetime |

`JWT_SECRET` is required in production. After 5 incorrect OTP entries, that code is invalidated and the user must request a new one.

### OTP errors

| HTTP | Cause |
| --- | --- |
| `400` | Invalid request body or mismatched password confirmation |
| `401` | Incorrect, expired, invalidated, or already used OTP; invalid or expired reset token; missing or invalid JWT |
| `409` | Login OTP send, resend, or verify was called with a valid JWT |
| `429` | OTP requested again before the resend wait ended |
| `500` | Unexpected storage or processing error |
| `503` | SQS is missing, or the OTP email could not be queued |

Example `429`:

```json
{
  "success": false,
  "statusCode": 429,
  "message": "Please wait before requesting another OTP.",
  "error": "Too Many Requests",
  "timeStamp": "2026-04-08T06:09:30.000Z",
  "path": "/api/v1/auth/otp/send",
  "retryAfter": 30
}
```

### MongoDB OTP storage

The `auth-otps` collection stores one document per normalized email and purpose (`login` or `reset`), enforced by a unique index.

- OTPs are cryptographically random 6-digit codes stored as bcrypt hashes.
- Reset tokens are random 32-byte values stored as SHA-256 hashes.
- The same document stores failed attempts and the last send time.
- A TTL index on `lastSentAt` removes documents after 24 hours. The server also checks OTP and reset-token expiry on each request.

### Email notifications

`NotificationService` renders Portfolio Admin templates and publishes them through `SqsService` to the existing LinkLab SQS queue. The LinkLab Lambda delivers the rendered HTML.

| Email | Template | SQS type |
| --- | --- | --- |
| Login OTP | `src/modules/auth/template/login-otp.template.ts` | `VERIFY_EMAIL` |
| Forgot-password OTP | `src/modules/auth/template/forgot-password-otp.template.ts` | `FORGOT_PASSWORD` |
| Password-reset link | `src/modules/auth/template/reset-password-link.template.ts` | `FORGOT_PASSWORD` |
| Password changed | `src/modules/auth/template/password-changed.template.ts` | `RESET_PASSWORD` |

| Environment variable | Purpose |
| --- | --- |
| `AWS_REGION` | Region of the SQS email queue |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Optional explicit credentials; when absent, the AWS default credential chain is used |
| `AWS_SQS_EMAIL_QUEUE_URL` | Queue consumed by the LinkLab email Lambda |
| `SUPPORT_EMAIL` | Optional support address displayed in emails |

If an OTP email cannot be queued, that OTP record is deleted and the API returns `503`. If the password-reset link email cannot be queued after a valid OTP, the reset token is cleared, the OTP remains usable, and the API returns `503`. If the password-changed email cannot be queued, the password remains changed.

---

## Login example through the NestJS lifecycle

This is the single example of an auth route passing through the [shared NestJS lifecycle](./nestjs-lifecycle.md).

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "Ashu@Example.com",
  "password": "strongPass123"
}
```

1. CORS handles the request, and `RequestContextMiddleware` records the start time and client IP.
2. The global `JwtAuthGuard` finds `@Public()` on `AuthController` and lets the request through.
3. `LoggingInterceptor` records the incoming request. `SuccessResponseInterceptor` waits for the result.
4. `ValidationPipe` validates the body against `AuthLoginDto` in `src/modules/auth/common/auth.dto.ts`.
5. `AuthController.login()` passes the DTO to `AuthService.login()`.
6. `AuthService` finds the user by normalized email and explicitly selects `password_hash`.
7. The service verifies the password with bcrypt, signs a JWT with the user id in `sub`, and returns `{ success: true, data: { accessToken }, message: "Authentication successful." }`.
8. `SuccessResponseInterceptor` adds the response metadata, and `LoggingInterceptor` records the successful response.

If validation fails, the controller is skipped and `AllExceptionsFilter` returns `400`. If the email or password is incorrect, `AuthService` throws `InvalidCredentialsException`, `handleError()` rethrows it, and the filter returns `401`.

After login, clients should store `accessToken` and send it as `Authorization: Bearer <accessToken>` on every protected route.

---

## Password and email rules

| Concern | Behavior |
| --- | --- |
| Email storage | Trimmed and lowercased before lookup or insert |
| Password hashing | bcrypt, 10 salt rounds; uses the first 72 bytes of the password |
| Stored format | bcrypt hash containing the salt and cost factor |
| Password compare | `bcrypt.compare` |
| Hash exposure | `password_hash` is `select: false` and stripped from `toJSON` / `toObject` |
| Minimum password length | 8 characters, enforced by DTO validation |

Register writes the hash. Login reads it with `.select('+password_hash')`. Password reset replaces it with a new hash.

---

## Status code summary

The OTP and password-reset endpoints return `200` on success. Their errors are listed under [OTP errors](#otp-errors).

| Endpoint | Case | HTTP | `success` | Message |
| --- | --- | --- | --- | --- |
| Register | Created | `200` | `true` | `User registered successfully.` |
| Register | Invalid body | `400` | `false` | DTO validation message |
| Register | Duplicate email | `400` | `false` | `Email already exists` |
| Register | Unexpected failure | `500` | `false` | `Failed to register user: ...` |
| Login | Credentials accepted | `200` | `true` | `Authentication successful.` |
| Login | Invalid body | `400` | `false` | DTO validation message |
| Login | Unknown email or wrong password | `401` | `false` | `Invalid email or password` |
| Login | Unexpected failure | `500` | `false` | `Failed to authenticate user: ...` |
| Me | Valid JWT | `200` | `true` | `Authenticated user fetched successfully.` |
| Me | Missing or invalid JWT | `401` | `false` | `Authentication required.` or `Invalid or expired token.` |
| Protected route | Missing JWT | `401` | `false` | `Authentication required.` |
| Protected route | Invalid or expired JWT | `401` | `false` | `Invalid or expired token.` |
| Record route (`/:id`) | Record belongs to another user | `404` | `false` | The module's not-found message |

---

## Current auth behavior

1. Register, password login, and password reset are public. Login OTP routes are guest-only.
2. Every other route requires `Authorization: Bearer <accessToken>`, enforced by the global `JwtAuthGuard`.
3. A successful password or OTP login returns only `accessToken`. The user id stays in the JWT `sub` claim.
4. `GET /auth/me` returns `name` and `email`.
5. Achievement, blog, experience, project, testimonial, analytics, and `/user/me` routes act on the authenticated user's data.
6. Cloudinary signed uploads accept only the allowed folders and scope per-user uploads to the authenticated user.
7. `password_hash` never appears in API responses.
8. The frontend stores only the access token and does not keep a `userId` cookie.
