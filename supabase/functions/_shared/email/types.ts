/** Provider-agnostic email payload. Swap backends without changing callers. */
export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Optional override; falls back to provider default (EMAIL_REPLY_TO). */
  replyTo?: string;
  /** Optional tags for provider analytics / filtering */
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
