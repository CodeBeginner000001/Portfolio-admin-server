# Configuration Flow

This document explains how environment variables reach application code in the Portfolio Server. See [nestjs-lifecycle.md](./nestjs-lifecycle.md) for the rest of startup and [auth.md](./auth.md) for authentication behavior.

## Overview

```mermaid
flowchart TD
    EnvFile[.env file] --> Merge[ConfigModule.forRoot merges inputs]
    Shell[Process environment] --> Merge
    Merge --> Validate[validateEnv with Zod schema]
    Validate -->|Invalid| Stop[Startup fails]
    Validate -->|Valid| ProcessEnv[Validated values copied to process.env]
    ProcessEnv --> Factory[app.config.ts builds nested config]
    Defaults[config.constants.ts defaults] --> Factory
    Factory --> Service[ConfigService]
    Service --> Consumers[Services, guards, modules, main.ts]
```

| File | Responsibility |
| --- | --- |
| `.env` | Local environment values. Ignored by Git. |
| `.env.example` | Template for creating `.env`. |
| `src/config/config.module.ts` | Registers `ConfigModule` and wires the other pieces together. |
| `src/config/env.validation.ts` | Validates variables and enforces production requirements. |
| `src/config/config.constants.ts` | Holds default values in `configDefaults`. |
| `src/config/app.config.ts` | Maps variables to a nested configuration object. |
| `src/config/cors.config.ts` | Builds CORS options from `app.clientUrl`. |

## 1. Registration

`AppModule` imports `AppConfigModule`, which calls `ConfigModule.forRoot()`:

```ts
ConfigModule.forRoot({
  isGlobal: true,
  envFilePath: '.env',
  load: [appConfig],
  validate: validateEnv,
}),
```

`isGlobal: true` makes `ConfigService` injectable in every module without importing `AppConfigModule` again.

## 2. Loading variables

`ConfigModule` parses `.env` with dotenv. The path is relative to the working directory, so start the server from the `server` folder. A missing `.env` file is skipped.

The parsed values are merged with the existing process environment. **Variables already set in the shell or by the hosting platform override `.env`.**

## 3. Validation

`validateEnv()` checks the merged variables against a Zod schema.

- Every variable is optional in `dev`. `NODE_ENV` accepts only `dev` or `prod` and defaults to `dev`.
- Numeric variables are coerced with `z.coerce.number()` and checked against their limits.
- In `prod`, `superRefine()` requires every variable marked **Yes** in the reference below.
- On failure, `validateEnv()` throws `Environment validation failed:` followed by each issue, and the server does not start.

After validation, `ConfigModule` keeps the typed result and copies any missing keys into `process.env`. Values in `process.env` are always strings.

`z.object()` drops unknown keys. A `.env` variable that is absent from the schema never reaches `process.env`.

## 4. Building the configuration object

The factory in `src/config/app.config.ts` reads `process.env` and returns a nested object grouped into `app`, `mongo`, `encryption`, `aws`, `auth`, `jwt`, `otp`, `github`, and `cloudinary`.

```ts
port: Number(process.env.PORT ?? configDefaults.app.port),
```

- `??` applies a fallback only when the variable is unset.
- `Number()` converts numeric strings, because the factory reads `process.env` rather than the typed Zod result.
- Optional credentials fall back to an empty string.

### Environment-dependent values

| Config key | `dev` | `prod` |
| --- | --- | --- |
| `mongo.url` | `MONGO_DEV_URL` or `mongodb://localhost:27017` | `MONGO_PROD_URL` |
| `mongo.databaseName` | `MONGO_DEV_DB_NAME` or `dev` | `MONGO_PROD_DB_NAME` |
| `app.clientUrl` | Always `http://localhost:3000, *` | `CLIENT_URL` |

`CLIENT_URL` is ignored in `dev`.

## 5. Reading configuration

`ConfigService.get()` looks up a key in this order:

1. The nested object from `app.config.ts`, using dot notation such as `app.port`.
2. The validated Zod result, using the original name such as `PORT`.
3. `process.env`.
4. The default passed to `get()`, or `undefined`.

