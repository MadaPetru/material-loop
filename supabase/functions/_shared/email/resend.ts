import type { EmailMessage, EmailProvider, EmailSendResult } from './types.ts';

/**
 * Resend HTTP API adapter (default free-tier provider).
 * Docs: https://resend.com/docs/api-reference/emails/send-email
 */
export function createResendProvider(opts: {
  apiKey: string;
  from: string;
}): EmailProvider {
  const { apiKey, from } = opts;
  if (!apiKey) throw new Error('RESEND_API_KEY is required for EMAIL_PROVIDER=resend');
  if (!from) throw new Error('EMAIL_FROM (or RESEND_FROM_EMAIL) is required');

  return {
    name: 'resend',
    async send(message: EmailMessage): Promise<EmailSendResult> {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text,
          tags: message.tags,
        }),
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
