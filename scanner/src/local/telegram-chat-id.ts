// Session C5: `npm run telegram:chat-id` prints the id of the chat with the bot of the lead notifications, once Fedor has
// written the bot a message in Telegram. It reads TELEGRAM_BOT_TOKEN from worker/.dev.vars (never committed) and asks the
// Bot API for the bot's recent updates (`getUpdates`; read only, a webhook is not used). The token is never printed: not in
// a message, not in an error (only the HTTP status and Telegram's error number are). Fedor then puts the id into
// worker/.dev.vars as TELEGRAM_CHAT_ID and, before the deploy, sets both as secrets of the API Worker (runbook of C9).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dirname, '..', '..', '..');
export const DEV_VARS = resolve(ROOT, 'worker', '.dev.vars');
const TELEGRAM_API = 'https://api.telegram.org';

/** One value of a .dev.vars file (KEY=value, optionally in quotes; # starts a comment line). */
export function devVar(text: string, key: string): string | null {
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m === null || m[1] !== key) continue;
    const value = (m[2] ?? '').replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
    return value === '' ? null : value;
  }
  return null;
}

export interface ChatInfo {
  id: string;
  type: string;
}

/** The distinct chats of the updates of `getUpdates` (messages, edited messages, channel posts, the bot added to a chat). */
export function chatsOf(body: unknown): ChatInfo[] {
  const updates = typeof body === 'object' && body !== null && Array.isArray((body as { result?: unknown }).result) ? ((body as { result: unknown[] }).result as Record<string, unknown>[]) : [];
  const seen = new Map<string, ChatInfo>();
  for (const update of updates) {
    for (const key of ['message', 'edited_message', 'channel_post', 'my_chat_member']) {
      const chat = (update?.[key] as { chat?: { id?: unknown; type?: unknown } } | undefined)?.chat;
      if (chat === undefined || (typeof chat.id !== 'number' && typeof chat.id !== 'string')) continue;
      const id = String(chat.id);
      if (!/^-?\d{1,20}$/.test(id) || seen.has(id)) continue;
      seen.set(id, { id, type: typeof chat.type === 'string' ? chat.type.replace(/[^a-z_]/g, '').slice(0, 20) : 'unknown' });
    }
  }
  return [...seen.values()];
}

/** Asks the Bot API; never puts the token into what it returns. */
export async function fetchChats(token: string, fetchFn: typeof fetch = fetch, base = TELEGRAM_API): Promise<{ ok: true; chats: ChatInfo[] } | { ok: false; message: string }> {
  let response: Response;
  try {
    response = await fetchFn(`${base}/bot${token}/getUpdates`, { signal: AbortSignal.timeout(15_000) });
  } catch {
    return { ok: false, message: 'The Bot API did not answer (no connection or a timeout).' };
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const b = body as { ok?: unknown; error_code?: unknown } | null;
  if (!response.ok || b?.ok !== true) {
    const code = typeof b?.error_code === 'number' ? `, Telegram error ${b.error_code}` : '';
    const hint = response.status === 401 || response.status === 404 ? ' The token in worker/.dev.vars is not accepted: copy it again from BotFather.' : '';
    return { ok: false, message: `The Bot API refused the request (HTTP ${response.status}${code}).${hint}` };
  }
  return { ok: true, chats: chatsOf(body) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let text = '';
  try {
    text = readFileSync(DEV_VARS, 'utf8');
  } catch {
    text = '';
  }
  const token = devVar(text, 'TELEGRAM_BOT_TOKEN');
  if (token === null) {
    console.error('TELEGRAM_BOT_TOKEN is not in worker/.dev.vars. Add the line TELEGRAM_BOT_TOKEN=<the token of BotFather> and run this again.');
    process.exit(1);
  }
  const result = await fetchChats(token);
  if (!result.ok) {
    console.error(result.message);
    process.exit(1);
  }
  if (result.chats.length === 0) {
    console.log('No chat yet: write the bot any message in Telegram (for example /start), then run this again.');
    process.exit(0);
  }
  for (const chat of result.chats) console.log(`chat id: ${chat.id} (${chat.type})`);
  console.log('Put it into worker/.dev.vars as TELEGRAM_CHAT_ID=<chat id>.');
}
