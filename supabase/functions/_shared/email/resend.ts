import type { EmailMessage, EmailProvider, EmailSendResult } from './types.ts';

/**
 * Resend HTTP API adapter (default free-tier provider).
 * Docs: https://resend.com/docs/api-reference/emails/send-email
 *
 * Without a verified domain, From must be `onboarding@resend.dev`
 * (Resend only delivers to your account email until a domain is verified).
 */
export function createResendProvider(opts: {
  apiKey: string;
  from: string;
  /** Default Reply-To for all sends (EMAIL_REPLY_TO). */
  replyTo?: string;
}): EmailProvider {
  const { apiKey, from, replyTo: defaultReplyTo } = opts;
  if (!apiKey) throw new Error('RESEND_API_KEY is required for EMAIL_PROVIDER=resend');
  if (!from) throw new Error('EMAIL_FROM (or RESEND_FROM_EMAIL) is required');

  return {
    name: 'resend',
    async send(message: EmailMessage): Promise<EmailSendResult> {
      const replyTo = (message.replyTo || defaultReplyTo || '').trim();
      const payload: Record<string, unknown> = {
        from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        tags: message.tags,
      };
      if (replyTo) payload.reply_to = replyTo;

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail =
          typeof body === 'object' && body && 'message' in body
            ? String((body as { message: unknown }).message)
            : JSON.stringify(body).slice(0, 300);
        throw new Error(`Resend failed (${res.status}): ${detail}`);
      }
      const id =
        typeof body === 'object' && body && 'id' in body
          ? String((body as { id: unknown }).id)
          : undefined;
      return { id, provider: 'resend' };
    },
  };
}
