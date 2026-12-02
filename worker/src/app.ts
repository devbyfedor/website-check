import { cleanupRateLimit } from './api/rate-limit.ts';
import { API_HEADERS, createApi } from './api/router.ts';
import { API_CSP, FALLBACK_PAGE, fillPageHeaders, needsFallbackHeaders, SITE_HEADERS } from './api/site-headers.ts';
import type { StartInput } from './api/start.ts';
import { notifyLead, TELEGRAM_API, telegramConfig } from './api/telegram.ts';
import { VisitorLimiter } from './api/visitor-limits.ts';
import { endStuckScans, purgeExpired } from './db/store.ts';

/**
 * The API Worker of Website-Check DE (sessions A5 part 3 to 5): the API with D1, the hand-over of new
 * scans to the queue object, and the hourly cleanup. Not deployed before stage C.
 *
 * The Worker stays small (10 ms CPU per request on the free plan). Since A5 part 5 (Fedor's answer (a),
 * docs/decisions.md) it only accepts a start and passes it on: it parses the small request body,
 * normalizes the address and hands the start to the queue object, which runs the cache lookup, the DNS
 * check, the rate limit and the D1 writes; the object's answer goes back unparsed. Status and report are
 * one D1 read each. Since A5 part 4 it imports only `@website-check/scanner/api` (address rules,
 * normalized address); the queue object with the browser, axe-core and the rules data lives in the scan
 * Worker (`scan-worker.ts`). A unit test checks that nothing else reaches this Worker's import graph
 * (`worker/test/api-bundle.test.ts`). The secret `RATE_LIMIT_SECRET` belongs to the scan Worker.
 */

export interface Env {
  DB: D1Database;
  /**
   * Session C9a: the static site (web/out, `assets.binding` in `wrangler.jsonc`). This Worker runs first for every page
   * (`run_worker_first`) and hands a page asked over https:// to the assets unchanged (`handleFetch`). Missing in unit tests
   * that bind no assets: a page then gets the API's own 404.
   */
  ASSETS?: Fetcher;
  /** The queue (`ScanQueueObject` of the scan Worker, binding with `script_name`), reached in the EU jurisdiction. Missing in unit tests: a start then answers 503. */
  SCAN_QUEUE?: DurableObjectNamespace;
  /** Local `wrangler dev` only: "1" uses the plain namespace (workerd has no jurisdictions) for loopback requests. */
  DEV_MODE?: string;
  /** Local `wrangler dev` only, with DEV_MODE: exact origins of the fixture site that the address rules let through. */
  DEV_ORIGINS?: string;
  /**
   * Session C5: the Telegram bot of the lead notifications (Fedor's decision of 30.11.2026), secrets of this Worker set by
   * Fedor (locally in `worker/.dev.vars`), never printed or logged. Without them a lead is stored and not notified.
   */
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  /** Local `wrangler dev` only, with DEV_MODE: the fake Bot API of the tests (a loopback origin), instead of api.telegram.org. */
  DEV_TELEGRAM_URL?: string;
}

/** The dev exemption: only with the dev switch, only for a request to a loopback address, only exact origins. */
export function devExempt(env: Env, request: Request): ((url: URL) => boolean) | undefined {
  const { hostname } = new URL(request.url);
  if (env.DEV_MODE !== '1' || (hostname !== '127.0.0.1' && hostname !== 'localhost')) return undefined;
  const origins = (env.DEV_ORIGINS ?? '').split(',').map((o) => o.trim()).filter((o) => /^https?:\/\/[^/]+$/.test(o));
  return origins.length === 0 ? undefined : (url) => origins.includes(url.origin);
}

const QUEUE_ORIGIN = 'https://queue.internal';
const QUEUE_NAME = 'queue';

/** The one queue object, in the EU jurisdiction; only in local `wrangler dev` (dev switch and a loopback address) the plain namespace. */
export function queueStub(namespace: DurableObjectNamespace, request: Request, devMode: boolean): DurableObjectStub {
  const { hostname } = new URL(request.url);
  const local = devMode && (hostname === '127.0.0.1' || hostname === 'localhost');
  const scoped = local ? namespace : namespace.jurisdiction('eu');
  return scoped.get(scoped.idFromName(QUEUE_NAME));
}

export interface QueueClient {
  /** The whole start in the queue object (`POST /start`); its answer unparsed. */
  start(input: StartInput): Promise<Response>;
  position(id: string): Promise<number | null>;
  /** Session B2 part 2: "Prüfung abbrechen" (`POST /cancel`); throws when the object did not answer. */
  cancel(id: string, token: string): Promise<void>;
  /** Session C3: a new ALTCHA challenge (`GET /challenge`); its answer unparsed. */
  challenge(): Promise<Response>;
  /** Session C5: the ALTCHA solution of a lead and the visitor's limit of leads (`POST /lead-gate`); its answer unparsed. */
  leadGate(input: { visitor: string; altcha: string }): Promise<Response>;
}

