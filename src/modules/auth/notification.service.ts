import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SqsService } from '../../services/aws/sqs/sqs.service';
import { renderForgotPasswordOtpEmail } from './template/forgot-password-otp.template';
import { renderLoginOtpEmail } from './template/login-otp.template';
import { renderPasswordChangedEmail } from './template/password-changed.template';
import { renderResetPasswordLinkEmail } from './template/reset-password-link.template';

export interface OtpNotificationParams {
  email: string;
  name: string;
  otp: string;
  expirationMinutes: number;
  requestId: string;
}

export interface ResetPasswordLinkNotificationParams {
  email: string;
  name: string;
  requestId: string;
  resetUrl: string;
  resetTokenExpirationMinutes: number;
}

@Injectable()
export class NotificationService {
  constructor(
    private readonly sqsService: SqsService,
    private readonly configService: ConfigService,
  ) {}

  async queueLoginOtp(params: OtpNotificationParams): Promise<void> {
    await this.sqsService.sendMail({
      type: 'VERIFY_EMAIL',
      to: params.email,
      subject: 'Your Portfolio Admin login code',
      html: renderLoginOtpEmail({
        ...params,
        supportEmail: this.supportEmail(),
      }),
      requestId: params.requestId,
    });
  }

  async queueForgotPasswordOtp(params: OtpNotificationParams): Promise<void> {
    await this.sqsService.sendMail({
      type: 'FORGOT_PASSWORD',
      to: params.email,
      subject: 'Your Portfolio Admin password reset code',
      html: renderForgotPasswordOtpEmail({
        ...params,
        supportEmail: this.supportEmail(),
      }),
      requestId: params.requestId,
    });
  }

  async queuePasswordResetLink(
    params: ResetPasswordLinkNotificationParams,
  ): Promise<void> {
    await this.sqsService.sendMail({
      type: 'FORGOT_PASSWORD',
      to: params.email,
      subject: 'Reset your Portfolio Admin password',
      html: renderResetPasswordLinkEmail({
        ...params,
        supportEmail: this.supportEmail(),
      }),
      requestId: params.requestId,
    });
  }

  async queuePasswordChangedEmail(params: {
    email: string;
    name: string;
    changedAt: Date;
  }): Promise<void> {
    await this.sqsService.sendMail({
      type: 'RESET_PASSWORD',
      to: params.email,
      subject: 'Your Portfolio Admin password has been changed',
      html: renderPasswordChangedEmail({
        ...params,
        supportEmail: this.supportEmail(),
      }),
    });
  }

  private supportEmail(): string | undefined {
    return this.configService.get<string>('auth.supportEmail') || undefined;
  }
}
