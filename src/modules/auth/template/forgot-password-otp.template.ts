import {
  OtpEmailParams,
  escapeHtml,
  formatMinutes,
  renderEmailLayout,
  renderOtpContent,
} from './email-layout.template';

export function renderForgotPasswordOtpEmail(
  params: OtpEmailParams & {
    resetUrl: string;
    resetTokenExpirationMinutes: number;
  },
): string {
  return renderEmailLayout({
    title: 'Reset your password',
    name: params.name,
    intro:
      'We received a request to reset your Portfolio Admin password. Use the verification code below, or open the password change link.',
    content: `${renderOtpContent(params.otp, params.expirationMinutes)}
<p style="margin:24px 0 12px;font-size:14px;line-height:1.6;color:#374151;">Or change your password with this link. It expires in <strong>${escapeHtml(formatMinutes(params.resetTokenExpirationMinutes))}</strong>.</p>
<p style="margin:0 0 8px;"><a href="${escapeHtml(params.resetUrl)}" style="display:inline-block;padding:12px 18px;background-color:#0f766e;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:bold;">Change password</a></p>
<p style="margin:0;font-size:13px;line-height:1.6;color:#737b88;word-break:break-all;">${escapeHtml(params.resetUrl)}</p>`,
    footer:
      'If you did not request a password reset, ignore this email. Your password will remain unchanged.',
    supportEmail: params.supportEmail,
  });
}
