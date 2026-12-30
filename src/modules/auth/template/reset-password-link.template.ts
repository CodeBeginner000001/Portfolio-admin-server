import {
  escapeHtml,
  formatMinutes,
  renderEmailLayout,
} from './email-layout.template';

export function renderResetPasswordLinkEmail(params: {
  name: string;
  resetUrl: string;
  resetTokenExpirationMinutes: number;
  supportEmail?: string;
}): string {
  return renderEmailLayout({
    title: 'Reset your password',
    name: params.name,
    intro:
      'Your verification code was confirmed. Use the link below to choose a new Portfolio Admin password.',
    content: `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#374151;">This link expires in <strong>${escapeHtml(formatMinutes(params.resetTokenExpirationMinutes))}</strong>.</p>
<p style="margin:0 0 8px;"><a href="${escapeHtml(params.resetUrl)}" style="display:inline-block;padding:12px 18px;background-color:#0f766e;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:bold;">Change password</a></p>
<p style="margin:0;font-size:13px;line-height:1.6;color:#737b88;word-break:break-all;">${escapeHtml(params.resetUrl)}</p>`,
    footer:
      'If you did not request a password reset, ignore this email. Your password will remain unchanged.',
    supportEmail: params.supportEmail,
  });
}
