export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[char];
  });
}

export function formatMinutes(minutes: number): string {
  return `${minutes} minute${minutes === 1 ? '' : 's'}`;
}

export function renderEmailLayout(params: {
  title: string;
  name: string;
  intro: string;
  content: string;
  footer: string;
  supportEmail?: string;
}): string {
  const support = params.supportEmail
    ? `<p style="margin:16px 0 0;font-size:13px;color:#737b88;">If you need help, contact <a href="mailto:${escapeHtml(params.supportEmail)}" style="color:#0f766e;">${escapeHtml(params.supportEmail)}</a>.</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(params.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f8;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e7ebf0;border-radius:12px;">
          <tr>
            <td style="padding:28px 32px;background-color:#111827;border-radius:12px 12px 0 0;color:#ffffff;font-size:20px;font-weight:bold;">Portfolio Admin</td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 20px;font-size:24px;line-height:1.3;color:#111827;">${escapeHtml(params.title)}</h1>
              <p style="margin:0 0 12px;font-size:16px;line-height:1.6;color:#374151;">Hello ${escapeHtml(params.name || 'there')},</p>
              <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#374151;">${escapeHtml(params.intro)}</p>
              ${params.content}
              <div style="border-top:1px solid #e7ebf0;margin:28px 0 20px;"></div>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#737b88;">${escapeHtml(params.footer)}</p>
              ${support}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 32px;background-color:#f7f9fb;border-radius:0 0 12px 12px;font-size:12px;color:#737b88;">&copy; ${new Date().getFullYear()} Portfolio Admin. All rights reserved.</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export interface OtpEmailParams {
  name: string;
  otp: string;
  expirationMinutes: number;
  supportEmail?: string;
}

export function renderOtpContent(otp: string, expirationMinutes: number) {
  const digits = otp
    .split('')
    .map(
      (digit) =>
        `<td align="center" style="padding:12px 10px;background-color:#f0fdfa;border:1px solid #ccfbf1;border-radius:8px;font-size:28px;font-weight:bold;color:#115e59;font-family:monospace;">${escapeHtml(digit)}</td>`,
    )
    .join('<td style="width:6px;"></td>');

  return `<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 24px;"><tr>${digits}</tr></table>
<p style="margin:0 0 12px;padding:14px 16px;background-color:#eefaf7;border:1px solid #d6efe8;border-radius:10px;font-size:14px;line-height:1.6;color:#2f6f67;">This code expires in <strong>${escapeHtml(formatMinutes(expirationMinutes))}</strong> and can only be used once.</p>
<p style="margin:0;font-size:14px;line-height:1.6;color:#374151;">Never share this code with anyone.</p>`;
}
