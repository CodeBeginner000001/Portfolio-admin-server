import { ServiceUnavailableException } from '@nestjs/common';

export class SqsConfigurationMissingException extends ServiceUnavailableException {
  constructor() {
    super({
      message: 'Email service is not configured.',
      error: 'Service Unavailable',
    });
  }
}

export class SqsPublishException extends ServiceUnavailableException {
  constructor() {
    super({
      message: 'Failed to queue email.',
      error: 'Service Unavailable',
    });
  }
}
