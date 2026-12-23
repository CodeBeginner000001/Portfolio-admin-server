export const configDefaults = {
  app: {
    env: 'dev',
    port: 4000,
    apiPrefix: 'api/v1',
    clientUrl: 'http://localhost:3000'
  },
  mongo: {
    url: 'mongodb://localhost:27017',
    connectTimeoutSeconds: 10,
    maxRetries: 5,
    retryDelaySeconds: 3,
    cooldownSeconds: 30,
    devDbName: 'dev'
  },
  cloudinary: {
    defaultResourceType: 'image',
    maxUploadCount: 20,
    uploadBaseUrl: 'https://api.cloudinary.com/v1_1',
    maxRetries: 5,
    retryDelaySeconds: 3,
    cooldownSeconds: 30
  },
} as const;
