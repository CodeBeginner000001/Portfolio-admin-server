import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';

export class AlreadySignedInException extends ConflictException {
  constructor() {
    super({
      message: 'You are already signed in.',
      error: 'Conflict',
    });
  }
}

export class InvalidCredentialsException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Invalid email or password',
      error: 'Unauthorized',
    });
  }
}

export class OtpRateLimitException extends HttpException {
  constructor(message: string, retryAfter: number) {
    super(
      {
        message,
        error: 'Too Many Requests',
        retryAfter: Math.max(1, Math.ceil(retryAfter)),
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

export class InvalidOtpException extends UnauthorizedException {
  constructor(message = 'Invalid or expired OTP.') {
    super({ message, error: 'Unauthorized' });
  }
}

export class InvalidResetTokenException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Invalid or expired password reset token.',
      error: 'Unauthorized',
    });
  }
}

export class PasswordMismatchException extends BadRequestException {
  constructor() {
    super({
      message: 'Password and confirm password do not match.',
      error: 'Bad Request',
    });
  }
}

export class OtpUnavailableException extends ServiceUnavailableException {
  constructor() {
    super({
      message: 'OTP authentication is currently unavailable.',
      error: 'Service Unavailable',
    });
  }
}
