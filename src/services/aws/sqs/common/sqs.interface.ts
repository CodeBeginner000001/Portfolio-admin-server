export type MailJobType =
  | 'WELCOME_EMAIL'
  | 'VERIFY_EMAIL'
  | 'FORGOT_PASSWORD'
  | 'RESET_PASSWORD';

export interface SendMailQueueParams {
  type: MailJobType;
  to: string;
  subject: string;
  html: string;
  senderName?: string;
  requestId?: string;
  userId?: string;
}

export interface EmailQueueMessage {
  type: MailJobType;
  senderName: string;
  to: string;
  subject: string;
  html: string;
  meta: {
    source: string;
    project: string;
    senderName: string;
    requestId?: string;
    userId?: string;
  };
}
