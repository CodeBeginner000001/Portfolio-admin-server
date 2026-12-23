import { configDefaults } from "./config.constants";

export default () => ({
    app: {
        env: process.env.NODE_ENV ?? configDefaults.app.env,
        port: Number(process.env.PORT ?? configDefaults.app.port),
        apiPrefix: process.env.API_PREFIX ?? configDefaults.app.apiPrefix,
        clientUrl: process.env.CLIENT_URL ?? configDefaults.app.clientUrl
    },
    mongo: {
        url: process.env.DB_URL ?? configDefaults.mongo.url,
        connectTimeoutSeconds: Number(process.env.MONGO_CONNECT_TIMEOUT_SECONDS ?? configDefaults.mongo.connectTimeoutSeconds),
        maxRetries: Number(process.env.MONGO_MAX_RETRIES ?? configDefaults.mongo.maxRetries),
        retryDelaySeconds: Number(process.env.MONGO_RETRY_DELAY_SECONDS ?? configDefaults.mongo.retryDelaySeconds),
        cooldownSeconds: Number(process.env.MONGO_COOLDOWN_SECONDS ?? configDefaults.mongo.cooldownSeconds),
        devDbName: process.env.MONGO_DEV_DB_NAME ?? configDefaults.mongo.devDbName,
        prodDbName: process.env.MONGO_PROD_DB_NAME ?? ''
    },
    encryption: {
        secret: process.env.ENCRYPTION_SECRET ?? ''
    },
    github: {
        username: process.env.GITHUB_USERNAME ?? '',
        token: process.env.GITHUB_TOKEN ?? '',
    },
    cloudinary: {
        cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
        apiKey: process.env.CLOUDINARY_API_KEY ?? '',
        apiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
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
    }
})