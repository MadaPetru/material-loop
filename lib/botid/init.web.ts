import { initBotId } from 'botid/client/core';

let started = false;

/** Attach BotID challenge headers to protected same-origin API calls (web only). */
export function initBotIdClient() {
  if (started || typeof window === 'undefined') return;
  started = true;
  initBotId({
    protect: [
      {
        path: '/api/botid/check',
        method: 'POST',
      },
    ],
  });
}
