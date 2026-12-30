# Achievement API

Endpoints for creating, reading, searching, updating, and deleting the signed-in user's achievements. Each achievement records a title, a competition, a date, and a finishing position, with optional images and a certificate.

Source of truth: the NestJS code under `server/src/modules/achievement` and `server/src/schema/achievement.schema.ts`.

---

## Overview

All routes are mounted on `AchievementController` at `api/v1/achievement`. Every route requires a JWT and acts only on the authenticated user's achievements.

Shared details: [Base URLs](./auth.md#base-urls), [Common request headers](./auth.md#common-request-headers), [Common response envelopes](./auth.md#common-response-envelopes), [Ownership](./auth.md#ownership), and [nestjs-lifecycle.md](./nestjs-lifecycle.md).

---

## Endpoints

| Method | Path | Purpose | Auth required |
| --- | --- | --- | --- |
| `POST` | `/api/v1/achievement` | Create an achievement | Yes |
| `GET` | `/api/v1/achievement` | List the user's achievements | Yes |
| `GET` | `/api/v1/achievement/search` | Search the user's achievements | Yes |
| `GET` | `/api/v1/achievement/:id` | Get one achievement | Yes |
| `PATCH` | `/api/v1/achievement/:id` | Update an achievement | Yes |
| `DELETE` | `/api/v1/achievement/:id` | Delete an achievement | Yes |

---

## Module map

| File | Role |
| --- | --- |
| `server/src/modules/achievement/achievement.module.ts` | Registers the controller, service, and `Achievement` and `User` models. Exports `AchievementService`. |
| `server/src/modules/achievement/achievement.controller.ts` | Routes; passes the authenticated user's id to the service |
| `server/src/modules/achievement/achievement.service.ts` | User check, duplicate check, queries, and writes |
| `server/src/modules/achievement/common/achievement.dto.ts` | Validation for bodies, search query, `:id`, and asset values |
| `server/src/modules/achievement/common/achievement.enum.ts` | `PositionEnum` |
| `server/src/modules/achievement/common/achievement.exceptions.ts` | Achievement exceptions |
| `server/src/modules/achievement/common/achivement.interface.ts` | `CreateAchievement` and `UpdateAchievement` types |
| `server/src/schema/achievement.schema.ts` | Achievement document |
| `server/src/schema/image-asset.schema.ts` | `ImageAsset` type used for images and certificates |
| `server/src/schema/user.schema.ts` | User document, read to confirm the owner exists |
| `server/src/decorators/current-user.decorator.ts` | `@CurrentUser()` reads the authenticated user |
| `server/src/utils/error-handler.ts` | Rethrows HTTP exceptions and wraps other errors as `500` |

---

## Data model

Collection: `achievements`.

| Field | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `_id` | `ObjectId` | Yes | Generated | |
| `user_id` | `ObjectId` | Yes | | Owner, references `User`. Set by the server. Declared with `Types.ObjectId`, which Mongoose registers as `Mixed`. |
| `achievement_date` | `Date` | Yes | | |
| `title` | `string` | Yes | | |
| `position` | `string` | Yes | | `PositionEnum` value |
| `description` | `string` | No | | |
| `competition_name` | `string` | Yes | | |
| `images` | `Mixed[]` | No | `[]` | Each item is a URL string or an asset object |
| `certificate_url` | `Mixed` | No | | URL string or asset object |
| `createdAt` | `Date` | Yes | Generated | |
| `updatedAt` | `Date` | Yes | Generated | |
| `__v` | `number` | Yes | `0` | Mongoose version key |

### Enums

`PositionEnum`: `1st`, `2nd`, `3rd`, `4th`, `5th`, `top 10`, `top 20`, `top 50`, `top 100`, `participant`, `winner`.

### Indexes

| Index | Unique |
| --- | --- |
| `_id` | Yes |
| `user_id` (ascending) | No |

---

## POST `/api/v1/achievement`

### Request

```http
POST /api/v1/achievement
Authorization: Bearer <accessToken>
Content-Type: application/json
Accept: application/json
```

```json
{
  "achievement_date": "2026-03-15",
  "title": "Best Developer Tool",
  "position": "1st",
  "competition_name": "Spring Hackathon",
  "description": "Built a log viewer in 24 hours.",
  "images": ["https://example.com/images/team.jpg"],
  "certificate_url": {
    "publicId": "portfolio/507f1f77bcf86cd799439011/achievements/certificates/cert1",
    "secureUrl": "https://example.com/certificates/cert1.pdf",
    "format": "pdf",
    "resourceType": "image"
  }
}
```

### Body fields

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `achievement_date` | `string` | Yes | ISO 8601 date string |
| `title` | `string` | Yes | Non-empty string |
| `position` | `string` | Yes | One `PositionEnum` value |
| `competition_name` | `string` | Yes | Non-empty string |
| `description` | `string` | No | String |
| `images` | `array` | No | Each item is a URL string or an asset object |
| `certificate_url` | `string \| object` | No | URL string or asset object |

Unknown fields, including `user_id`, return `400`.

Asset object fields:

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `publicId` | `string` | Yes | Non-blank string |
| `secureUrl` | `string` | Yes | Valid URL |
| `width`, `height`, `bytes` | `integer` | No | Minimum `0` |
| `format`, `originalFilename` | `string` | No | String |
| `resourceType` | `string` | No | `image`, `raw`, `video`, or `auto` |

To upload a file first, request a signed upload from `POST /api/v1/cloudinary/signed-uploads` with the folder `achievements/images` or `achievements/certificates`.

### Success response

HTTP `201 Created`

```json
{
  "success": true,
  "data": {
    "user_id": "507f1f77bcf86cd799439011",
    "achievement_date": "2026-03-15T00:00:00.000Z",
    "title": "Best Developer Tool",
    "position": "1st",
    "description": "Built a log viewer in 24 hours.",
    "competition_name": "Spring Hackathon",
    "images": ["https://example.com/images/team.jpg"],
    "certificate_url": {
      "publicId": "portfolio/507f1f77bcf86cd799439011/achievements/certificates/cert1",
      "secureUrl": "https://example.com/certificates/cert1.pdf",
      "format": "pdf",
      "resourceType": "image"
    },
    "_id": "65f1a2b3c4d5e6f708192a3b",
    "createdAt": "2026-04-08T06:09:00.000Z",
    "updatedAt": "2026-04-08T06:09:00.000Z",
    "__v": 0
  },
  "message": "Achievement created successfully.",
  "statusCode": 201,
  "timeStamp": "2026-04-08T06:09:00.000Z",
  "path": "/api/v1/achievement"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | DTO validation message, such as `title should not be empty` | A field is missing or invalid |
| `400` | `images: images must be a valid URL string or a valid cloudinary asset object` | An `images` item is invalid. `certificate_url` uses the same wording. |
| `400` | `property <field> should not exist` | Unknown body field |
| `400` | `Invalid user_id` | The token's user id is not a valid ObjectId |
| `400` | `User not found` | The token's user no longer exists |
| `400` | `Achievement already exists` | The user already has an achievement with the same `title`, `competition_name`, and `achievement_date` |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `500` | `Failed to create achievement: <error message>` | Database or other unexpected failure |

---

## GET `/api/v1/achievement`

### Request

```http
GET /api/v1/achievement
Authorization: Bearer <accessToken>
Accept: application/json
```

### Success response

HTTP `200 OK`. Returns every achievement of the user, newest `achievement_date` first, or `[]` if there are none.

```json
{
  "success": true,
  "data": [
    {
      "_id": "65f1a2b3c4d5e6f708192a3b",
      "user_id": "507f1f77bcf86cd799439011",
      "achievement_date": "2026-03-15T00:00:00.000Z",
      "title": "Best Developer Tool",
      "position": "1st",
      "competition_name": "Spring Hackathon",
      "images": [],
      "createdAt": "2026-04-08T06:09:00.000Z",
      "updatedAt": "2026-04-08T06:09:00.000Z",
      "__v": 0
    }
  ],
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:10:00.000Z",
  "path": "/api/v1/achievement"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `Invalid user_id` | The token's user id is not a valid ObjectId |
| `400` | `User not found` | The token's user no longer exists |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `500` | `Failed to fetch achievements: <error message>` | Database or other unexpected failure |

---

## GET `/api/v1/achievement/search`

### Request

```http
GET /api/v1/achievement/search?title=developer&position=1st
Authorization: Bearer <accessToken>
Accept: application/json
```

### Query parameters

At least one parameter is required. Multiple parameters are combined with AND.

| Parameter | Type | Required | Rules |
| --- | --- | --- | --- |
| `title` | `string` | No | Case-insensitive substring match |
| `competition_name` | `string` | No | Case-insensitive substring match |
| `position` | `string` | No | Exact `PositionEnum` value. URL-encode spaces, for example `top%2010`. |

### Success response

HTTP `200 OK`. Returns matching achievements, newest `achievement_date` first, or `[]` if none match.

```json
{
  "success": true,
  "data": [
    {
      "_id": "65f1a2b3c4d5e6f708192a3b",
      "user_id": "507f1f77bcf86cd799439011",
      "achievement_date": "2026-03-15T00:00:00.000Z",
      "title": "Best Developer Tool",
      "position": "1st",
      "competition_name": "Spring Hackathon",
      "images": [],
      "createdAt": "2026-04-08T06:09:00.000Z",
      "updatedAt": "2026-04-08T06:09:00.000Z",
      "__v": 0
    }
  ],
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:10:00.000Z",
  "path": "/api/v1/achievement/search?title=developer&position=1st"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `At least one of title, competition_name, or position query parameter is required` | No parameter is given, or the text parameters are blank |
| `400` | `position must be one of the following values: 1st, 2nd, 3rd, 4th, 5th, top 10, top 20, top 50, top 100, participant, winner` | `position` is empty or not an enum value |
| `400` | `title must be a string` | A text parameter is repeated. `competition_name` behaves the same way. |
| `400` | `property <field> should not exist` | Unknown query parameter |
| `400` | `Invalid user_id` | The token's user id is not a valid ObjectId |
| `400` | `User not found` | The token's user no longer exists |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `500` | `Failed to search achievements: <error message>` | Database or other unexpected failure |

---

## GET `/api/v1/achievement/:id`

### Request

```http
GET /api/v1/achievement/65f1a2b3c4d5e6f708192a3b
Authorization: Bearer <accessToken>
Accept: application/json
```

`:id` must be a 24-character hex MongoDB id.

### Success response

HTTP `200 OK`

```json
{
  "success": true,
  "data": {
    "_id": "65f1a2b3c4d5e6f708192a3b",
    "user_id": "507f1f77bcf86cd799439011",
    "achievement_date": "2026-03-15T00:00:00.000Z",
    "title": "Best Developer Tool",
    "position": "1st",
    "competition_name": "Spring Hackathon",
    "images": [],
    "createdAt": "2026-04-08T06:09:00.000Z",
    "updatedAt": "2026-04-08T06:09:00.000Z",
    "__v": 0
  },
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:10:00.000Z",
  "path": "/api/v1/achievement/65f1a2b3c4d5e6f708192a3b"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `id: id must be a valid` | `:id` is not a valid MongoDB id |
| `400` | `Invalid user_id` | The token's user id is not a valid ObjectId |
| `400` | `User not found` | The token's user no longer exists |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `404` | `Achievement not found` | No such achievement, or it belongs to another user |
| `500` | `Failed to fetch achievement: <error message>` | Database or other unexpected failure |

---

## PATCH `/api/v1/achievement/:id`

### Request

```http
PATCH /api/v1/achievement/65f1a2b3c4d5e6f708192a3b
Authorization: Bearer <accessToken>
Content-Type: application/json
Accept: application/json
```

```json
{
  "position": "winner"
}
```

### Body fields

Accepts the same fields and rules as [create](#body-fields), with every field optional.

- Omitted fields keep their stored values. An empty body is accepted.
- `images` replaces the whole array.
- `null` is stored as `null` for `description`, `images`, and `certificate_url`.

### Success response

HTTP `200 OK`

```json
{
  "success": true,
  "data": {
    "_id": "65f1a2b3c4d5e6f708192a3b",
    "user_id": "507f1f77bcf86cd799439011",
    "achievement_date": "2026-03-15T00:00:00.000Z",
    "title": "Best Developer Tool",
    "position": "winner",
    "competition_name": "Spring Hackathon",
    "images": [],
    "createdAt": "2026-04-08T06:09:00.000Z",
    "updatedAt": "2026-04-08T06:15:00.000Z",
    "__v": 0
  },
  "message": "Achievement updated successfully.",
  "statusCode": 200,
  "timeStamp": "2026-04-08T06:15:00.000Z",
  "path": "/api/v1/achievement/65f1a2b3c4d5e6f708192a3b"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `id: id must be a valid` | `:id` is not a valid MongoDB id |
| `400` | DTO validation message | A field is invalid or unknown |
| `400` | `Invalid user_id` | The token's user id is not a valid ObjectId |
| `400` | `User not found` | The token's user no longer exists |
| `400` | `Achievement already exists` | The result would duplicate another achievement's `title`, `competition_name`, and `achievement_date` |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `404` | `Achievement not found` | No such achievement, or it belongs to another user |
| `500` | `Failed to update achievement: <error message>` | Database failure, or `null` sent for `title`, `position`, or `competition_name` |

---

## DELETE `/api/v1/achievement/:id`

### Request

```http
DELETE /api/v1/achievement/65f1a2b3c4d5e6f708192a3b
Authorization: Bearer <accessToken>
Accept: application/json
```

### Success response

HTTP `200 OK`. The response has no `data` field.

```json
{
  "success": true,
  "message": "Achievement deleted successfully.",
  "statusCode": 200,
  "timeStamp": "2026-04-08T06:20:00.000Z",
  "path": "/api/v1/achievement/65f1a2b3c4d5e6f708192a3b"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `id: id must be a valid` | `:id` is not a valid MongoDB id |
| `400` | `Invalid user_id` | The token's user id is not a valid ObjectId |
| `400` | `User not found` | The token's user no longer exists |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `404` | `Achievement not found` | No such achievement, or it belongs to another user |
| `500` | `Failed to delete achievement: <error message>` | Database or other unexpected failure |

---

## Status code summary

| HTTP | Case |
| --- | --- |
| `200` | Successful read, search, update, or delete |
| `201` | Achievement created |
| `400` | Invalid input, missing search criteria, duplicate achievement, or invalid or missing user |
| `401` | Missing, invalid, or expired JWT |
| `404` | Achievement does not exist or belongs to another user |
| `500` | Unexpected failure, or input that passed DTO validation but failed in Mongoose |

---

## Current behavior

1. **Ownership.** The server takes `user_id` from the JWT and confirms on every request that the user exists. A deleted user with a still-valid token gets `400 User not found`. Deleting a user leaves that user's achievements in the database.
2. **Sorting and paging.** List and search sort by `achievement_date` descending and return all matches. There is no pagination.
3. **Search.** Text values are trimmed and regex characters are escaped, so input is matched literally. A blank text value is ignored when another criterion is present.
4. **Duplicates.** The duplicate check compares `title` and `competition_name` exactly, including case and whitespace. It runs in the service without a unique index, so concurrent requests can create duplicates.
5. **Side effects.** Delete permanently removes the document. Updating or deleting leaves Cloudinary files in place. The analytics module reads these records.
6. **Assets.** A custom validator checks `images` and `certificate_url`. It accepts any value that the URL parser accepts, including non-HTTP schemes, and rejects unknown keys and `null` inside an asset object. The schema stores these values as `Mixed`, so the `ImageAsset` schema rules do not apply. The server does not verify that an asset exists or belongs to the user.
7. **Null values.** `@IsOptional()` lets `null` through for every optional field. `null` is stored for optional schema fields, and `null` items inside `images` are stored too. On update, `null` for `title`, `position`, or `competition_name` returns `500`, and `"achievement_date": null` is saved as `1970-01-01T00:00:00.000Z`.
8. **Dates.** Some ISO 8601 forms that pass validation, such as `2026-W10`, cannot be parsed by `new Date()` and return `500`.
9. **Id validation.** The route DTO rejects invalid ids before the service runs, so the service message `Invalid achievement ID` is not reachable over HTTP.
