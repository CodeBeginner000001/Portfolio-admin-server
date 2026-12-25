import { configDefaults } from './config.constants';
// we can use this file to define the default values for our config variables.
// It merges the default values with the environment variables defined in the .env file.
// This way, we can have a single source of truth for our config variables and their default values.
export default () => {
  const environment = process.env.NODE_ENV ?? configDefaults.app.env;
  const databaseName =
    environment === 'prod'
      ? (process.env.MONGO_PROD_DB_NAME as string)
      : (process.env.MONGO_DEV_DB_NAME ?? configDefaults.mongo.devDbName);

  const mongoUrl =
    environment === 'prod'
      ? process.env.MONGO_PROD_URL
      : (process.env.MONGO_DEV_URL ?? configDefaults.mongo.devDbUrl);

  const clientUrl =
    environment === 'prod'
      ? process.env.CLIENT_URL
      : configDefaults.app.clientUrl;

  return {
    app: {
      env: environment,
      port: Number(process.env.PORT ?? configDefaults.app.port),
      apiPrefix: process.env.API_PREFIX ?? configDefaults.app.apiPrefix,
      clientUrl,
    },
    mongo: {
      url: mongoUrl,
      connectTimeoutSeconds: Number(
        process.env.MONGO_CONNECT_TIMEOUT_SECONDS ??
          configDefaults.mongo.connectTimeoutSeconds,
      ),
      maxRetries: Number(
        process.env.MONGO_MAX_RETRIES ?? configDefaults.mongo.maxRetries,
      ),
      retryDelaySeconds: Number(
        process.env.MONGO_RETRY_DELAY_SECONDS ??
          configDefaults.mongo.retryDelaySeconds,
      ),
      cooldownSeconds: Number(
        process.env.MONGO_COOLDOWN_SECONDS ??
          configDefaults.mongo.cooldownSeconds,
      ),
      databaseName,
    },
    encryption: {
      secret: process.env.ENCRYPTION_SECRET ?? '',
    },
    github: {
      username: process.env.GITHUB_USERNAME ?? '',
      token: process.env.GITHUB_TOKEN ?? '',
    },
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
      apiKey: process.env.CLOUDINARY_API_KEY ?? '',
      apiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
      defaultResourceType:
        process.env.CLOUDINARY_DEFAULT_RESOURCE_TYPE ??
        configDefaults.cloudinary.defaultResourceType,
      maxUploadCount: Number(
        process.env.CLOUDINARY_MAX_UPLOAD_COUNT ??
          configDefaults.cloudinary.maxUploadCount,
      ),
      uploadBaseUrl:
        process.env.CLOUDINARY_UPLOAD_BASE_URL ??
        configDefaults.cloudinary.uploadBaseUrl,
      maxRetries: Number(
        process.env.CLOUDINARY_MAX_RETRIES ??
          configDefaults.cloudinary.maxRetries,
      ),
      retryDelaySeconds: Number(
        process.env.CLOUDINARY_RETRY_DELAY_SECONDS ??
          configDefaults.cloudinary.retryDelaySeconds,
      ),
      cooldownSeconds: Number(
        process.env.CLOUDINARY_COOLDOWN_SECONDS ??
          configDefaults.cloudinary.cooldownSeconds,
      ),
    },
  };
};