Use `getOrThrow()` for required values and `get()` for optional ones. `getOrThrow()` throws only when the value is `undefined`, so an empty string passes. The generic in `get<number>()` is a compile-time hint and does not convert the value.

### In a service or guard

```ts
constructor(private readonly configService: ConfigService) {
  this.maxAttempts = configService.getOrThrow<number>('otp.maxAttempts');
}
```

### In a module factory

```ts
JwtModule.registerAsync({
  inject: [ConfigService],
  useFactory: (configService: ConfigService) => ({
    secret: configService.getOrThrow<string>('jwt.secret'),
    // ...
  }),
}),
```

### During bootstrap

```ts
const configService = app.get(ConfigService);
await app.listen(configService.getOrThrow<number>('app.port'));
```

## Example: `OTP_ATTEMPTS`

1. `.env` contains `OTP_ATTEMPTS=5`.
2. `validateEnv()` confirms it is a positive integer.
3. `process.env.OTP_ATTEMPTS` is set to `"5"`.
4. `app.config.ts` produces `{ otp: { maxAttempts: 5 } }`.
5. `OtpService` reads the number `5` with `getOrThrow<number>('otp.maxAttempts')`.

## Variable reference

### Application

| Variable | Config key | Default | Required in prod |
| --- | --- | --- | --- |
| `NODE_ENV` | `app.env` | `dev` | No (selects prod) |
| `PORT` | `app.port` | `4000` | Yes |
| `API_PREFIX` | `app.apiPrefix` | `api/v1` | Yes |
| `CLIENT_URL` | `app.clientUrl` | `http://localhost:3000, *` (dev only) | Yes |

Consumers: `src/main.ts`, `logStartupInfo()`, `MongoService`, `getCorsOptions()`, and `OtpService` for reset links.

### MongoDB

| Variable | Config key | Default | Required in prod |
| --- | --- | --- | --- |
| `MONGO_DEV_URL` | `mongo.url` | `mongodb://localhost:27017` | No |
| `MONGO_DEV_DB_NAME` | `mongo.databaseName` | `dev` | No |
| `MONGO_PROD_URL` | `mongo.url` | None | Yes |
| `MONGO_PROD_DB_NAME` | `mongo.databaseName` | None | Yes |
| `MONGO_CONNECT_TIMEOUT_SECONDS` | `mongo.connectTimeoutSeconds` | `10` | Yes |
| `MONGO_MAX_RETRIES` | `mongo.maxRetries` | `5` | Yes |
| `MONGO_RETRY_DELAY_SECONDS` | `mongo.retryDelaySeconds` | `3` | Yes |
| `MONGO_COOLDOWN_SECONDS` | `mongo.cooldownSeconds` | `30` | Yes |

Consumers: `MongoService` and `logStartupInfo()`. `MongoService` converts seconds to milliseconds and raises `maxRetries` to at least `1`. A database name inside the URL is ignored in favor of `mongo.databaseName`.

### Security and authentication

| Variable | Config key | Default | Required in prod |
| --- | --- | --- | --- |
| `ENCRYPTION_SECRET` | `encryption.secret` | `''` | Yes |
| `JWT_SECRET` | `jwt.secret` | `ENCRYPTION_SECRET`, then `'dev-jwt-secret'` | Yes |
| `JWT_EXPIRES_IN` | `jwt.expiresIn` | `7d` | No |
| `SUPPORT_EMAIL` | `auth.supportEmail` | `''` | No |
| `RESEND_COOLDOWN_SECOND` | `otp.resendCooldownSeconds` | `30` | No |
| `OTP_ATTEMPTS` | `otp.maxAttempts` | `5` | No |
| `OTP_EXPIRATION_MINUTES` | `otp.expirationMinutes` | `5` | No |
| `RESET_TOKEN_EXPIRATION_MINUTES` | `otp.resetTokenExpirationMinutes` | `15` | No |

