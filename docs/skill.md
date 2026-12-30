# Skill API

Endpoints for managing the shared catalog of skills. Each skill has a name, a category, and an icon, and user profiles refer to skills by id.

Source of truth: the NestJS code under `server/src/modules/skill` and `server/src/schema/skill.schema.ts`.

---

## Overview

All routes are mounted on `SkillController` at `api/v1/skills`. The path is plural. Every route requires a JWT, and all authenticated users share one catalog. Skills are an exception to the per-user ownership model.

Shared details: [Base URLs](./auth.md#base-urls), [Common request headers](./auth.md#common-request-headers), [Common response envelopes](./auth.md#common-response-envelopes), [Ownership](./auth.md#ownership), and [nestjs-lifecycle.md](./nestjs-lifecycle.md).

---

## Endpoints

| Method | Path | Purpose | Auth required |
| --- | --- | --- | --- |
| `POST` | `/api/v1/skills` | Create a skill | Yes |
| `GET` | `/api/v1/skills` | List all skills | Yes |
| `GET` | `/api/v1/skills/search` | Search skills | Yes |
| `GET` | `/api/v1/skills/:id` | Get one skill | Yes |
| `PATCH` | `/api/v1/skills/:id` | Update a skill | Yes |
| `DELETE` | `/api/v1/skills/:id` | Delete a skill | Yes |

---

## Module map

| File | Role |
| --- | --- |
| `server/src/modules/skill/skill.module.ts` | Registers the controller, service, and `Skill` model. Exports `SkillService`. |
| `server/src/modules/skill/skill.controller.ts` | Routes |
| `server/src/modules/skill/skill.service.ts` | Duplicate check on create, queries, and writes |
| `server/src/modules/skill/common/skill.dto.ts` | Validation for bodies and search query |
| `server/src/modules/skill/common/skill.enum.ts` | `SkillCategoryEnum` |
| `server/src/modules/skill/common/skill.exceptions.ts` | Skill exceptions |
| `server/src/modules/skill/common/skill.interface.ts` | Input and response types |
| `server/src/schema/skill.schema.ts` | Skill document |
| `server/src/schema/image-asset.schema.ts` | Embedded `ImageAsset` subdocument for the icon |
| `server/src/services/cloudinary/common/cloudinary.dto.ts` | `CloudinaryAssetDto` validation for the icon |
| `server/src/utils/error-handler.ts` | Rethrows HTTP exceptions and wraps other errors as `500` |

---

## Data model

Collection: `skills`.

| Field | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `_id` | `ObjectId` | Yes | Generated | |
| `name` | `string` | Yes | | Trimmed |
| `category` | `string` | Yes | | `SkillCategoryEnum` value |
| `icon` | `ImageAsset` | No | | Embedded object. Required by the create DTO. |
| `createdAt` | `Date` | Yes | Generated | |
| `updatedAt` | `Date` | Yes | Generated | |
| `__v` | `number` | Yes | `0` | Mongoose version key |

`ImageAsset` has no `_id`. `publicId` and `secureUrl` are required strings. `width`, `height`, and `bytes` are optional numbers. `format`, `resourceType`, and `originalFilename` are optional strings.

### Enums

`SkillCategoryEnum`: `frontend`, `language`, `backend`, `database`, `cloud`, `devops`, `design`, `other`.

Request validation also limits `icon.resourceType` to `image`, `raw`, `video`, or `auto`.

### Indexes

| Index | Unique |
| --- | --- |
| `_id` | Yes |
| `name` (ascending) | No |

---

## POST `/api/v1/skills`

### Request

```http
POST /api/v1/skills
Authorization: Bearer <accessToken>
Content-Type: application/json
Accept: application/json
```

```json
{
  "name": "TypeScript",
  "category": "language",
  "icon": {
    "publicId": "portfolio/skills/typescript",
    "secureUrl": "https://example.com/skills/typescript.svg",
    "format": "svg",
    "resourceType": "image"
  }
}
```

### Body fields

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `name` | `string` | Yes | Non-empty string |
| `category` | `string` | Yes | One `SkillCategoryEnum` value |
| `icon` | `object` | Yes | Asset object |

Unknown fields return `400`.

Asset object fields:

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `publicId` | `string` | Yes | Non-empty string |
| `secureUrl` | `string` | Yes | Valid URL |
| `width`, `height`, `bytes` | `integer` | No | Minimum `0`. Numeric strings are converted. |
| `format`, `originalFilename` | `string` | No | String |
| `resourceType` | `string` | No | `image`, `raw`, `video`, or `auto` |

To upload an icon first, request a signed upload from `POST /api/v1/cloudinary/signed-uploads` with the folder `skills`.

### Success response

HTTP `201 Created`

```json
{
  "success": true,
  "data": {
    "name": "TypeScript",
    "category": "language",
    "icon": {
      "publicId": "portfolio/skills/typescript",
      "secureUrl": "https://example.com/skills/typescript.svg",
      "format": "svg",
      "resourceType": "image"
    },
    "_id": "65f1a2b3c4d5e6f708192a3b",
    "createdAt": "2026-04-08T06:09:00.000Z",
    "updatedAt": "2026-04-08T06:09:00.000Z",
    "__v": 0
  },
  "message": "Skill created successfully.",
  "statusCode": 201,
  "timeStamp": "2026-04-08T06:09:00.000Z",
  "path": "/api/v1/skills"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `name: name is required` | `name` is missing or empty. `icon` and `category` use the same wording. |
| `400` | `name: name must be a string` | `name` is not a string |
| `400` | `category: category must be one of frontend, language, backend, database, cloud, devops, design, other` | Unknown category |
| `400` | `icon: icon must be a valid object` | `icon` is a string or other primitive |
| `400` | Asset validation message, such as `secureUrl must be a URL address` | An icon field is missing or invalid |
| `400` | `property <field> should not exist` | Unknown field in the body or icon |
| `400` | `Skill already exists` | A skill with the same `name` exists |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `500` | `Failed to create skill: <error message>` | Database failure, a whitespace-only `name`, or an array sent as `icon` |

---

## GET `/api/v1/skills`

### Request

```http
GET /api/v1/skills
Authorization: Bearer <accessToken>
Accept: application/json
```

### Success response

HTTP `200 OK`. Returns every skill, newest `createdAt` first, or `[]` if there are none.

```json
{
  "success": true,
  "data": [
    {
      "_id": "65f1a2b3c4d5e6f708192a3b",
      "name": "TypeScript",
      "category": "language",
      "icon": {
        "publicId": "portfolio/skills/typescript",
        "secureUrl": "https://example.com/skills/typescript.svg"
      },
      "createdAt": "2026-04-08T06:09:00.000Z",
      "updatedAt": "2026-04-08T06:09:00.000Z",
      "__v": 0
    }
  ],
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:10:00.000Z",
  "path": "/api/v1/skills"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `500` | `Failed to fetch skills: <error message>` | Database or other unexpected failure |

---

## GET `/api/v1/skills/search`

### Request

```http
GET /api/v1/skills/search?name=type&category=language
Authorization: Bearer <accessToken>
Accept: application/json
```

### Query parameters

At least one parameter is required. Both parameters together are combined with AND.

| Parameter | Type | Required | Rules |
| --- | --- | --- | --- |
| `name` | `string` | No | Case-insensitive substring match |
| `category` | `string` | No | Exact `SkillCategoryEnum` value |

### Success response

HTTP `200 OK`. Returns matching skills, newest `createdAt` first, or `[]` if none match.

```json
{
  "success": true,
  "data": [
    {
      "_id": "65f1a2b3c4d5e6f708192a3b",
      "name": "TypeScript",
      "category": "language",
      "icon": {
        "publicId": "portfolio/skills/typescript",
        "secureUrl": "https://example.com/skills/typescript.svg"
      },
      "createdAt": "2026-04-08T06:09:00.000Z",
      "updatedAt": "2026-04-08T06:09:00.000Z",
      "__v": 0
    }
  ],
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:10:00.000Z",
  "path": "/api/v1/skills/search?name=type&category=language"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `Either name or category query parameter is required` | No parameter is given, or only a blank `name` |
| `400` | `name: name must be a string` | `name` is repeated |
| `400` | `category: category must be one of frontend, language, backend, database, cloud, devops, design, other` | `category` is empty or not an enum value |
| `400` | `property <field> should not exist` | Unknown query parameter |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `500` | `Failed to search skills: <error message>` | Database or other unexpected failure |

---

## GET `/api/v1/skills/:id`

### Request

```http
GET /api/v1/skills/65f1a2b3c4d5e6f708192a3b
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
    "name": "TypeScript",
    "category": "language",
    "icon": {
      "publicId": "portfolio/skills/typescript",
      "secureUrl": "https://example.com/skills/typescript.svg"
    },
    "createdAt": "2026-04-08T06:09:00.000Z",
    "updatedAt": "2026-04-08T06:09:00.000Z",
    "__v": 0
  },
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:10:00.000Z",
  "path": "/api/v1/skills/65f1a2b3c4d5e6f708192a3b"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `Invalid skill ID` | `:id` is not a valid ObjectId |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `404` | `Skill not found` | No skill has this id |
| `500` | `Failed to fetch skill: <error message>` | Database or other unexpected failure |

---

## PATCH `/api/v1/skills/:id`

### Request

```http
PATCH /api/v1/skills/65f1a2b3c4d5e6f708192a3b
Authorization: Bearer <accessToken>
Content-Type: application/json
Accept: application/json
```

```json
{
  "category": "frontend"
}
```

### Body fields

Accepts the same fields as [create](#body-fields), with every field optional. Omitted fields keep their stored values, and an empty body is accepted.

- `name` has no non-empty check in the update DTO, and the server does not check it for duplicates.
- `icon` replaces the whole object and must include `publicId` and `secureUrl`.
- `"icon": null` clears the icon.

### Success response

HTTP `200 OK`

```json
{
  "success": true,
  "data": {
    "_id": "65f1a2b3c4d5e6f708192a3b",
    "name": "TypeScript",
    "category": "frontend",
    "icon": {
      "publicId": "portfolio/skills/typescript",
      "secureUrl": "https://example.com/skills/typescript.svg"
    },
    "createdAt": "2026-04-08T06:09:00.000Z",
    "updatedAt": "2026-04-08T06:15:00.000Z",
    "__v": 0
  },
  "message": "Skill updated successfully.",
  "statusCode": 200,
  "timeStamp": "2026-04-08T06:15:00.000Z",
  "path": "/api/v1/skills/65f1a2b3c4d5e6f708192a3b"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `Invalid skill ID` | `:id` is not a valid ObjectId |
| `400` | `icon: icon must be a valid` | `icon` is a string or other primitive |
| `400` | DTO validation message | Another field is invalid or unknown |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `404` | `Skill not found` | No skill has this id |
| `500` | `Failed to update skill: <error message>` | Database failure, a blank or `null` `name`, a `null` `category`, or an array sent as `icon` |

---

## DELETE `/api/v1/skills/:id`

### Request

```http
DELETE /api/v1/skills/65f1a2b3c4d5e6f708192a3b
Authorization: Bearer <accessToken>
Accept: application/json
```

### Success response

HTTP `200 OK`. The response has no `data` field.

```json
{
  "success": true,
  "message": "Skill deleted successfully.",
  "statusCode": 200,
  "timeStamp": "2026-04-08T06:20:00.000Z",
  "path": "/api/v1/skills/65f1a2b3c4d5e6f708192a3b"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `Invalid skill ID` | `:id` is not a valid ObjectId |
| `401` | `Authentication required.` | Missing or malformed `Authorization` header |
| `401` | `Invalid or expired token.` | Invalid or expired JWT |
| `404` | `Skill not found` | No skill has this id |
| `500` | `Failed to delete skill: <error message>` | Database or other unexpected failure |

---

## Status code summary

| HTTP | Case |
| --- | --- |
| `200` | Successful read, search, update, or delete |
| `201` | Skill created |
| `400` | Invalid input or id, missing search criteria, or duplicate name on create |
| `401` | Missing, invalid, or expired JWT |
| `404` | Skill does not exist |
| `500` | Unexpected failure, or input that passed DTO validation but failed in Mongoose |

---

## Current behavior

1. **Ownership.** Skills have no owner. Any user with a valid JWT can create, edit, or delete any skill, and the change affects everyone. These routes do not check that the token's user still exists.
2. **Sorting and paging.** List and search sort by `createdAt` descending and return all matches. There is no pagination.
3. **Search.** `name` is trimmed and regex characters are escaped, so input is matched literally. A blank `name` is ignored when `category` is present.
4. **Duplicates.** Only create checks for an existing name. The check ignores surrounding whitespace and is case-sensitive, so `React` and `react` can coexist. The `name` index is not unique, so updates and concurrent creates can produce duplicates.
5. **Side effects.** User profiles store references in `skills[].skill_id`. Edits show up wherever a skill is populated. Delete permanently removes the document and leaves those references in place. Updating or deleting leaves Cloudinary files in place. The analytics module reads these records.
6. **Icon.** `icon` is required on create and optional in the schema, so a skill can end up with `"icon": null` after an update. An array sent as `icon` passes validation and fails in Mongoose with `500`. `null` is accepted for optional icon fields. The server does not verify that the asset exists.
7. **Id validation.** There is no DTO for `:id`. The service checks it with `Types.ObjectId.isValid()`.
