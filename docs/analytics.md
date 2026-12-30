# Analytics API

Read-only endpoints that summarize the authenticated user's portfolio data. They return record counts, content insights, and the most recently created records.

Source of truth: the NestJS code under `server/src/modules/analytics` and the schemas it reads in `server/src/schema/`.

---

## Overview

All analytics routes are mounted on `AnalyticsController`:

```ts
@Controller('api/v1/analytics')
```

Every route requires a JWT. None of them takes query parameters or a request body. Shared conventions are documented elsewhere: [Base URLs](./auth.md#base-urls), [Common request headers](./auth.md#common-request-headers), [Common response envelopes](./auth.md#common-response-envelopes), [Ownership](./auth.md#ownership), and [nestjs-lifecycle.md](./nestjs-lifecycle.md).

---

## Endpoints

| Method | Path | Purpose | Auth required |
| --- | --- | --- | --- |
| `GET` | `/api/v1/analytics/profile-data` | Count records in each content collection | Yes |
| `GET` | `/api/v1/analytics/insights` | Get average rating, active blog count, and total content | Yes |
| `GET` | `/api/v1/analytics/recent-data` | Get the five newest records in each content collection | Yes |

---

## Module map

| File | Role |
| --- | --- |
| `server/src/modules/analytics/analytics.module.ts` | Registers the controller, service, and seven Mongoose models. Exports `AnalyticsService`. |
| `server/src/modules/analytics/analytics.controller.ts` | Analytics routes; passes the authenticated user's id to the service |
| `server/src/modules/analytics/analytics.service.ts` | Counts, aggregation, recent-record queries, and user existence checks |
| `server/src/modules/analytics/common/analytics.exceptions.ts` | `AnalyticsUserNotFoundException` (`400`) |
| `server/src/modules/blog/common/blog.exceptions.ts` | `InvalidBlogUserIdException` (`400`), reused for an invalid user id |
| `server/src/schema/` | Schemas for the collections listed under Data model |

---

## Data model

The analytics module has no schema or collection of its own. It reads these collections on every request:

| Collection | Schema | Scope | Fields used in queries |
| --- | --- | --- | --- |
| `achievements` | `achievement.schema.ts` | Current user | `user_id`, `createdAt` |
| `blogs` | `blog.schema.ts` | Current user | `user_id`, `createdAt`, `isActive` |
| `experiences` | `experience.schema.ts` | Current user | `user_id`, `createdAt` |
| `projects` | `project.schema.ts` | Current user | `user_id`, `createdAt` |
| `testimonials` | `testimonial.schema.ts` | Current user | `user_id`, `createdAt`, `rating` |
| `skills` | `skill.schema.ts` | Shared by all users | `createdAt` |
| `users` | `user.schema.ts` | Current user | `_id`, only to confirm the user exists |

`GET /api/v1/analytics/recent-data` returns full documents. Their main top-level fields, in addition to `_id`, `createdAt`, `updatedAt`, `__v`, and `user_id` (absent on skills), are:

| Collection | Fields |
| --- | --- |
| `achievements` | `achievement_date`, `title`, `position`, `description`, `competition_name`, `images`, `certificate_url` |
| `blogs` | `title`, `slug`, `description`, `content`, `thumbnail`, `author`, `metadata`, `seo`, `isActive` |
| `experiences` | `start_date`, `end_date`, `location`, `designation`, `description`, `responsibilities`, `organization_name`, `organization_logo_url`, `organization_url`, `tech_stack` |
| `projects` | `title`, `slug`, `tagline`, `shortDescription`, `meta`, `thumbnail`, `content`, `futureImprovements`, `links`, `author`, `metadata`, `seo`, `isActive`, and optional free-form objects such as `database` and `deployment` |
| `testimonials` | `name`, `description`, `designation`, `image`, `rating`, `testimonial_date` |
| `skills` | `name`, `category`, `icon` |

**Enums:** Analytics defines none. Returned documents carry the enums of their own schemas, such as achievement `position` and skill `category`.

**Indexes:** Analytics defines none. It relies on the `user_id` index declared by each user-owned schema. None of these schemas indexes `createdAt`.

---

## GET `/api/v1/analytics/profile-data`

Returns the number of records in each content collection.

### Request

```http
GET /api/v1/analytics/profile-data
Authorization: Bearer <accessToken>
Accept: application/json
```

### Success response

HTTP `200 OK`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Request successful",
  "data": {
    "achievements": 3,
    "blogs": 8,
    "experiences": 4,
    "projects": 6,
    "skills": 25,
    "testimonials": 5
  },
  "timeStamp": "2026-04-08T06:09:30.000Z",
  "path": "/api/v1/analytics/profile-data"
}
```

`skills` counts every skill in the shared collection. The other counts cover only the current user's records. `blogs` and `projects` include inactive records.

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `User not found` | The JWT's user no longer exists |
| `400` | `Invalid user` | The JWT `sub` is not a valid ObjectId |
| `401` | `Authentication required.` | Missing bearer token |
| `401` | `Invalid or expired token.` | Invalid or expired token |
| `500` | `Failed to load data count: <error message>` | Database failure |

---

## GET `/api/v1/analytics/insights`

Returns summary metrics for testimonials, blogs, and projects.

> **Known issue:** These queries filter on `userId`, but the records store the owner in `user_id`. For data created through this API, all three values are `0`.

### Request

```http
GET /api/v1/analytics/insights
Authorization: Bearer <accessToken>
Accept: application/json
```

### Success response

HTTP `200 OK`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Request successful",
  "data": {
    "avgRating": 0,
    "activeBlogs": 0,
    "totalContent": 0
  },
  "timeStamp": "2026-04-08T06:09:30.000Z",
  "path": "/api/v1/analytics/insights"
}
```

