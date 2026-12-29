import { z } from 'zod';
const envSchema = z
  .object({
    NODE_ENV: z.enum(['dev', 'prod']).default('dev'),

    PORT: z.coerce.number().int().positive().optional(),

    API_PREFIX: z.string().optional(),

    CLIENT_URL: z.string().min(1).optional(),

    MONGO_CONNECT_TIMEOUT_SECONDS: z.coerce.number().positive().optional(),
    MONGO_MAX_RETRIES: z.coerce.number().int().min(0).optional(),
    MONGO_RETRY_DELAY_SECONDS: z.coerce.number().positive().optional(),
    MONGO_COOLDOWN_SECONDS: z.coerce.number().positive().optional(),

    MONGO_DEV_DB_NAME: z.string().min(3).optional(),
    MONGO_PROD_DB_NAME: z.string().min(3).optional(),
    MONGO_DEV_URL: z.string().url().optional(),
    MONGO_PROD_URL: z.string().url().optional(),

    ENCRYPTION_SECRET: z.string().min(1).optional(),

    GITHUB_USERNAME: z.string().optional(),
    GITHUB_TOKEN: z.string().optional(),

    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
    CLOUDINARY_DEFAULT_RESOURCE_TYPE: z.string().optional(),
    CLOUDINARY_MAX_UPLOAD_COUNT: z.coerce.number().int().min(1).optional(),
    CLOUDINARY_UPLOAD_BASE_URL: z.string().url().optional(),
    CLOUDINARY_MAX_RETRIES: z.coerce.number().int().min(0).optional(),
    CLOUDINARY_RETRY_DELAY_SECONDS: z.coerce.number().positive().optional(),
    CLOUDINARY_COOLDOWN_SECONDS: z.coerce.number().positive().optional(),

    AWS_REGION: z.string().min(1).optional(),
    AWS_ACCESS_KEY_ID: z.string().min(1).optional(),
    AWS_SECRET_ACCESS_KEY: z.string().min(1).optional(),
    AWS_SQS_EMAIL_QUEUE_URL: z.string().url().optional(),
    SUPPORT_EMAIL: z.string().email().optional(),

    JWT_SECRET: z.string().min(1).optional(),
    JWT_EXPIRES_IN: z.string().min(1).optional(),
    RESEND_COOLDOWN_SECOND: z.coerce.number().int().positive().optional(),
    OTP_ATTEMPTS: z.coerce.number().int().positive().optional(),
    OTP_EXPIRATION_MINUTES: z.coerce.number().int().positive().optional(),
    RESET_TOKEN_EXPIRATION_MINUTES: z.coerce
      .number()
      .int()
      .positive()
      .optional(),
  })
  .superRefine((config, ctx) => {
    if (config.NODE_ENV !== 'prod') return;
    const requriedProdVariable = [
      'NODE_ENV',
      'PORT',
      'API_PREFIX',
      'CLIENT_URL',
      'MONGO_CONNECT_TIMEOUT_SECONDS',
      'MONGO_MAX_RETRIES',
      'MONGO_RETRY_DELAY_SECONDS',
      'MONGO_COOLDOWN_SECONDS',
      'MONGO_PROD_DB_NAME',
      'MONGO_PROD_URL',
      'ENCRYPTION_SECRET',
      'JWT_SECRET',
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET',
      'CLOUDINARY_DEFAULT_RESOURCE_TYPE',
      'CLOUDINARY_MAX_UPLOAD_COUNT',
      'CLOUDINARY_UPLOAD_BASE_URL',
      'CLOUDINARY_MAX_RETRIES',
      'CLOUDINARY_RETRY_DELAY_SECONDS',
      'CLOUDINARY_COOLDOWN_SECONDS',
    ] as const;

    for (const variable of requriedProdVariable) {
      if (
        config[variable] === undefined ||
        config[variable] === null ||
        config[variable] === ''
      ) {
        ctx.addIssue({
          code: 'custom',
          field: variable,
          message: `This ${variable} is required in production environment`,
        });
      }
    }
  });
export function validateEnv(config: Record<string, unknown>) {
  const result = envSchema.safeDecode(config);

  if (!result.success) {
    const errors = result.error.issues
      .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');

    throw new Error(`Environment validation failed:\n${errors}`);
  }

  return result.data;
}