- `UserService` decodes `encryption.secret` as hex for AES-256-GCM, which needs a 64-character hex key. The schema only checks that it is non-empty.
- `AuthModule` and `AuthService` read both JWT keys. `JwtAuthGuard` reads `jwt.secret`.
- `NotificationService` reads `auth.supportEmail`, and `OtpService` reads the `otp.*` keys.

### AWS SQS

| Variable | Config key | Default | Required in prod |
| --- | --- | --- | --- |
| `AWS_REGION` | `aws.region` | `''` | No |
| `AWS_SQS_EMAIL_QUEUE_URL` | `aws.sqsEmailQueueUrl` | `''` | No |
| `AWS_ACCESS_KEY_ID` | `aws.accessKeyId` | `''` | No |
| `AWS_SECRET_ACCESS_KEY` | `aws.secretAccessKey` | `''` | No |

`SqsService` is enabled when both the region and queue URL are set. Without both access keys, it uses the default AWS credential chain.

### Cloudinary and GitHub

| Variable | Config key | Default | Required in prod |
| --- | --- | --- | --- |
| `CLOUDINARY_CLOUD_NAME` | `cloudinary.cloudName` | `''` | Yes |
| `CLOUDINARY_API_KEY` | `cloudinary.apiKey` | `''` | Yes |
| `CLOUDINARY_API_SECRET` | `cloudinary.apiSecret` | `''` | Yes |
| `CLOUDINARY_DEFAULT_RESOURCE_TYPE` | `cloudinary.defaultResourceType` | `image` | Yes |
| `CLOUDINARY_MAX_UPLOAD_COUNT` | `cloudinary.maxUploadCount` | `20` | Yes |
| `CLOUDINARY_UPLOAD_BASE_URL` | `cloudinary.uploadBaseUrl` | `https://api.cloudinary.com/v1_1` | Yes |
| `CLOUDINARY_MAX_RETRIES` | `cloudinary.maxRetries` | `5` | Yes |
| `CLOUDINARY_RETRY_DELAY_SECONDS` | `cloudinary.retryDelaySeconds` | `3` | Yes |
| `CLOUDINARY_COOLDOWN_SECONDS` | `cloudinary.cooldownSeconds` | `30` | Yes |
| `GITHUB_USERNAME` | `github.username` | `''` | No |
| `GITHUB_TOKEN` | `github.token` | `''` | No |

`CloudinaryService` reads the credentials and retry settings. It also reads the raw `NODE_ENV` key for logging.

## Adding a new variable

1. Add the variable to `.env` and `.env.example`.
2. Declare it in `envSchema` in `src/config/env.validation.ts`. Add it to `requriedProdVariable` if production must set it.
3. Add a default to `configDefaults` in `src/config/config.constants.ts` when one is needed.
4. Map it in `src/config/app.config.ts`, wrapping numbers in `Number()`.
5. Read it through `ConfigService` using its dotted key.
6. Restart the server. Configuration is built once at startup.

## Current limitations

- Copying `.env.example` unchanged fails validation because `MONGO_PROD_DB_NAME` and `JWT_SECRET` are blank. Fill them in or comment them out.
- `.env.example` uses `DB_URL`, which is not in the schema and is dropped. Use `MONGO_DEV_URL` or `MONGO_PROD_URL`.
- An empty `MONGO_MAX_RETRIES` or `CLOUDINARY_MAX_RETRIES` is coerced to `0`.
- `API_PREFIX` only affects the startup log. Controllers hardcode `api/v1`.
- `CLOUDINARY_DEFAULT_RESOURCE_TYPE`, `CLOUDINARY_MAX_UPLOAD_COUNT`, and `CLOUDINARY_UPLOAD_BASE_URL` have no effect. `CloudinaryService` and `cloudinary.dto.ts` read these settings directly from `configDefaults`.
- `github.*` and `configDefaults.client.url` are defined but unused.
- `getClientOrigins()` splits on `', '`, so multiple origins need a space after each comma.
- `logStartupInfo()` prints the full MongoDB URL, including any credentials in it.
