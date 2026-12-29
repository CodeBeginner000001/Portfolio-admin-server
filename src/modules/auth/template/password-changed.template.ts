import { escapeHtml, renderEmailLayout } from './email-layout.template';

export function renderPasswordChangedEmail(params: {
  name: string;
  changedAt: Date;
  supportEmail?: string;
}): string {
  const changedAt = params.changedAt.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  });

  return renderEmailLayout({
    title: 'Your password has been changed',
    name: params.name,
    intro:
      'The password for your Portfolio Admin account was changed successfully.',
    content: `<p style="margin:0;padding:14px 16px;background-color:#eefaf7;border:1px solid #d6efe8;border-radius:10px;font-size:14px;line-height:1.6;color:#2f6f67;">Changed on <strong>${escapeHtml(changedAt)} UTC</strong>.</p>`,
    footer:
      'If you did not change your password, reset it immediately and contact support.',
    supportEmail: params.supportEmail,
  });
}
