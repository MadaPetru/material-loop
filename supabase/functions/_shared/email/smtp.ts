import nodemailer from 'npm:nodemailer@6.9.16';
import type { EmailMessage, EmailProvider, EmailSendResult } from './types.ts';

/**
 * SMTP adapter (Gmail App Password or any relay).
 *
 *   EMAIL_PROVIDER=smtp   (default)
 *   SMTP_HOST=smtp.gmail.com
 *   SMTP_PORT=465
 *   SMTP_SECURE=true
 *   SMTP_USER=you@gmail.com
 *   SMTP_PASS=<16-char app password>
 *   EMAIL_FROM="Brand <you@gmail.com>"
 *   EMAIL_REPLY_TO=you@gmail.com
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
  if (!host) throw new Error('SMTP_HOST is required');
  if (!from) throw new Error('EMAIL_FROM is required');
  if (!user || !pass) throw new Error('SMTP_USER and SMTP_PASS are required');

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: secure ?? port === 465,
    auth: { user, pass },
  });

  return {
    name: 'smtp',
    async send(message: EmailMessage): Promise<EmailSendResult> {
      const replyTo = (message.replyTo || defaultReplyTo || '').trim();
      const bccRaw = message.bcc;
      const bcc = Array.isArray(bccRaw)
        ? bccRaw.map((e) => e.trim()).filter(Boolean)
        : typeof bccRaw === 'string' && bccRaw.trim()
          ? [bccRaw.trim()]
          : undefined;

      const info = await transporter.sendMail({
        from,
        to: message.to,
        ...(bcc?.length ? { bcc } : {}),
        subject: message.subject,
        text: message.text,
        html: message.html,
        ...(replyTo ? { replyTo } : {}),
      });
      return { id: info.messageId, provider: 'smtp' };
    },
  };
}
