# Experience API

Endpoints for creating, reading, searching, updating, and deleting the signed-in user's work experience. Each record describes one role at an organization.

Source of truth: the NestJS code under `server/src/modules/experience` and `server/src/schema/experience.schema.ts`.

---

## Overview

All routes are mounted on `ExperienceController` at `api/v1/experience`. Every route requires a JWT and acts only on the authenticated user's experience records.

Shared details: [Base URLs](./auth.md#base-urls), [Common request headers](./auth.md#common-request-headers), [Common response envelopes](./auth.md#common-response-envelopes), [Ownership](./auth.md#ownership), and [nestjs-lifecycle.md](./nestjs-lifecycle.md).

---

## Endpoints

| Method | Path | Purpose | Auth required |
| --- | --- | --- | --- |
| `POST` | `/api/v1/experience` | Create an experience record | Yes |
| `GET` | `/api/v1/experience` | List the user's experience records | Yes |
| `GET` | `/api/v1/experience/search` | Search the user's experience records | Yes |
| `GET` | `/api/v1/experience/:id` | Get one experience record | Yes |
| `PATCH` | `/api/v1/experience/:id` | Update an experience record | Yes |
| `DELETE` | `/api/v1/experience/:id` | Delete an experience record | Yes |

---

## Module map

| File | Role |
| --- | --- |
| `server/src/modules/experience/experience.module.ts` | Registers the controller, service, and `Experience` and `User` models. Exports `ExperienceService`. |
| `server/src/modules/experience/experience.controller.ts` | Routes; passes the authenticated user's id to the service |
| `server/src/modules/experience/experience.service.ts` | User check, duplicate check, fallback logo, queries, and writes |
| `server/src/modules/experience/common/experience.dto.ts` | Validation for bodies, search query, and `:id` |
| `server/src/modules/experience/common/experience.exceptions.ts` | Experience exceptions |
| `server/src/modules/experience/common/experience.interface.ts` | Input types for create and update |
| `server/src/schema/experience.schema.ts` | Experience document |
| `server/src/schema/image-asset.schema.ts` | Embedded `ImageAsset` subdocument for the logo |
| `server/src/services/cloudinary/common/cloudinary.dto.ts` | `CloudinaryAssetDto` validation for the logo |
| `server/src/schema/user.schema.ts` | User document, read to confirm the owner exists |
| `server/src/decorators/current-user.decorator.ts` | `@CurrentUser()` reads the authenticated user |
| `server/src/utils/slugify.ts` | Builds the slug used in generated logos |
| `server/src/utils/error-handler.ts` | Rethrows HTTP exceptions and wraps other errors as `500` |

---

## Data model

Collection: `experiences`.

| Field | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `_id` | `ObjectId` | Yes | Generated | |
| `user_id` | `ObjectId` | Yes | | Owner, references `User`. Set by the server. Declared with `Types.ObjectId`, which Mongoose registers as `Mixed`. |
| `start_date` | `Date` | Yes | | |
| `end_date` | `Date \| null` | No | `null` | `null` means the role has no end date |
| `location` | `string` | No | | |
| `designation` | `string` | Yes | | |
| `description` | `string` | No | | |
| `responsibilities` | `string[]` | No | `[]` | |
| `organization_name` | `string` | Yes | | |
| `organization_logo_url` | `ImageAsset` | No | | Embedded object. The service always fills it on write. |
| `organization_url` | `string` | No | | The service stores `""` when omitted on create |
| `tech_stack` | `string[]` | No | `[]` | |
| `createdAt` | `Date` | Yes | Generated | |
| `updatedAt` | `Date` | Yes | Generated | |
| `__v` | `number` | Yes | `0` | Mongoose version key |

`ImageAsset` has no `_id`. `publicId` and `secureUrl` are required strings. `width`, `height`, and `bytes` are optional numbers. `format`, `resourceType`, and `originalFilename` are optional strings.

### Enums

The schema defines no enums. Request validation limits `organization_logo_url.resourceType` to `image`, `raw`, `video`, or `auto`.

### Indexes

| Index | Unique |
| --- | --- |
| `_id` | Yes |
| `user_id` (ascending) | No |

---

## POST `/api/v1/experience`

### Request

```http
POST /api/v1/experience
Authorization: Bearer <accessToken>
Content-Type: application/json
Accept: application/json
```

```json
{
  "start_date": "2024-06-01",
  "designation": "Software Engineer",
  "organization_name": "Example Labs",
  "organization_url": "https://example.com",
  "organization_logo_url": {
    "publicId": "portfolio/507f1f77bcf86cd799439011/experience/logo1",
    "secureUrl": "https://example.com/logos/logo1.png"
  },
  "location": "Remote",
  "responsibilities": ["Maintain the billing API"],
  "tech_stack": ["TypeScript", "MongoDB"]
}
```

### Body fields

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `start_date` | `string` | Yes | ISO 8601 date string |
| `designation` | `string` | Yes | Non-empty string |
| `organization_name` | `string` | Yes | Non-empty string |
| `end_date` | `string \| null` | No | ISO 8601 date string. Omitted or `null` is stored as `null`. |
| `location` | `string` | No | String |
| `description` | `string` | No | String |
| `responsibilities` | `string[]` | No | Array of strings |
| `organization_logo_url` | `object` | No | Asset object. Omitted, `""`, or `null` generates a fallback logo. |
| `organization_url` | `string \| null` | No | Trimmed. Valid URL, or `""` or `null` to store `""`. |
| `tech_stack` | `string[]` | No | Array of strings |

Unknown fields, including `user_id`, return `400`.

Asset object fields:

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `publicId` | `string` | Yes | Non-empty string |
| `secureUrl` | `string` | Yes | Valid URL |
| `width`, `height`, `bytes` | `integer` | No | Minimum `0`. Numeric strings are converted. |
| `format`, `originalFilename` | `string` | No | String |
| `resourceType` | `string` | No | `image`, `raw`, `video`, or `auto` |

To upload a logo first, request a signed upload from `POST /api/v1/cloudinary/signed-uploads` with the folder `experience`.

### Success response

HTTP `201 Created`

```json
{
  "success": true,
  "data": {
    "user_id": "507f1f77bcf86cd799439011",
    "start_date": "2024-06-01T00:00:00.000Z",
    "end_date": null,
    "location": "Remote",
    "designation": "Software Engineer",
    "responsibilities": ["Maintain the billing API"],
    "organization_name": "Example Labs",
    "organization_logo_url": {
      "publicId": "portfolio/507f1f77bcf86cd799439011/experience/logo1",
      "secureUrl": "https://example.com/logos/logo1.png"
    },
    "organization_url": "https://example.com",
    "tech_stack": ["TypeScript", "MongoDB"],
    "_id": "65f1a2b3c4d5e6f708192a3b",
    "createdAt": "2026-04-08T06:09:00.000Z",
    "updatedAt": "2026-04-08T06:09:00.000Z",
    "__v": 0
  },
  "message": "Experience created successfully.",
  "statusCode": 201,
  "timeStamp": "2026-04-08T06:09:00.000Z",
  "path": "/api/v1/experience"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | DTO validation message, such as `start_date: start_date is required` | A field is missing or invalid |
| `400` | `nested property organization_logo_url must be either object or array` | The logo is a non-empty string or other primitive |
| `400` | Asset validation message, such as `secureUrl must be a URL address` | A logo field is missing or invalid |
| `400` | `property <field> should not exist` | Unknown field in the body or logo |
| `400` | `Invalid user_id` | The token's user id is not a valid ObjectId |
| `400` | `User not found` | The token's user no longer exists |
| `400` | `Experience already exists` | The user already has a record with the same `organization_name`, `designation`, and `start_date` |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `500` | `Failed to create experience: <error message>` | Database or other unexpected failure |

---

## GET `/api/v1/experience`

### Request

```http
GET /api/v1/experience
Authorization: Bearer <accessToken>
Accept: application/json
```

### Success response

HTTP `200 OK`. Returns every record of the user, newest `start_date` first, or `[]` if there are none.

```json
{
  "success": true,
  "data": [
    {
      "_id": "65f1a2b3c4d5e6f708192a3b",
      "user_id": "507f1f77bcf86cd799439011",
      "start_date": "2024-06-01T00:00:00.000Z",
      "end_date": null,
      "designation": "Software Engineer",
      "responsibilities": [],
      "organization_name": "Example Labs",
      "organization_logo_url": {
        "publicId": "portfolio/507f1f77bcf86cd799439011/experience/logo1",
        "secureUrl": "https://example.com/logos/logo1.png"
      },
      "organization_url": "",
      "tech_stack": [],
      "createdAt": "2026-04-08T06:09:00.000Z",
      "updatedAt": "2026-04-08T06:09:00.000Z",
      "__v": 0
    }
  ],
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:10:00.000Z",
  "path": "/api/v1/experience"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `Invalid user_id` | The token's user id is not a valid ObjectId |
| `400` | `User not found` | The token's user no longer exists |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `500` | `Failed to fetch experiences: <error message>` | Database or other unexpected failure |

---

## GET `/api/v1/experience/search`

### Request

```http
GET /api/v1/experience/search?designation=engineer
Authorization: Bearer <accessToken>
Accept: application/json
```

### Query parameters

At least one parameter is required. Both parameters together are combined with AND.

| Parameter | Type | Required | Rules |
| --- | --- | --- | --- |
| `designation` | `string` | No | Case-insensitive substring match |
| `organization_name` | `string` | No | Case-insensitive substring match |

### Success response

HTTP `200 OK`. Returns matching records, newest `start_date` first, or `[]` if none match.

```json
{
  "success": true,
  "data": [
    {
      "_id": "65f1a2b3c4d5e6f708192a3b",
      "user_id": "507f1f77bcf86cd799439011",
      "start_date": "2024-06-01T00:00:00.000Z",
      "end_date": null,
      "designation": "Software Engineer",
      "responsibilities": [],
      "organization_name": "Example Labs",
      "organization_logo_url": {
        "publicId": "portfolio/507f1f77bcf86cd799439011/experience/logo1",
        "secureUrl": "https://example.com/logos/logo1.png"
      },
      "organization_url": "",
      "tech_stack": [],
      "createdAt": "2026-04-08T06:09:00.000Z",
      "updatedAt": "2026-04-08T06:09:00.000Z",
      "__v": 0
    }
  ],
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:10:00.000Z",
  "path": "/api/v1/experience/search?designation=engineer"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `Either designation or organization_name query parameter is required` | Both parameters are missing or blank |
| `400` | `designation: designation must be a string` | `designation` is repeated. `organization_name` behaves the same way. |
| `400` | `property <field> should not exist` | Unknown query parameter |
| `400` | `Invalid user_id` | The token's user id is not a valid ObjectId |
| `400` | `User not found` | The token's user no longer exists |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `500` | `Failed to search experiences: <error message>` | Database or other unexpected failure |

---

## GET `/api/v1/experience/:id`

### Request

```http
GET /api/v1/experience/65f1a2b3c4d5e6f708192a3b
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
    "start_date": "2024-06-01T00:00:00.000Z",
    "end_date": null,
    "designation": "Software Engineer",
    "responsibilities": [],
    "organization_name": "Example Labs",
    "organization_logo_url": {
      "publicId": "portfolio/507f1f77bcf86cd799439011/experience/logo1",
      "secureUrl": "https://example.com/logos/logo1.png"
    },
    "organization_url": "",
    "tech_stack": [],
    "createdAt": "2026-04-08T06:09:00.000Z",
    "updatedAt": "2026-04-08T06:09:00.000Z",
    "__v": 0
  },
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:10:00.000Z",
  "path": "/api/v1/experience/65f1a2b3c4d5e6f708192a3b"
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
| `404` | `Experience not found` | No such record, or it belongs to another user |
| `500` | `Failed to fetch experience: <error message>` | Database or other unexpected failure |

---

## PATCH `/api/v1/experience/:id`

### Request

```http
PATCH /api/v1/experience/65f1a2b3c4d5e6f708192a3b
Authorization: Bearer <accessToken>
Content-Type: application/json
Accept: application/json
```

```json
{
  "end_date": "2026-03-31"
}
```

### Body fields

Accepts the same fields as [create](#body-fields), with every field optional. Omitted fields keep their stored values, and an empty body is accepted.

- `designation` and `organization_name` have no non-empty check in the update DTO. An empty string fails in Mongoose with `500`.
- `responsibilities`, `tech_stack`, and `organization_logo_url` replace the stored value. A logo must include `publicId` and `secureUrl`.
- `"organization_logo_url": ""` or `null` is ignored and keeps the current logo.
- `"end_date": null` clears the end date. `"organization_url": ""` or `null` clears the URL to `""`.

### Success response

HTTP `200 OK`

```json
{
  "success": true,
  "data": {
    "_id": "65f1a2b3c4d5e6f708192a3b",
    "user_id": "507f1f77bcf86cd799439011",
    "start_date": "2024-06-01T00:00:00.000Z",
    "end_date": "2026-03-31T00:00:00.000Z",
    "designation": "Software Engineer",
    "responsibilities": [],
    "organization_name": "Example Labs",
    "organization_logo_url": {
      "publicId": "portfolio/507f1f77bcf86cd799439011/experience/logo1",
      "secureUrl": "https://example.com/logos/logo1.png"
    },
    "organization_url": "",
    "tech_stack": [],
    "createdAt": "2026-04-08T06:09:00.000Z",
    "updatedAt": "2026-04-08T06:15:00.000Z",
    "__v": 0
  },
  "message": "Experience updated successfully.",
  "statusCode": 200,
  "timeStamp": "2026-04-08T06:15:00.000Z",
  "path": "/api/v1/experience/65f1a2b3c4d5e6f708192a3b"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `id: id must be a valid` | `:id` is not a valid MongoDB id |
| `400` | DTO validation message | A field is invalid or unknown |
| `400` | `Invalid user_id` | The token's user id is not a valid ObjectId |
| `400` | `User not found` | The token's user no longer exists |
| `400` | `Experience already exists` | The result would duplicate another record's `organization_name`, `designation`, and `start_date` |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `404` | `Experience not found` | No such record, or it belongs to another user |
| `500` | `Failed to update experience: <error message>` | Database failure, or `""` or `null` sent for `designation` or `organization_name` |

---

## DELETE `/api/v1/experience/:id`

### Request

```http
DELETE /api/v1/experience/65f1a2b3c4d5e6f708192a3b
Authorization: Bearer <accessToken>
Accept: application/json
```

### Success response

HTTP `200 OK`. The response has no `data` field.

```json
{
  "success": true,
  "message": "Experience deleted successfully.",
  "statusCode": 200,
  "timeStamp": "2026-04-08T06:20:00.000Z",
  "path": "/api/v1/experience/65f1a2b3c4d5e6f708192a3b"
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
| `404` | `Experience not found` | No such record, or it belongs to another user |
| `500` | `Failed to delete experience: <error message>` | Database or other unexpected failure |

---

## Status code summary

| HTTP | Case |
| --- | --- |
| `200` | Successful read, search, update, or delete |
| `201` | Experience created |
| `400` | Invalid input, missing search criteria, duplicate experience, or invalid or missing user |
| `401` | Missing, invalid, or expired JWT |
| `404` | Experience does not exist or belongs to another user |
| `500` | Unexpected failure, or input that passed DTO validation but failed in Mongoose |

---

## Current behavior

1. **Ownership.** The server takes `user_id` from the JWT and confirms on every request that the user exists. A deleted user with a still-valid token gets `400 User not found`. Deleting a user leaves that user's experience records in the database.
2. **Sorting and paging.** List and search sort by `start_date` descending and return all matches. Current roles get no special ordering. There is no pagination.
3. **Search.** Values are trimmed and regex characters are escaped, so input is matched literally. A blank value is ignored when the other criterion is present.
4. **Duplicates.** The duplicate check compares `organization_name` and `designation` exactly, including case and whitespace. It runs in the service without a unique index, so concurrent requests can create duplicates.
5. **Fallback logo.** Without a logo, the server stores an asset that points to `https://ui-avatars.com/api/`. It shows the initials of the first two words of `organization_name` on a color derived from the name, as a 256 by 256 SVG. Its `publicId` has the form `generated/experience/<slug>-logo` and does not refer to a Cloudinary file. Nothing is uploaded.
6. **Logo on update.** An existing logo is kept, even when it was generated and `organization_name` changes. A fallback is generated on update only if the stored record has no logo.
7. **Side effects.** Delete permanently removes the document. Updating or deleting leaves Cloudinary files in place. The server does not verify that a supplied logo exists or belongs to the user. The analytics module reads these records.
8. **Dates.** `end_date` may be earlier than `start_date`. Some ISO 8601 forms that pass validation, such as `2026-W10`, cannot be parsed by `new Date()` and return `500`. On update, `"start_date": null` is saved as `1970-01-01T00:00:00.000Z`.
9. **Other DTO gaps.** `null` passes validation and is stored for `location`, `description`, `responsibilities`, `tech_stack`, and optional logo fields. An array sent as `organization_logo_url` passes validation and is replaced by a generated logo.
10. **Id validation.** The route DTO rejects invalid ids before the service runs, so the service message `Invalid experience ID` is not reachable over HTTP.
