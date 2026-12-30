# NestJS Lifecycle

This document describes the application and HTTP request lifecycle shared by the Portfolio Server. For authentication-specific behavior, see [auth.md](./auth.md), which includes one walkthrough of `POST /api/v1/auth/login`.

## Application startup

1. `src/main.ts` creates the NestJS application on Express with buffered logs.
2. `AppConfigModule` loads `.env`, validates environment variables with `src/config/env.validation.ts`, and exposes configuration from `src/config/app.config.ts`.
3. NestJS constructs modules and injects their dependencies.
4. `MongoService.onModuleInit()` connects to MongoDB, retrying when the connection fails.
5. `CloudinaryService.onModuleInit()` configures Cloudinary and starts a connectivity check if credentials are present.
6. `SqsService` creates its AWS client lazily when the first email is queued.
7. The application installs `AppLogger`, the global `ValidationPipe`, and CORS, then listens on the configured port.

## Request lifecycle

```mermaid
flowchart TD
    Client[Client] --> Express[Express and CORS]
    Express --> Middleware[RequestContextMiddleware]
    Middleware --> Guards[Global JwtAuthGuard and route guards]
    Guards --> Logging[LoggingInterceptor starts]
    Logging --> Success[SuccessResponseInterceptor starts]
    Success --> Pipes[ValidationPipe]
    Pipes --> Controller[Controller]
    Controller --> Service[Service]
    Service --> Data[MongoDB or external service]
    Data --> Wrap[SuccessResponseInterceptor wraps response]
    Wrap --> LogSuccess[LoggingInterceptor logs success]
    LogSuccess --> Response[Client response]
    Guards -->|Error| Filter[AllExceptionsFilter]
    Pipes -->|Error| Filter
    Controller -->|Error| Filter
    Service -->|Error| Filter
    Filter --> Response
```

## 1. Express, CORS, and routing

Express parses incoming request bodies. CORS is configured in `src/main.ts` using `getCorsOptions()` from `src/config/cors.config.ts`, which reads `CLIENT_URL` and enables credentials.

Controllers declare their full paths, such as `@Controller('api/v1/auth')`. The application does not call `setGlobalPrefix()`.

## 2. Middleware

`AppModule` applies `RequestContextMiddleware` from `src/middleware/request-context.middleware.ts` to every route.

- `req.startTime` records the request start time.
- `req.clientIp` comes from `x-forwarded-for`, then `req.ip`, then the socket address.

## 3. Guards

In NestJS, guards run after middleware and before interceptors.

`JwtAuthGuard` (`src/guards/jwt-auth.guard.ts`) is registered globally through `APP_GUARD` in `AuthModule`. It uses `Reflector` to check route metadata in this order:

1. `@GuestOnly()` (`src/decorators/guest-only.decorator.ts`): used on the login OTP routes. The guard throws `409` when the request carries a valid JWT. Requests with a missing, invalid, or expired token pass through.
2. `@Public()` (`src/decorators/public.decorator.ts`): public routes pass through.
3. All other routes need a valid `Authorization: Bearer` token, or the guard throws `401`. On success, the guard attaches the authenticated user to the request.

`AuthModule` exports nothing, and feature modules do not import it. See [auth.md](./auth.md#protected-and-public-routes) for the route list.

## 4. Interceptors

`src/app.module.ts` registers global interceptors through `APP_INTERCEPTOR`:

1. `LoggingInterceptor` (`src/interceptors/logging.interceptor.ts`) logs the incoming request, then logs success or failure with the status code and duration.
2. `SuccessResponseInterceptor` (`src/interceptors/success-response.interceptor.ts`) wraps the returned value.

Requests enter interceptors in registration order. Responses leave in reverse order: the success interceptor formats the response before the logging interceptor records success.

## 5. Validation pipes

The global `ValidationPipe` in `src/main.ts` validates body, query, and path parameters that use DTO classes.

| Option | Value | Effect |
| --- | --- | --- |
| `whitelist` | `true` | Removes properties without validation decorators |
| `forbidNonWhitelisted` | `true` | Rejects unknown properties with `400` |
| `transform` | `true` | Converts input into DTO instances |
| `stopAtFirstError` | `false` | Collects validation errors across fields |

Validation messages are collected by `src/utils/validation-error.ts`. If validation fails, the controller method is skipped.

## 6. Controllers and services

Controllers receive validated input and delegate to services. User-scoped handlers read the authenticated user with `@CurrentUser()` (`src/decorators/current-user.decorator.ts`) and pass `user.userId` to the service. Services implement business logic and access MongoDB through Mongoose models or call external services such as Cloudinary, GitHub, and AWS SQS.

POST handlers return `201 Created` by default unless `@HttpCode()` specifies another status.

## 7. Success responses

`SuccessResponseInterceptor` returns:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Request successful",
  "data": {},
  "timeStamp": "2026-04-08T06:09:30.000Z",
  "path": "/api/v1/example"
}
```

If the handler already returns an object with `success: true`, the interceptor preserves its fields and adds missing metadata. HTML responses from the root health endpoint pass through unchanged. Handlers that write directly to the Express response, such as resume downloads, send their own response.

## 8. Errors

`AllExceptionsFilter` is registered globally through `APP_FILTER` in `src/app.module.ts`. It converts errors into:

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request",
  "timeStamp": "2026-04-08T06:09:30.000Z",
  "path": "/api/v1/example"
}
```

- `HttpException` values retain their status and message.
- Errors that are not HTTP exceptions become `500 Internal Server Error`.
- Many services use `handleError()` from `src/utils/error-handler.ts`, which logs and rethrows HTTP exceptions and converts other errors into a `500` containing the original error message.
- When an exception includes `retryAfter`, the filter adds that value in seconds to the JSON body and sets the `Retry-After` response header.

Errors raised during interceptors, pipes, or handlers are logged by `LoggingInterceptor` before reaching the exception filter. Guard errors occur before interceptors start and go directly to the filter.

## Application shutdown

When NestJS closes the application:

- `SqsService.onModuleDestroy()` destroys the SQS client.
- `MongoService.onApplicationShutdown()` closes the MongoDB connection.
- `CloudinaryService.onApplicationShutdown()` stops its connectivity retry loop.

`src/main.ts` does not currently call `enableShutdownHooks()`. These hooks run when the application is closed through `app.close()`.
