import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import appConfig from './app.config';
import { validateEnv } from './env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      // Configure the global configuration module
      isGlobal: true, // Make the configuration module available globally in the application
      envFilePath: '.env', // Specify the path to the .env file that contains environment variables
      load: [appConfig], // Load the configuration from the appConfig function, which merges default values with environment variables
      validate: validateEnv, // Validate the environment variables using the validateEnv function
    }),
  ],
})
export class AppConfigModule {}
