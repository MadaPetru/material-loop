import nodemailer from 'npm:nodemailer@6.9.16';
import type { EmailMessage, EmailProvider, EmailSendResult } from './types.ts';

/**
 * Generic SMTP adapter — swap providers without code changes by setting:
 *   EMAIL_PROVIDER=smtp
 *   SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / EMAIL_FROM
 * Works with any SMTP relay (Brevo, SendGrid SMTP, Amazon SES, self-hosted, etc.).
 */
export function createSmtpProvider(opts: {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  replyTo?: string;
  secure?: boolean;
}): EmailProvider {
  const { host, port, user, pass, from, replyTo: defaultReplyTo, secure } = opts;
  if (!host) throw new Error('SMTP_HOST is required for EMAIL_PROVIDER=smtp');
  if (!from) throw new Error('EMAIL_FROM is required for EMAIL_PROVIDER=smtp');

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: secure ?? port === 465,
    auth: user ? { user, pass } : undefined,
  });

  return {
    name: 'smtp',
    async send(message: EmailMessage): Promise<EmailSendResult> {
      const replyTo = (message.replyTo || defaultReplyTo || '').trim();
      const info = await transporter.sendMail({
        from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
        ...(replyTo ? { replyTo } : {}),
      });
      return { id: info.messageId, provider: 'smtp' };
    },
  };
}