| Field | Type | Intended meaning |
| --- | --- | --- |
| `avgRating` | `number` | Unrounded average `rating` of the user's testimonials, or `0` if there are none |
| `activeBlogs` | `number` | Number of the user's blogs with `isActive: true` |
| `totalContent` | `number` | Number of the user's blogs plus projects, active or inactive |

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `User not found` | The JWT's user no longer exists |
| `400` | `Invalid user` | The JWT `sub` is not a valid ObjectId |
| `401` | `Authentication required.` | Missing bearer token |
| `401` | `Invalid or expired token.` | Invalid or expired token |
| `500` | `Failed to load insights data: <error message>` | Database failure |

---

## GET `/api/v1/analytics/recent-data`

Returns up to five of the most recently created records from each content collection.

### Request

```http
GET /api/v1/analytics/recent-data
Authorization: Bearer <accessToken>
Accept: application/json
```

### Success response

HTTP `200 OK`. This example shows one record per collection and leaves out optional fields.

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Request successful",
  "data": {
    "recentAchievements": [
      {
        "_id": "665f1c2e8b3a4d00abcdef02",
        "user_id": "665f1c2e8b3a4d0012345678",
        "achievement_date": "2026-02-20T00:00:00.000Z",
        "title": "Hackathon Winner",
        "position": "winner",
        "competition_name": "City Code Fest",
        "images": [],
        "createdAt": "2026-04-01T10:00:00.000Z",
        "updatedAt": "2026-04-01T10:00:00.000Z",
        "__v": 0
      }
    ],
    "recentBlogs": [
      {
        "_id": "665f1c2e8b3a4d00abcdef03",
        "user_id": "665f1c2e8b3a4d0012345678",
        "title": "Caching with Redis",
        "slug": "caching-with-redis",
        "description": "A practical guide to API caching.",
        "content": [],
        "author": { "name": "Asha Rao" },
        "metadata": { "lastModified": "2026-04-02T10:00:00.000Z", "featured": false, "views": 0, "likes": 0 },
        "isActive": false,
        "createdAt": "2026-04-02T10:00:00.000Z",
        "updatedAt": "2026-04-02T10:00:00.000Z",
        "__v": 0
      }
    ],
    "recentExperiences": [
      {
        "_id": "665f1c2e8b3a4d00abcdef04",
        "user_id": "665f1c2e8b3a4d0012345678",
        "start_date": "2025-06-01T00:00:00.000Z",
        "end_date": null,
        "designation": "Backend Engineer",
        "responsibilities": [],
        "organization_name": "Example Labs",
        "tech_stack": ["Node.js"],
        "createdAt": "2026-04-03T10:00:00.000Z",
        "updatedAt": "2026-04-03T10:00:00.000Z",
        "__v": 0
      }
    ],
    "recentProjects": [
      {
        "_id": "665f1c2e8b3a4d00abcdef05",
        "user_id": "665f1c2e8b3a4d0012345678",
        "title": "Task Tracker",
        "slug": "task-tracker",
        "content": [],
        "futureImprovements": [],
        "links": [{ "name": "Live demo", "url": "https://example.com/task-tracker" }],
        "metadata": {
          "publishedDate": "2026-04-04T10:00:00.000Z",
          "lastModified": "2026-04-04T10:00:00.000Z",
          "featured": false,
          "trending": false,
          "views": 0,
          "likes": 0
        },
        "isActive": true,
        "createdAt": "2026-04-04T10:00:00.000Z",
        "updatedAt": "2026-04-04T10:00:00.000Z",
        "__v": 0
      }
    ],
    "recentSkills": [
      {
        "_id": "665f1c2e8b3a4d00abcdef06",
        "name": "TypeScript",
        "category": "language",
        "createdAt": "2026-04-05T10:00:00.000Z",
        "updatedAt": "2026-04-05T10:00:00.000Z",
        "__v": 0
      }
    ],
    "recentTestimonials": [
      {
        "_id": "665f1c2e8b3a4d00abcdef01",
        "user_id": "665f1c2e8b3a4d0012345678",
        "name": "Priya Sharma",
        "description": "Delivered our dashboard ahead of schedule.",
        "rating": 5,
        "testimonial_date": "2026-03-15T00:00:00.000Z",
        "createdAt": "2026-04-08T06:09:30.000Z",
        "updatedAt": "2026-04-08T06:09:30.000Z",
        "__v": 0
      }
    ]
  },
  "timeStamp": "2026-04-08T06:10:00.000Z",
  "path": "/api/v1/analytics/recent-data"
}
```

All six keys are always present. A collection with no matching records returns `[]`.

### Error responses

| Status | Message | When |
| --- | --- | --- |
| `400` | `User not found` | The JWT's user no longer exists |
| `400` | `Invalid user` | The JWT `sub` is not a valid ObjectId |
| `401` | `Authentication required.` | Missing bearer token |
| `401` | `Invalid or expired token.` | Invalid or expired token |
| `500` | `Failed to load recent data: <error message>` | Database failure |

---

## Status code summary

| Endpoint | Case | HTTP | `success` | Message |
| --- | --- | --- | --- | --- |
| All | Fetched | `200` | `true` | `Request successful` |
| All | Unknown or invalid user | `400` | `false` | `User not found` or `Invalid user` |
| All | Missing or invalid JWT | `401` | `false` | `Authentication required.` or `Invalid or expired token.` |
| Profile data | Unexpected failure | `500` | `false` | `Failed to load data count: ...` |
| Insights | Unexpected failure | `500` | `false` | `Failed to load insights data: ...` |
| Recent data | Unexpected failure | `500` | `false` | `Failed to load recent data: ...` |

---

## Current behavior

1. **Ownership.** The server takes the user id from the JWT. `profile-data` and `recent-data` filter achievements, blogs, experiences, projects, and testimonials by `user_id`. Skills have no owner, so every user sees the same skill data.
2. **User check.** Every endpoint confirms that the user exists. A still-valid JWT for a deleted user gets `400 User not found`.
3. **Insights filter mismatch.** `insights` queries `userId` on testimonials, blogs, and projects. Those schemas define `user_id`. Mongoose keeps the unknown filter by default, so only legacy documents that happen to contain `userId` can match.
4. **Sorting and limits.** Each `recent-data` list is sorted by `createdAt` descending and capped at five. The limit is fixed. Editing a record does not move it up, and dates such as `testimonial_date` or `start_date` are ignored.
5. **Inactive records.** Counts and recent lists include inactive blogs and projects. `GET /api/v1/project` lists only active projects, so the analytics project count can be higher.
6. **Payload size.** `recent-data` applies no projection, so blog and project items include their full `content`.
7. **Filtering.** There are no DTOs, search, or date ranges. Query parameters are ignored.
8. **Side effects.** None. Results are computed live on each request with no caching. Queries run in parallel, and one failure fails the whole response.
9. **Response message.** The service returns plain objects, so every success message is the default `Request successful`.
