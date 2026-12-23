import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['dev', 'development', 'production', 'prod'])
    .default('dev'),

  PORT: z.coerce.number().int().positive().default(4000),

  API_PREFIX: z.string().default('api/v1'),

  CLIENT_URL: z.string().min(1),

  DB_URL: z.string().min(1),

  MONGO_CONNECT_TIMEOUT_SECONDS: z.coerce.number().positive().default(10),
  MONGO_MAX_RETRIES: z.coerce.number().int().min(0).default(5),
  MONGO_RETRY_DELAY_SECONDS: z.coerce.number().positive().default(3),
  MONGO_COOLDOWN_SECONDS: z.coerce.number().positive().default(30),

  MONGO_DEV_DB_NAME: z.string().default('dev'),
  MONGO_PROD_DB_NAME: z.string().optional(),

  ENCRYPTION_SECRET: z.string().min(1),

  GITHUB_USERNAME: z.string().default(''),
  GITHUB_TOKEN: z.string().default(''),

  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),

  CLOUDINARY_MAX_RETRIES: z.coerce.number().int().min(0).default(5),
  CLOUDINARY_RETRY_DELAY_SECONDS: z.coerce.number().positive().default(3),
  CLOUDINARY_COOLDOWN_SECONDS: z.coerce.number().positive().default(30),
});

export function validateEnv(config: Record<string, unknown>) {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    const errors = result.error.issues
      .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');

    throw new Error(`Environment validation failed:\n${errors}`);
  }

  return result.data;
}