/** Provider-agnostic email payload. SMTP-only (Gmail / any SMTP relay). */
export type EmailMessage = {
  /** Visible To — for broadcasts use your own address; put recipients in bcc. */
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Blind-copy recipients (broadcasts / privacy). */
  bcc?: string | string[];
  /** Optional override; falls back to EMAIL_REPLY_TO. */
  replyTo?: string;
  /** Optional tags (ignored by SMTP; kept for call-site compatibility). */
  tags?: Array<{ name: string; value: string }>;
};

export type EmailSendResult = {
  id?: string;
  provider: string;
};

export interface EmailProvider {
  readonly name: string;
  send(message: EmailMessage): Promise<EmailSendResult>;
}
