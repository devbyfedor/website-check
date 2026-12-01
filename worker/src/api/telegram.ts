/**
 * Session C5 (Fedor's decision of 30.11.2026): the notification of a new lead is a message of a Telegram bot to Fedor
 * with only "Neue Anfrage #<number>" and the time, in Berlin. No name, no e-mail address, no website and no text of the
 * visitor: no personal data goes to Telegram. Fedor reads the lead itself with `npm run leads` (from D1).
 *
 * The bot's token and Fedor's chat id are secrets of the API Worker (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, set by
 * Fedor; locally in `worker/.dev.vars`), never printed, logged or sent anywhere but to the Bot API. The message is sent
 * as plain text (no `parse_mode`), so nothing in it is read as markup. A failed message is logged with the lead's number
 * and a fixed code only; the lead stays in D1.
 */

export const TELEGRAM_API = 'https://api.telegram.org';
/** The Bot API answers within a second or two; a notification never holds the visitor's answer longer than this. */
export const TELEGRAM_TIMEOUT_MS = 5_000;

/** A bot token as BotFather gives it: the bot's number, a colon and a key of letters, digits, `_` and `-`. */
const TOKEN = /^\d{1,20}:[A-Za-z0-9_-]{20,100}$/;
/** A chat id: a whole number, negative for groups. */
const CHAT_ID = /^-?\d{1,20}$/;

export interface TelegramConfig {
  token: string;
  chatId: string;
  /** `TELEGRAM_API`; in local `wrangler dev` (the dev switch only) the fake of the tests. */
  base: string;
}

/** The configuration from the Worker's secrets, or null when one is missing or not of its form (then nothing is sent). */
export function telegramConfig(token: string | undefined, chatId: string | undefined, base: string = TELEGRAM_API): TelegramConfig | null {
  if (token === undefined || chatId === undefined) return null;
  const t = token.trim();
  const c = chatId.trim();
  return TOKEN.test(t) && CHAT_ID.test(c) ? { token: t, chatId: c, base } : null;
}

const TIME = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** The whole message: "Neue Anfrage #12" and, on the next line, the time in Berlin ("01.12.2026, 10:15"). */
export function leadNotice(number: number, now: number): string {
  return `Neue Anfrage #${number}\n${TIME.format(now)}`;
}

/** Why a message did not go out, as a fixed code (never a text of the Bot API or of the runtime, which could hold the token). */
export type NoticeFailure = 'not-configured' | 'network' | 'timeout' | 'refused';

export type NoticeResult = { ok: true } | { ok: false; reason: NoticeFailure; status?: number };

/** Sends the text to the chat; never throws. */
export async function sendTelegram(config: TelegramConfig | null, text: string, fetchFn: typeof fetch = fetch, timeoutMs = TELEGRAM_TIMEOUT_MS): Promise<NoticeResult> {
  if (config === null) return { ok: false, reason: 'not-configured' };
  let response: Response;
  try {
    response = await fetchFn(`${config.base}/bot${config.token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: config.chatId, text }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    return { ok: false, reason: error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError') ? 'timeout' : 'network' };
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const ok = response.ok && typeof body === 'object' && body !== null && (body as { ok?: unknown }).ok === true;
  return ok ? { ok: true } : { ok: false, reason: 'refused', status: response.status };
}

/**
 * The notification of lead `number`, logged when it fails: one line of JSON with the number, the code and the HTTP status
 * of the Bot API, nothing of the visitor and nothing of the token. Never throws.
 */
export async function notifyLead(config: TelegramConfig | null, number: number, now: number, fetchFn: typeof fetch = fetch, log: (line: string) => void = (line) => console.error(line)): Promise<NoticeResult> {
  const result = await sendTelegram(config, leadNotice(number, now), fetchFn);
  if (!result.ok) log(JSON.stringify({ event: 'lead-notification-failed', lead: number, reason: result.reason, ...(result.status !== undefined ? { status: result.status } : {}) }));
  return result;
}
