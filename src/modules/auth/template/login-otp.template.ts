import {
  OtpEmailParams,
  renderEmailLayout,
  renderOtpContent,
} from './email-layout.template';

export function renderLoginOtpEmail(params: OtpEmailParams): string {
  return renderEmailLayout({
    title: 'Your login verification code',
    name: params.name,
    intro: 'Use the following verification code to sign in to Portfolio Admin.',
    content: renderOtpContent(params.otp, params.expirationMinutes),
    footer:
      'If you did not request this code, you can safely ignore this email.',
    supportEmail: params.supportEmail,
  });
}
