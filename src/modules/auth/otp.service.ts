import { HttpException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { Model } from 'mongoose';
import {
  AuthOtp,
  AuthOtpDocument,
  OtpPurpose,
} from '../../schema/auth-otp.schema';
import { User, UserDocument } from '../../schema/user.schema';
import { SqsService } from '../../services/aws/sqs/sqs.service';
import {
  hashOtp,
  hashPassword,
  hashToken,
  normalizeEmail,
  verifyOtp,
} from '../../utils/auth';
import { handleError } from '../../utils/error-handler';
import { AuthService } from './auth.service';
import { ResetPasswordDto } from './common/auth.dto';
import {
  InvalidOtpException,
  InvalidResetTokenException,
  OtpRateLimitException,
  OtpUnavailableException,
  PasswordMismatchException,
} from './common/auth.exceptions';
import { NotificationService } from './notification.service';

const retryAfterSeconds = (until: Date, now: Date): number =>
  Math.max(1, Math.ceil((until.getTime() - now.getTime()) / 1000));

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly expirationMinutes: number;
  private readonly resetTokenExpirationMinutes: number;
  private readonly resendCooldownSeconds: number;
  private readonly maxAttempts: number;

  constructor(
    @InjectModel(AuthOtp.name)
    private readonly otpCollection: Model<AuthOtpDocument>,
    @InjectModel(User.name)
    private readonly userCollection: Model<UserDocument>,
    private readonly configService: ConfigService,
    private readonly notificationService: NotificationService,
    private readonly sqsService: SqsService,
    private readonly authService: AuthService,
  ) {
    this.expirationMinutes = configService.getOrThrow<number>(
      'otp.expirationMinutes',
    );
    this.resetTokenExpirationMinutes = configService.getOrThrow<number>(
      'otp.resetTokenExpirationMinutes',
    );
    this.resendCooldownSeconds = configService.getOrThrow<number>(
      'otp.resendCooldownSeconds',
    );
    this.maxAttempts = configService.getOrThrow<number>('otp.maxAttempts');
  }

  async send(rawEmail: string, purpose: OtpPurpose) {
    try {
      if (!this.sqsService.isConfigured()) {
        throw new OtpUnavailableException();
      }

      const email = normalizeEmail(rawEmail);
      const user = await this.userCollection.findOne({ email }).select('name');
      const now = new Date();
      const existing = await this.otpCollection.findOne({ email, purpose });

      if (existing?.lastSentAt) {
        const nextSend = new Date(
          existing.lastSentAt.getTime() + this.resendCooldownSeconds * 1000,
        );
        if (nextSend > now) {
          throw new OtpRateLimitException(
            'Please wait before requesting another OTP.',
            retryAfterSeconds(nextSend, now),
          );
        }
      }

      this.logger.log(
        user
          ? `Queueing ${purpose} OTP for ${email}`
          : `Skipping ${purpose} OTP email; no user for ${email}`,
      );

      const otp = String(randomInt(0, 1_000_000)).padStart(6, '0');
      const otpExpiresAt = new Date(
        now.getTime() + this.expirationMinutes * 60 * 1000,
      );

      await this.otpCollection.findOneAndUpdate(
        { email, purpose },
        {
          $set: {
            email,
            purpose,
            otpHash: await hashOtp(otp),
            otpExpiresAt,
            failedAttempts: 0,
            lastSentAt: now,
          },
          $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 },
        },
        { upsert: true, new: true },
      );

      if (user) {
        try {
          const requestId = randomUUID();
          if (purpose === 'login') {
            await this.notificationService.queueLoginOtp({
              email,
              name: user.name,
              otp,
              expirationMinutes: this.expirationMinutes,
              requestId,
            });
          } else {
            await this.notificationService.queueForgotPasswordOtp({
              email,
              name: user.name,
              otp,
              expirationMinutes: this.expirationMinutes,
              requestId,
            });
          }
        } catch {
          this.logger.error(`Failed to queue ${purpose} OTP email.`);
          await this.otpCollection.deleteOne({ email, purpose });
          throw new OtpUnavailableException();
        }
      }

      return {
        success: true,
        data: {
          expiresIn: this.expirationMinutes * 60,
          retryAfter: this.resendCooldownSeconds,
        },
        message: 'If that account exists, a code was sent.',
      };
    } catch (error) {
      handleError(error, 'Failed to send OTP');
    }
  }

  async resend(rawEmail: string, purpose: OtpPurpose) {
    return this.send(rawEmail, purpose);
  }

  async verify(rawEmail: string, otp: string, purpose: OtpPurpose) {
    try {
      const email = normalizeEmail(rawEmail);
      const state = await this.otpCollection.findOne({ email, purpose });
      const now = new Date();

      if (!state?.otpHash || !state.otpExpiresAt || state.otpExpiresAt <= now) {
        throw new InvalidOtpException();
      }

      if (state.failedAttempts >= this.maxAttempts) {
        throw new InvalidOtpException(
          'Too many incorrect OTP entries. Request a new OTP.',
        );
      }

      const matches = await verifyOtp(otp, state.otpHash);
      if (!matches) {
        state.failedAttempts += 1;
        if (state.failedAttempts >= this.maxAttempts) {
          state.otpHash = undefined;
          state.otpExpiresAt = undefined;
        }
        await state.save();

        const remaining = this.maxAttempts - state.failedAttempts;
        if (remaining > 0) {
          throw new InvalidOtpException(
            `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
          );
        }

        throw new InvalidOtpException(
          'Too many incorrect OTP entries. Request a new OTP.',
        );
      }

      const user = await this.userCollection
        .findOne({ email })
        .select('email name');
      if (!user?.email) {
        throw new InvalidOtpException();
      }

      if (purpose === 'login') {
        await this.otpCollection.deleteOne({ email, purpose });
        return this.authService.authSuccess(String(user._id), user.email);
      }

      if (!this.sqsService.isConfigured()) {
        throw new OtpUnavailableException();
      }

      const resetToken = randomBytes(32).toString('hex');
      state.failedAttempts = 0;
      state.resetTokenHash = hashToken(resetToken);
      state.resetTokenExpiresAt = new Date(
        now.getTime() + this.resetTokenExpirationMinutes * 60 * 1000,
      );
      await state.save();

      try {
        await this.notificationService.queuePasswordResetLink({
          email,
          name: user.name,
          requestId: randomUUID(),
          resetUrl: this.resetUrl(resetToken),
          resetTokenExpirationMinutes: this.resetTokenExpirationMinutes,
        });
      } catch {
        this.logger.error('Failed to queue password reset link email.');
        state.resetTokenHash = undefined;
        state.resetTokenExpiresAt = undefined;
        await state.save();
        throw new OtpUnavailableException();
      }

      state.otpHash = undefined;
      state.otpExpiresAt = undefined;
      await state.save();

      return {
        success: true,
        data: {
          expiresIn: this.resetTokenExpirationMinutes * 60,
        },
        message: 'If that account exists, a password reset link was sent.',
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      handleError(error, 'Failed to verify OTP');
    }
  }

  async resetPassword(body: ResetPasswordDto) {
    try {
      if (body.password !== body.confirmPassword) {
        throw new PasswordMismatchException();
      }

      const tokenHash = hashToken(body.resetToken);
      const pending = await this.otpCollection.findOne({
        purpose: 'reset',
        resetTokenHash: tokenHash,
      });

      if (
        !pending ||
        !pending.resetTokenExpiresAt ||
        pending.resetTokenExpiresAt.getTime() <= Date.now()
      ) {
        throw new InvalidResetTokenException();
      }

      const user = await this.userCollection.findOne({ email: pending.email });
      if (!user?.email) {
        throw new InvalidResetTokenException();
      }

      const passwordHash = await hashPassword(body.password);
      const updated = await this.userCollection.findOneAndUpdate(
        { _id: user._id, email: pending.email },
        { $set: { password_hash: passwordHash } },
        { new: true },
      );

      if (!updated) {
        throw new InvalidResetTokenException();
      }

      await this.otpCollection.deleteMany({ email: pending.email });

      try {
        await this.notificationService.queuePasswordChangedEmail({
          email: pending.email,
          name: updated.name,
          changedAt: new Date(),
        });
      } catch {
        this.logger.error('Failed to queue password changed email.');
      }

      return {
        success: true,
        data: {},
        message: 'Password reset successfully.',
      };
    } catch (error) {
      handleError(error, 'Failed to reset password');
    }
  }

  private resetUrl(resetToken: string): string {
    const clientUrl = this.configService.get<string>('app.clientUrl') ?? '';
    const origin =
      clientUrl
        .split(',')
        .map((value) => value.trim())
        .find((value) => value && value !== '*') ?? 'http://localhost:3000';

    return `${origin.replace(/\/$/, '')}/reset-password?token=${resetToken}`;
  }
}
