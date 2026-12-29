# Project API

Endpoints for creating, reading, searching, updating, and deleting the signed-in user's portfolio projects. Each project can hold structured content, links, images, and metadata.

Source of truth: the NestJS code under `server/src/modules/project` and `server/src/schema/project.schema.ts`.

---

## Overview

All project routes are mounted on `ProjectController`:

```ts
@Controller('api/v1/project')
```

The `api/v1` prefix is part of the controller path. No route is marked `@Public()`, so the global `JwtAuthGuard` requires a JWT on every endpoint.

Shared conventions are documented elsewhere:

- [Base URLs](./auth.md#base-urls)
- [Common request headers](./auth.md#common-request-headers)
- [Common response envelopes](./auth.md#common-response-envelopes)
- [Ownership](./auth.md#ownership)
- [nestjs-lifecycle.md](./nestjs-lifecycle.md)

---

## Endpoints

| Method | Path | Purpose | Auth required |
| --- | --- | --- | --- |
| `POST` | `/api/v1/project` | Create a project | Yes |
| `GET` | `/api/v1/project` | List the user's active projects | Yes |
| `GET` | `/api/v1/project/search` | Search the user's projects by title, slug, or active state | Yes |
| `GET` | `/api/v1/project/:id` | Get one project | Yes |
| `PATCH` | `/api/v1/project/:id` | Update a project | Yes |
| `DELETE` | `/api/v1/project/:id` | Permanently delete a project | Yes |

---

## Module map

| File | Role |
| --- | --- |
| `server/src/modules/project/project.module.ts` | Registers the controller, service, and the `Project` and `User` models. Exports `ProjectService`. |
| `server/src/modules/project/project.controller.ts` | Project routes; passes the authenticated user's id to the service |
| `server/src/modules/project/project.service.ts` | CRUD and search logic, user and slug checks, image normalization, and metadata timestamps |
| `server/src/modules/project/common/project.dto.ts` | Validation for request bodies, search query parameters, and the `:id` path parameter |
| `server/src/modules/project/common/project.interface.ts` | TypeScript shapes for project payloads and nested objects |
| `server/src/modules/project/common/project.enum.ts` | `ProjectCategoryEnum` |
| `server/src/modules/project/common/project.exceptions.ts` | Project-specific `400` and `404` exceptions |
| `server/src/schema/project.schema.ts` | Project document, nested subdocuments, and indexes |
| `server/src/schema/image-asset.schema.ts` | `ImageAsset` subdocument used for `thumbnail` |
| `server/src/custom/validator/image-asset-or-string.validator.ts` | Accepts a non-empty string or a Cloudinary asset object for image fields |
| `server/src/modules/blog/common/blog.enum.ts` | `ContentTypeEnum` and `SectionTypeEnum`, reused for content sections |
| `server/src/services/cloudinary/common/cloudinary.dto.ts` | Defines the `projects/images` upload folder |
| `server/src/utils/error-handler.ts` | Rethrows HTTP exceptions and wraps other errors as `500` |

---

## Data model

Projects are stored in the `projects` MongoDB collection. Nested subdocuments have no `_id`.

### Stored fields

| Field | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `_id` | `ObjectId` | Yes | Generated | Project id |
| `user_id` | `ObjectId` | Yes | | Owner, set from the JWT. References `User`. |
| `title` | `string` | Yes | | |
| `slug` | `string` | Yes | | Unique per user |
| `tagline` | `string` | No | | |
| `shortDescription` | `string` | No | | |
| `meta` | `object` | No | | See `meta` below |
| `thumbnail` | `object` | No | | `ImageAsset` |
| `content` | `object[]` | No | `[]` | Content sections |
| `database`, `apis`, `cicd` | `object` | No | | Free-form (Mongoose `Mixed`) |
| `performance`, `testing`, `folderStructure`, `pages`, `deployment`, `environmentVariables` | `object[]` | No | | Free-form arrays of objects (Mongoose `Mixed`) |
| `futureImprovements` | `object[]` | No | `[]` | `{ title, description }`, both optional strings |
| `links` | `object[]` | No | `[]` | See `links` below |
| `author` | `object` | No | | `{ name, avatar, github, linkedin }`, all optional strings |
| `metadata` | `object` | No | Created by the service | See `metadata` below |
| `seo` | `object` | No | | `{ metaTitle, metaDescription, keywords }`; `keywords` is `string[]`, default `[]` |
| `isActive` | `boolean` | No | `true` | Controls whether the project appears in the list endpoint |
| `createdAt`, `updatedAt` | `Date` | | Set by Mongoose | From `timestamps: true` |
| `__v` | `number` | | `0` | Mongoose version key |

### Nested objects

Fields are optional unless marked required.

`links[]`:

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `name` | `string` | Yes | Trimmed |
| `url` | `string` | Yes | Trimmed |
| `logoUrl` | `string` | No | Trimmed |

`thumbnail` (`ImageAsset`):

| Field | Type | Required |
| --- | --- | --- |
| `publicId`, `secureUrl` | `string` | Yes |
| `width`, `height`, `bytes` | `number` | No |
| `format`, `resourceType`, `originalFilename` | `string` | No |

`meta`:

| Field | Type | Default |
| --- | --- | --- |
| `category` | `ProjectCategoryEnum` | |
| `projectType`, `tags` | `string[]` | `[]` |
| `difficulty`, `status`, `duration`, `estimatedReadTime` | `string` | |
| `completedAt` | `Date` | |

`metadata`:

| Field | Type | Default |
| --- | --- | --- |
| `status` | `string` | |
| `publishedDate` | `Date` | Creation time, set by the service |
| `lastModified` | `Date` | Current time, set by the service |
| `featured`, `trending` | `boolean` | `false` |
| `readTime` | `number` | |
| `views`, `likes` | `number` | `0` |

`content[]`:

| Field | Type | Required | Default |
| --- | --- | --- | --- |
| `id`, `heading` | `string` | No | |
| `contentType` | `ContentTypeEnum` | Yes | |
| `type` | `SectionTypeEnum` | Yes | |
| `paragraphs` | `string[]` | No | `[]` |
| `codeSnippets` | `object[]` | No | `[]` |
| `items` | `object[]` | No | `[]` |
| `points` | `object[]` | No | `[]` |
| `images` | `object[]` | No | `[]` |
| `questions` | `object[]` | No | `[]` |

Objects inside a content section. All of their fields are optional, and every array defaults to `[]`.

| Object | Fields |
| --- | --- |
| `codeSnippets[]` | `filename`, `language` (`string`); `description`, `code` (`string[]`) |
| `items[]` | `subHeading` (`string`); `paragraphs`, `points` (`string[]`); `images`, `codeSnippets` (`object[]`) |
| `points[]` (section level) | `label`, `description` (`string`) |
| `images[]` | `url`, `alt`, `caption` (`string`) |
| `questions[]` | `question`, `answer` (`string`) |

### Enums

| Enum | Field | Values |
| --- | --- | --- |
| `ProjectCategoryEnum` | `meta.category` | `web`, `mobile`, `desktop`, `software`, `hardware`, `ai/ml`, `devops`, `open-source`, `other` |
| `ContentTypeEnum` | `content[].contentType` | `headingBased`, `subHeadingBased`, `pointBased`, `questionBased`, `conclusionBased` |
| `SectionTypeEnum` | `content[].type` | `intro`, `section`, `faq`, `questions`, `conclusion` |

`meta.status`, `meta.difficulty`, and `metadata.status` are free-form strings.

### Indexes

| Index | Unique |
| --- | --- |
| `{ user_id: 1 }` | No |
| `{ slug: 1 }` | No |
| `{ user_id: 1, slug: 1 }` | Yes |

---

## POST `/api/v1/project`

Creates a project owned by the signed-in user.

### Request

```http
POST /api/v1/project
Authorization: Bearer <accessToken>
Content-Type: application/json
Accept: application/json
```

```json
{
  "title": "Task Tracker",
  "slug": "task-tracker",
  "tagline": "Plan work in one place",
  "meta": { "category": "web", "tags": ["nestjs", "mongodb"] },
  "thumbnail": {
    "publicId": "portfolio/665f1c2e8b3a4d0012345678/projects/images/cover",
    "secureUrl": "https://cdn.example.com/projects/cover.png"
  },
  "content": [
    {
      "contentType": "headingBased",
      "type": "intro",
      "heading": "Overview",
      "paragraphs": ["A shared board for small teams."]
    }
  ],
  "links": [
    {
      "name": "Live demo",
      "url": "https://demo.example.com",
      "logoUrl": "https://cdn.example.com/projects/demo-logo.png"
    },
    { "name": "Source code", "url": "https://git.example.com/team/task-tracker" }
  ],
  "metadata": { "featured": true }
}
```

### Body fields

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `title` | `string` | Yes | Must be a string. Send a non-empty value. |
| `slug` | `string` | Yes | Must be a string and unique among the user's projects. Send a non-empty value. |
| `tagline`, `shortDescription` | `string` | No | |
| `meta` | `object` | No | Fields as in [Nested objects](#nested-objects). `category` must be a valid enum value; `completedAt` an ISO 8601 date string. |
| `thumbnail` | `string` or `object` | No | Image input, described below |
| `bannerImageUrl` | `string` | No | Fallback for `thumbnail` when `thumbnail` is omitted or `null`. Not stored under this name. |
| `content` | `object[]` | No | Each section requires valid `contentType` and `type`. `images[].url` accepts image input. |
| `database`, `apis`, `cicd` | `object` | No | Free-form object |
| `performance`, `testing`, `folderStructure`, `pages`, `deployment`, `environmentVariables` | `object[]` | No | Array of free-form objects |
| `futureImprovements` | `object[]` | No | `title`, `description` |
| `links` | `object[]` | No | Described below. `null` is rejected. |
| `author` | `object` | No | `name`, `github`, `linkedin` are strings; `avatar` accepts image input |
| `metadata` | `object` | No | Dates are ISO 8601 strings. `lastModified` is validated and then overwritten by the server. |
| `seo` | `object` | No | `metaTitle`, `metaDescription`, `keywords` |
| `isActive` | `boolean` | No | Defaults to `true` |

Unknown fields, including `user_id`, `repository`, and `liveUrl`, are rejected with `400`. The same applies inside structured nested objects. Free-form objects accept any keys.

Each `links` entry:

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `name` | `string` | Yes | Non-empty after trimming |
| `url` | `string` | Yes | Trimmed; valid URL with an `http://` or `https://` protocol |
| `logoUrl` | `string` | No | Trimmed; valid `http` or `https` URL, or an empty string. `null` is rejected. |

Image input for `thumbnail`, `author.avatar`, and `images[].url` is either a non-empty string or an asset object:

- `publicId` and `secureUrl` are required non-empty strings.
- `width`, `height`, and `bytes` are optional integers of `0` or more.
- `format` and `originalFilename` are optional strings.
- `resourceType` is optionally `image`, `raw`, `video`, or `auto`.
- No other keys are allowed.

A string `thumbnail` is stored as `{ publicId: <string>, secureUrl: <string> }`. An asset object sent for `author.avatar` or `images[].url` is stored as its `secureUrl` only.

### Success response

HTTP `201 Created`

```json
{
  "success": true,
  "data": {
    "user_id": "665f1c2e8b3a4d0012345678",
    "title": "Task Tracker",
    "slug": "task-tracker",
    "tagline": "Plan work in one place",
    "meta": { "category": "web", "projectType": [], "tags": ["nestjs", "mongodb"] },
    "thumbnail": {
      "publicId": "portfolio/665f1c2e8b3a4d0012345678/projects/images/cover",
      "secureUrl": "https://cdn.example.com/projects/cover.png"
    },
    "content": [
      {
        "contentType": "headingBased",
        "type": "intro",
        "heading": "Overview",
        "paragraphs": ["A shared board for small teams."],
        "codeSnippets": [],
        "items": [],
        "points": [],
        "images": [],
        "questions": []
      }
    ],
    "futureImprovements": [],
    "links": [
      {
        "name": "Live demo",
        "url": "https://demo.example.com",
        "logoUrl": "https://cdn.example.com/projects/demo-logo.png"
      },
      { "name": "Source code", "url": "https://git.example.com/team/task-tracker" }
    ],
    "metadata": {
      "publishedDate": "2026-04-08T06:00:00.000Z",
      "lastModified": "2026-04-08T06:00:00.000Z",
      "featured": true,
      "trending": false,
      "views": 0,
      "likes": 0
    },
    "isActive": true,
    "_id": "665f1c2e8b3a4d00abcdef01",
    "createdAt": "2026-04-08T06:00:00.000Z",
    "updatedAt": "2026-04-08T06:00:00.000Z",
    "__v": 0
  },
  "message": "Project created successfully",
  "statusCode": 201,
  "timeStamp": "2026-04-08T06:00:00.010Z",
  "path": "/api/v1/project"
}
```

### Error responses

Validation returns one message per failing field. A single message is a string and several are an array. Nested errors do not include the parent path.

| Status | Message | When |
| --- | --- | --- |
| `400` | `title must be a string` / `slug must be a string` | `title` or `slug` is missing or not a string |
| `400` | `property <field> should not exist` | Unknown field, for example `property liveUrl should not exist` |
| `400` | `links must be an array` | `links` is `null` or not an array |
| `400` | `links: name is required` | A link's `name` is missing or blank |
| `400` | `links: url must be a valid http or https URL` | A link's `url` is missing or invalid |
| `400` | `links: logoUrl must be a valid http or https URL` | A link's `logoUrl` is invalid or `null` |
| `400` | `<field> must be one of the following values: ...` | Invalid `category`, `contentType`, or `type` |
| `400` | `<field> must be a non-empty string or a valid cloudinary asset object` | Invalid image input |
| `400` | Other DTO validation message | Any other field has the wrong type or format |
| `400` | `Slug already exists` | The user already has a project with this `slug` |
| `400` | `Invalid user` / `User not found` | The JWT's user id is malformed or the user no longer exists |
| `401` | `Authentication required.` / `Invalid or expired token.` | Missing, invalid, or expired JWT |
| `500` | `Failed to create project: <error message>` | Database error, or input that passes DTO validation but fails Mongoose validation, such as an empty `title` |

---

## GET `/api/v1/project`

Returns all of the user's projects where `isActive` is `true`, newest first.

### Request

```http
GET /api/v1/project
Authorization: Bearer <accessToken>
Accept: application/json
```

This endpoint reads no query parameters and has no pagination.

### Success response

HTTP `200 OK`. Each item is a full project document. The example shows a project created with only `title` and `slug`. `data` is `[]` when there are no active projects.

```json
{
  "success": true,
  "data": [
    {
      "_id": "665f1c2e8b3a4d00abcdef02",
      "user_id": "665f1c2e8b3a4d0012345678",
      "title": "Weather CLI",
      "slug": "weather-cli",
      "content": [],
      "futureImprovements": [],
      "links": [],
      "metadata": {
        "publishedDate": "2026-04-08T06:00:00.000Z",
        "lastModified": "2026-04-08T06:00:00.000Z",
        "featured": false,
        "trending": false,
        "views": 0,
        "likes": 0
      },
      "isActive": true,
      "createdAt": "2026-04-08T06:00:00.000Z",
      "updatedAt": "2026-04-08T06:00:00.000Z",
      "__v": 0
    }
  ],
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:05:00.000Z",
  "path": "/api/v1/project"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `Invalid user` / `User not found` | The JWT's user id is malformed or the user no longer exists |
| `401` | `Authentication required.` / `Invalid or expired token.` | Missing, invalid, or expired JWT |
| `500` | `Failed to fetch projects: <error message>` | Unexpected failure |

---

## GET `/api/v1/project/search`

Searches the user's projects.

### Request

```http
GET /api/v1/project/search?title=weather&isActive=true
Authorization: Bearer <accessToken>
Accept: application/json
```

### Query parameters

At least one usable parameter is required. Unknown parameters are rejected.

| Parameter | Type | Required | Rules |
| --- | --- | --- | --- |
| `title` | `string` | One of the three | Case-insensitive substring match |
| `slug` | `string` | One of the three | Case-insensitive substring match |
| `isActive` | `string` | One of the three | Exactly `true` or `false` |

### Success response

HTTP `200 OK`. `data` is an array of full project documents, or `[]` when nothing matches. `path` includes the query string.

```json
{
  "success": true,
  "data": [
    {
      "_id": "665f1c2e8b3a4d00abcdef02",
      "user_id": "665f1c2e8b3a4d0012345678",
      "title": "Weather CLI",
      "slug": "weather-cli",
      "content": [],
      "futureImprovements": [],
      "links": [],
      "metadata": {
        "publishedDate": "2026-04-08T06:00:00.000Z",
        "lastModified": "2026-04-08T06:00:00.000Z",
        "featured": false,
        "trending": false,
        "views": 0,
        "likes": 0
      },
      "isActive": true,
      "createdAt": "2026-04-08T06:00:00.000Z",
      "updatedAt": "2026-04-08T06:00:00.000Z",
      "__v": 0
    }
  ],
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:05:00.000Z",
  "path": "/api/v1/project/search?title=weather&isActive=true"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `Either title, slug, or isActive query parameter is required` | No parameter was sent, or only blank `title` and `slug` values |
| `400` | `isActive must be one of the following values: true, false` | `isActive` has any other value |
| `400` | `title must be a string` / `slug must be a string` | The parameter is repeated |
| `400` | `property <field> should not exist` | Unknown query parameter |
| `400` | `Invalid user` / `User not found` | The JWT's user id is malformed or the user no longer exists |
| `401` | `Authentication required.` / `Invalid or expired token.` | Missing, invalid, or expired JWT |
| `500` | `Failed to search projects: <error message>` | Unexpected failure |

---

## GET `/api/v1/project/:id`

Returns one of the user's projects, active or inactive.

### Request

```http
GET /api/v1/project/665f1c2e8b3a4d00abcdef02
Authorization: Bearer <accessToken>
Accept: application/json
```

`id` must be a 24-character hexadecimal MongoDB id. Lookup by slug is not supported here.

### Success response

HTTP `200 OK`

```json
{
  "success": true,
  "data": {
    "_id": "665f1c2e8b3a4d00abcdef02",
    "user_id": "665f1c2e8b3a4d0012345678",
    "title": "Weather CLI",
    "slug": "weather-cli",
    "content": [],
    "futureImprovements": [],
    "links": [],
    "metadata": {
      "publishedDate": "2026-04-08T06:00:00.000Z",
      "lastModified": "2026-04-08T06:00:00.000Z",
      "featured": false,
      "trending": false,
      "views": 0,
      "likes": 0
    },
    "isActive": true,
    "createdAt": "2026-04-08T06:00:00.000Z",
    "updatedAt": "2026-04-08T06:00:00.000Z",
    "__v": 0
  },
  "statusCode": 200,
  "message": "Request successful",
  "timeStamp": "2026-04-08T06:05:00.000Z",
  "path": "/api/v1/project/665f1c2e8b3a4d00abcdef02"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `id: id must be a valid` | `id` is not a valid MongoDB id |
| `400` | `Invalid user` / `User not found` | The JWT's user id is malformed or the user no longer exists |
| `401` | `Authentication required.` / `Invalid or expired token.` | Missing, invalid, or expired JWT |
| `404` | `Project not found` | The project does not exist or belongs to another user |
| `500` | `Failed to fetch project: <error message>` | Unexpected failure |

---

## PATCH `/api/v1/project/:id`

Updates one of the user's projects and returns the updated document.

### Request

```http
PATCH /api/v1/project/665f1c2e8b3a4d00abcdef02
Authorization: Bearer <accessToken>
Content-Type: application/json
Accept: application/json
```

```json
{
  "tagline": "Forecasts from the terminal",
  "links": [
    {
      "name": "Source code",
      "url": "https://git.example.com/team/weather-cli",
      "logoUrl": "https://cdn.example.com/projects/git-logo.png"
    }
  ]
}
```

### Body fields

Accepts the same fields and rules as [create](#body-fields), with these differences:

- Every top-level field is optional, including `title` and `slug`. Omitted top-level fields are left unchanged.
- Required fields inside nested objects still apply. Each `links` entry needs `name` and `url`, and each `content` section needs `contentType` and `type`.
- A supplied array or object replaces the whole stored value. This includes `links`, `content`, `meta`, `author`, `seo`, `thumbnail`, and the free-form fields. Send `{ "links": [] }` to clear `links`.
- When `metadata` is supplied, only `publishedDate` is kept from the stored value. Omitted `featured`, `trending`, `views`, and `likes` reset to their defaults, and omitted `status` and `readTime` are dropped. Send the full `metadata` object.
- `metadata.lastModified` is set to the current time on every update, even for an empty body.
- Keeping the project's current `slug` is allowed.
- `null` for `thumbnail`, `author`, or `content` is ignored. `null` for `meta` or `metadata` causes a `500`. `null` for `links` is rejected, and for most other top-level fields it is stored as `null`.

### Success response

HTTP `200 OK`

```json
{
  "success": true,
  "data": {
    "_id": "665f1c2e8b3a4d00abcdef02",
    "user_id": "665f1c2e8b3a4d0012345678",
    "title": "Weather CLI",
    "slug": "weather-cli",
    "content": [],
    "futureImprovements": [],
    "links": [
      {
        "name": "Source code",
        "url": "https://git.example.com/team/weather-cli",
        "logoUrl": "https://cdn.example.com/projects/git-logo.png"
      }
    ],
    "metadata": {
      "publishedDate": "2026-04-08T06:00:00.000Z",
      "lastModified": "2026-04-09T10:00:00.000Z",
      "featured": false,
      "trending": false,
      "views": 0,
      "likes": 0
    },
    "isActive": true,
    "createdAt": "2026-04-08T06:00:00.000Z",
    "updatedAt": "2026-04-09T10:00:00.000Z",
    "__v": 0,
    "tagline": "Forecasts from the terminal"
  },
  "message": "Project updated successfully",
  "statusCode": 200,
  "timeStamp": "2026-04-09T10:00:00.010Z",
  "path": "/api/v1/project/665f1c2e8b3a4d00abcdef02"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `id: id must be a valid` | `id` is not a valid MongoDB id |
| `400` | DTO validation message | Invalid or unknown field; same messages as create |
| `400` | `Slug already exists` | Another project of the same user has the new `slug` |
| `400` | `Invalid user` / `User not found` | The JWT's user id is malformed or the user no longer exists |
| `401` | `Authentication required.` / `Invalid or expired token.` | Missing, invalid, or expired JWT |
| `404` | `Project not found` | The project does not exist or belongs to another user |
| `500` | `Failed to update project: <error message>` | Unexpected failure, or `meta` or `metadata` is `null` |

---

## DELETE `/api/v1/project/:id`

Permanently deletes one of the user's projects.

### Request

```http
DELETE /api/v1/project/665f1c2e8b3a4d00abcdef02
Authorization: Bearer <accessToken>
Accept: application/json
```

### Success response

HTTP `200 OK`. The response has no `data` field.

```json
{
  "success": true,
  "message": "Project deleted successfully",
  "statusCode": 200,
  "timeStamp": "2026-04-09T11:00:00.000Z",
  "path": "/api/v1/project/665f1c2e8b3a4d00abcdef02"
}
```

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `id: id must be a valid` | `id` is not a valid MongoDB id |
| `400` | `Invalid user` / `User not found` | The JWT's user id is malformed or the user no longer exists |
| `401` | `Authentication required.` / `Invalid or expired token.` | Missing, invalid, or expired JWT |
| `404` | `Project not found` | The project does not exist, was already deleted, or belongs to another user |
| `500` | `Failed to delete project: <error message>` | Unexpected failure |

---

## Status code summary

| Status | Endpoint | Meaning |
| --- | --- | --- |
| `200` | `GET`, `PATCH`, `DELETE` | Success. `GET` responses use `Request successful`; `PATCH` uses `Project updated successfully`; `DELETE` uses `Project deleted successfully`. |
| `201` | `POST` | `Project created successfully` |
| `400` | All | Invalid body, query, or id; duplicate slug; missing search criteria; invalid or deleted user |
| `401` | All | Missing, invalid, or expired JWT |
| `404` | `GET`, `PATCH`, `DELETE` on `/:id` | `Project not found` |
| `500` | All | `Failed to <action>: <error message>` |

---

## Current behavior

### Links

1. The `repository` and `liveUrl` fields were removed and replaced by `links`. Sending either one on create or update returns `400` (`property repository should not exist` or `property liveUrl should not exist`).
2. Values stored earlier in `repository` and `liveUrl` are not migrated to `links`. They remain in older documents in MongoDB and are left out of API responses. Such documents return `links: []` until links are added.
3. `PATCH` with `links` replaces the whole array. Sending `[]` clears it, and omitting `links` leaves it unchanged.
4. Uploaded logos go to the `projects/images` Cloudinary folder, and only the resulting URL is stored in `logoUrl`. The client does the upload through `POST /api/v1/cloudinary/signed-uploads` with `folder` set to `projects/images`, which maps to `portfolio/<userId>/projects/images`. The project API only stores the string it receives.
5. URL validation uses the default `validator.js` rules, so hosts without a top-level domain, such as `http://localhost:3000`, are rejected. An empty `logoUrl` is accepted and stored as `""`.

### Ownership, listing, and search

1. Every query is scoped to `user_id` from the JWT. Each request also checks that the user still exists.
2. List and search results are sorted by `createdAt` descending. There is no pagination or field selection.
3. `GET /api/v1/project` returns only active projects. Use `GET /api/v1/project/search?isActive=false` to find inactive ones. Get, update, and delete by id work for both.
4. Search filters are combined with AND. `title` and `slug` are trimmed, and regex characters are escaped so they match literally. Blank values are ignored. Without `isActive`, search returns both active and inactive projects.
5. Slugs are compared exactly and are neither trimmed nor lowercased. Different users can use the same slug, and inactive projects still hold theirs.

### Side effects

1. Create always writes `metadata`, filling in `publishedDate` when omitted and setting `lastModified`.
2. Every update refreshes `metadata.lastModified` and `updatedAt`. A client-supplied `lastModified` is ignored.
3. Delete is permanent. To hide a project, set `isActive` to `false`.
4. The module makes no Cloudinary calls. Replacing or deleting images and projects leaves uploaded files in Cloudinary.
5. Reading a project does not change `metadata.views`. `views` and `likes` are set only by the client.

### Quirks and mismatches

1. `title` and `slug` have no non-empty check in the DTO. An empty value passes DTO validation and fails on create with `500`. On update, Mongoose validators are off, so empty or `null` values are stored.
2. `bannerImageUrl` exists only in the request. It is ignored when `thumbnail` is provided. An empty `bannerImageUrl` causes `500` on create and stores an empty thumbnail on update.
3. A string `thumbnail` puts the URL in `publicId`, so that value is not a Cloudinary public id.
4. `CloudinaryAssetDto` is used only as a type. Image objects are checked by `IsImageAssetOrStringConstraint`, which does not validate URL format.
5. `ProjectService.updateProject()` tries to merge `metadata`, but the compiled DTO declares every omitted field as `undefined`, which overwrites the stored values. Only `publishedDate` survives.
6. Optional DTO fields other than `links` and `logoUrl` accept `null`. On create, `null` for `meta`, `metadata`, `thumbnail`, `author`, or `content` is treated as omitted, while `null` for fields such as `isActive` or `futureImprovements` is stored. A project with `isActive: null` is hidden from the list.
7. `performance`, `testing`, `folderStructure`, `pages`, `deployment`, and `environmentVariables` are arrays in the DTO and `Object` in the schema. Mongoose stores them as `Mixed`, so arrays are kept as sent. An empty free-form object such as `{}` is dropped on create.
8. `user_id` is declared with `Types.ObjectId`, which Mongoose treats as `Mixed`. The service always passes a real `ObjectId`, so it is stored correctly.
9. `IsDateString` accepts some ISO 8601 forms, such as `2026-W10`, that cannot be converted to a date and cause `500`.
10. Two concurrent writes with the same slug can both pass the duplicate check. The unique index rejects one, which surfaces as `500`.
11. The service's `Invalid project id` error is unreachable over HTTP because the DTO rejects invalid ids first.