export function queueClient(stub: { fetch(input: string, init?: RequestInit): Promise<Response> }): QueueClient {
  return {
    start(input) {
      return stub.fetch(`${QUEUE_ORIGIN}/start`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
    },
    challenge() {
      return stub.fetch(`${QUEUE_ORIGIN}/challenge`);
    },
    leadGate(input) {
      return stub.fetch(`${QUEUE_ORIGIN}/lead-gate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
    },
    async cancel(id, token) {
      const response = await stub.fetch(`${QUEUE_ORIGIN}/cancel`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, token }) });
      await response.body?.cancel().catch(() => undefined);
      if (!response.ok) throw new Error(`cancel: HTTP ${response.status}`);
    },
    async position(id) {
      const response = await stub.fetch(`${QUEUE_ORIGIN}/position?id=${encodeURIComponent(id)}`);
      if (!response.ok) return null;
      const body = (await response.json()) as { position?: unknown };
      return typeof body.position === 'number' ? body.position : null;
    },
  };
}

/**
 * Session C3: the visitor's limits of status, report, cancel, challenge and start, in the memory of this isolate (one
 * limiter per isolate, `visitor-limits.ts`). Off in local `wrangler dev` (the dev switch), where the tests poll from one
 * address; the unit tests check them.
 */
const LIMITER = new VisitorLimiter();

/** Session C5: the Bot API: Telegram's, or with the dev switch only the fake of the tests on a loopback origin. */
export function telegramBase(env: Env): string {
  const dev = env.DEV_MODE === '1' ? (env.DEV_TELEGRAM_URL ?? '') : '';
  return /^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}$/.test(dev) ? dev : TELEGRAM_API;
}

export async function handleRequest(request: Request, env: Env, options: { ratePerHour?: number; force?: 'quick' } = {}): Promise<Response> {
  // The dev switch belongs to local `wrangler dev` only: on any other host the Worker refuses to work with it,
  // so the queue object's dev settings (exempt fixture origins, a fixture trace page) can never act on Cloudflare.
  const { hostname } = new URL(request.url);
  if (env.DEV_MODE === '1' && hostname !== '127.0.0.1' && hostname !== 'localhost') {
    return new Response(JSON.stringify({ error: 'misconfigured' }), { status: 503, headers: API_HEADERS });
  }
  const exempt = devExempt(env, request);
  const queue = env.SCAN_QUEUE === undefined ? null : queueClient(queueStub(env.SCAN_QUEUE, request, env.DEV_MODE === '1'));
  const api = createApi({
    db: env.DB,
    start: queue !== null ? (input) => queue.start(input) : () => Promise.reject(new Error('no queue binding')),
    ...(queue !== null ? { position: (id: string) => queue.position(id), cancel: (id: string, token: string) => queue.cancel(id, token), challenge: () => queue.challenge(), leadGate: (input: { visitor: string; altcha: string }) => queue.leadGate(input) } : {}),
    // Session C5: the notification of a stored lead, only its number and the time (telegram.ts).
    notify: (number: number, now: number) => notifyLead(telegramConfig(env.TELEGRAM_BOT_TOKEN, env.TELEGRAM_CHAT_ID, telegramBase(env)), number, now),
    ...(env.DEV_MODE === '1' ? {} : { limiter: LIMITER }),
    ...(options.ratePerHour !== undefined ? { ratePerHour: options.ratePerHour } : {}),
    ...(options.force !== undefined ? { force: options.force } : {}),
    ...(exempt !== undefined ? { exempt } : {}),
  });
  return api(request);
}

/**
 * Session C9a: the hosts of local `wrangler dev` (`npm run dev:local`, `npm run self-scan`, the tests), which speak only
 * http://. A request to Cloudflare never has one of them as its host (Cloudflare routes by the host name), so they never
 * pass a request over http:// on the public address.
 */
const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(['127.0.0.1', 'localhost', '[::1]']);

/** The API's addresses: the paths the Worker ran for before C9a (`run_worker_first: ["/api/*"]`). */
export function isApiPath(pathname: string): boolean {
  return pathname.startsWith('/api/');
}

/**
 * Session C9a: a page asked over http:// goes permanently to the same host, path and query over https:// (the default
 * port: workers.dev answers https:// on 443). No body; the security headers of the site as on every other answer (a browser
 * ignores Strict-Transport-Security over http://, it holds from the https:// answer).
 */
export function httpsRedirect(url: URL): Response {
  const target = new URL(url.href);
  target.protocol = 'https:';
  target.port = '';
  target.hash = '';
  return new Response(null, {
    status: 301,
    headers: {
      location: target.href,
      'strict-transport-security': SITE_HEADERS['Strict-Transport-Security'],
      'x-content-type-options': SITE_HEADERS['X-Content-Type-Options'],
      'referrer-policy': SITE_HEADERS['Referrer-Policy'],
      'permissions-policy': SITE_HEADERS['Permissions-Policy'],
      'x-frame-options': SITE_HEADERS['X-Frame-Options'],
      'content-security-policy': API_CSP,
    },
  });
}

/**
 * Session C9a: the API over http:// is refused, not redirected (reason in docs/decisions.md): a client that sends a start or
 * a lead over http:// has already sent it unencrypted, and a redirect would let that mistake work silently every time. Our
 * pages call the API by a relative address from an https:// page, so they never ask it over http://.
 */
export function httpApiRefusal(): Response {
  return new Response(JSON.stringify({ error: 'https-required' }), { status: 403, headers: API_HEADERS });
}

/**
 * Session C9a: the Worker's entry for every request it runs first for (`run_worker_first` in `wrangler.jsonc`: everything
 * but `/_next/*`, the favicon and the icon). Over http:// on a public host a page (also the 404 page of an unknown address)
 * gets the redirect to https:// and the API the refusal, whatever the method. Over https:// (and on the loopback of local
 * `wrangler dev`) the API goes to `handleRequest` as before and every other path to the static assets (`servePage`): the
 * asset Worker answers it as it did without this Worker (the same file, status, `_headers` rules with the CSP of the page,
 * 404 page, its own redirects such as `/methode.html` to `/methode`, 405 for other methods); since C10a an answer without a
 * CSP of its own gets the one of the 404 page.
 */
export async function handleFetch(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const api = isApiPath(url.pathname);
  if (url.protocol === 'http:' && !LOOPBACK_HOSTS.has(url.hostname)) return api ? httpApiRefusal() : httpsRedirect(url);
  if (api || env.ASSETS === undefined) return handleRequest(request, env);
  return servePage(request, env.ASSETS);
}

/**
 * Session C10a: the answer of the assets for a path the Worker runs first for. A page has its own CSP and Referrer-Policy
 * from its rule in `_headers` and is passed on untouched. An answer that no rule gave a CSP (an unknown address with the
 * 404 page, a data file `*.txt` of a page, a redirect of the assets; never a 304, `needsFallbackHeaders`) gets the CSP and
 * the Referrer-Policy of the 404 page,
 * read from the assets' own answer to `/404` (one more request to the assets, no request to the internet): before C10a the
 * rule `/*` gave them, together with a CSP that Cloudflare did not remove from the home page (docs/decisions.md).
 */
export async function servePage(request: Request, assets: Fetcher): Promise<Response> {
  const response = await assets.fetch(request);
  if (!needsFallbackHeaders(response.status, response.headers)) return response;
  const page = await assets.fetch(new Request(new URL(FALLBACK_PAGE, request.url), { method: 'HEAD' }));
  await page.body?.cancel().catch(() => undefined);
  const headers = new Headers(response.headers);
  fillPageHeaders(headers, page.headers);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

/** The hourly cron (`wrangler.jsonc`): the salts and visitor rows of earlier days, and scans stuck for half an hour. */
export const HOURLY_CRON = '0 * * * *';
/** Session C4: the daily cron of the retention, 02:30 UTC (03:30 in Berlin in winter): reports and leads older than 30 days. */
export const DAILY_CRON = '30 2 * * *';

export async function scheduled(controller: ScheduledController, env: Env): Promise<void> {
  const now = controller.scheduledTime;
  const tasks: (() => Promise<unknown>)[] =
    controller.cron === DAILY_CRON
      ? [() => purgeExpired(env.DB, now)]
      : [
          () => cleanupRateLimit(env.DB, now),
          // Backstop of the queue's own recovery: a scan that waits or runs for half an hour will not finish.
          () => endStuckScans(env.DB, now),
        ];
  // Session C4 (review of stage A, finding 41): every task runs even when the one before it failed; the run fails
  // afterwards with the first error, so that Cloudflare records it (the error names no visitor and no address).
  let first: unknown = null;
  for (const task of tasks) {
    try {
      await task();
    } catch (error) {
      first ??= error;
    }
  }
  if (first !== null) throw first;
}

export default {
  fetch: (request: Request, env: Env): Promise<Response> => handleFetch(request, env),
  scheduled,
} satisfies ExportedHandler<Env>;
