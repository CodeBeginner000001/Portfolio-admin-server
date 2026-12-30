import {
  OtpEmailParams,
  renderEmailLayout,
  renderOtpContent,
} from './email-layout.template';

export function renderForgotPasswordOtpEmail(params: OtpEmailParams): string {
  return renderEmailLayout({
    title: 'Your password reset code',
    name: params.name,
    intro:
      'We received a request to reset your Portfolio Admin password. Use the verification code below. A password-change link will be emailed after this code is verified.',
    content: renderOtpContent(params.otp, params.expirationMinutes),
    footer:
      'If you did not request a password reset, ignore this email. Your password will remain unchanged.',
    supportEmail: params.supportEmail,
  });
}
