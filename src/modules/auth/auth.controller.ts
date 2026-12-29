import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  AuthLoginDto,
  AuthRegisterDto,
  ResetPasswordDto,
  SendOtpDto,
  VerifyOtpDto,
} from './common/auth.dto';
import type { AuthUser } from './common/auth-user';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { GuestOnly } from '../../decorators/guest-only.decorator';
import { Public } from '../../decorators/public.decorator';
import { OtpService } from './otp.service';

@Public()
@Controller('api/v1/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly otpService: OtpService,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.OK)
  async register(@Body() body: AuthRegisterDto) {
    return await this.authService.register(body);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: AuthLoginDto) {
    return await this.authService.login(body);
  }

  @Public(false)
  @Get('me')
  async me(@CurrentUser() user: AuthUser) {
    return await this.authService.me(user.userId);
  }

  @Post('otp/send')
  @HttpCode(HttpStatus.OK)
  @GuestOnly()
  sendLoginOtp(@Body() body: SendOtpDto) {
    return this.otpService.send(body.email, 'login');
  }

  @Post('otp/resend')
  @HttpCode(HttpStatus.OK)
  @GuestOnly()
  resendLoginOtp(@Body() body: SendOtpDto) {
    return this.otpService.resend(body.email, 'login');
  }

  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @GuestOnly()
  verifyLoginOtp(@Body() body: VerifyOtpDto) {
    return this.otpService.verify(body.email, body.otp, 'login');
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() body: SendOtpDto) {
    return this.otpService.send(body.email, 'reset');
  }

  @Post('forgot-password/resend-otp')
  @HttpCode(HttpStatus.OK)
  resendForgotPasswordOtp(@Body() body: SendOtpDto) {
    return this.otpService.resend(body.email, 'reset');
  }

  @Post('forgot-password/verify-otp')
  @HttpCode(HttpStatus.OK)
  verifyForgotPasswordOtp(@Body() body: VerifyOtpDto) {
    return this.otpService.verify(body.email, body.otp, 'reset');
  }

  @Post('forgot-password/reset')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.otpService.resetPassword(body);
  }
}
