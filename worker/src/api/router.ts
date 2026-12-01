import { normalizeSiteAddress } from '@website-check/scanner/api';
import { parseLead } from '@website-check/scanner/lead';
import { countLeadsSince, getReportText, getScan, insertLead, markLeadNotice } from '../db/store.ts';
import { isAltchaPayloadShape } from './altcha-payload.ts';
import { errorAnswer, refusal, scanBody, type Answer } from './answers.ts';
import { isCancelToken, isScanId } from './ids.ts';
import { utcDay, visitorKeyOf } from './rate-limit.ts';
import { API_CSP, SITE_HEADERS } from './site-headers.ts';
import type { StartInput } from './start.ts';
import type { LimitKind, VisitorLimiter } from './visitor-limits.ts';

/**
 * The API of the brief (sessions A5 part 2 and 5):
 *   POST /api/scans               {"url": "beispiel.de"} → 202 a new scan id, or 200 the scan of the same
 *                                 normalized address from the last 24 hours (`cached: true`)
 *   GET  /api/scans/{id}          status of the scan
 *   GET  /api/scans/{id}/report   the report JSON, exactly as stored
 *   POST /api/scans/{id}/cancel   {"token": "…"} → 204: "Prüfung abbrechen" of a scan in the queue (session B2 part 2)
 *   GET  /api/challenge           an ALTCHA challenge of the queue object for the next start (session C3) or lead (C5)
 *   POST /api/leads               {"name", "email", "website", "message", "report", "altcha"} → 201: the lead form
 *                                 "Hilfe bei der Umsetzung anfragen" (session C5, `sendLead` below)
 *
 * Since A5 part 5 (Fedor's answer (a), docs/decisions.md) the API Worker only accepts a start and passes it
 * on: it parses the small request body (at most 4 KB since C3), normalizes the address (the address rules without
 * DNS: a refused address gets HTTP 400 here, before anything leaves the Worker), takes the visitor key of
 * the connection and hands the start to the queue object (`start.ts`: cache, day cap, DNS check, rate limit
 * and the D1 writes run there). The object's answer goes back to the visitor unparsed, with the API's
 * headers. Status and report are read here: one D1 read, and the place in the queue while a scan waits.
 * The Worker never parses a report. No response is indexed.
 *
 * Session C3: a start carries the solution of an ALTCHA challenge (`{"url": "…", "altcha": "…"}`). This Worker only
 * checks its form (`altcha-payload.ts`, 403 `verification-failed` without one) and passes it on; the queue object creates
 * and verifies the challenges (`worker/src/queue/altcha.ts`): the API Worker's start measured up to 9 ms of CPU in C1, so
 * nothing that costs CPU is added here (`docs/decisions.md`, C3). Status, report, cancel, challenge and start have limits
 * of their own in this isolate's memory (`visitor-limits.ts`), checked before any D1 read or request to the queue object.
 */

export interface ApiDeps {
  db: D1Database;
  /** Hands the start to the queue object (`POST /start`); its answer goes back to the visitor unparsed. */
  start: (input: StartInput) => Promise<Response>;
  /** The place of a queued scan in the queue (0 running, 1 next); null when the queue does not know it. */
  position?: (id: string) => Promise<number | null>;
  /** Session B2 part 2: "Prüfung abbrechen" in the queue object; throws when the object did not answer. */
  cancel?: (id: string, token: string) => Promise<void>;
  /** Lab only: scans per hour per visitor (default 5, applied by the queue object). */
  ratePerHour?: number;
  /** Lab only: the queue runs the quick check. */
  force?: 'quick';
  /** Local `wrangler dev` only: exact fixture origins that skip the address rules (never set on Cloudflare). */
  exempt?: (url: URL) => boolean;
  /** Session C3: a new ALTCHA challenge of the queue object (`GET /challenge`); its answer goes back unparsed. */
  challenge?: () => Promise<Response>;
  /** Session C3: the visitor's limits of status, report, cancel, challenge and start; none when left out (tests, local `wrangler dev`). */
  limiter?: VisitorLimiter;
  /** The clock of the limits (tests). */
  now?: () => number;
  /**
   * Session C5: the gate of a lead in the queue object (`POST /lead-gate`): its ALTCHA solution and the visitor's limit of
   * leads; its answer (200, 403, 429, 503) unparsed.
   */
  leadGate?: (input: { visitor: string; altcha: string }) => Promise<Response>;
  /**
   * Session C5: the notification of a stored lead (Telegram, only its number and the time); never throws. None in some
   * tests. A result `{ok: false, reason}` is kept with the lead (`notice_error`), so `npm run leads` shows it.
   */
  notify?: (number: number, now: number) => Promise<{ ok: true } | { ok: false; reason: string } | void>;
}

/** Session C3: 4 KB (before 2 KB), for an address of up to 2,100 characters and an ALTCHA solution of up to 1,500. */
export const MAX_BODY_BYTES = 4096;
/**
 * Session C5: the body of a lead, 16 KB: the four fields at their longest (2,654 characters, at most 4 bytes each in UTF-8,
 * so about 10.6 KB) and an ALTCHA solution of up to 1,500.
 */
export const MAX_LEAD_BODY_BYTES = 16_384;
/** Session C5: at most this many leads of all visitors together per UTC day; then 503 `daily-limit` until 00:00 UTC. */
export const LEAD_DAY_CAP = 50;
const DAY_MS = 24 * 60 * 60 * 1000;

// Session B5 part 2: the security headers of the site on every answer of the API too (site-headers.ts), with a CSP and a
// Referrer-Policy of its own for JSON.
export const API_HEADERS: Record<string, string> = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex, nofollow, noarchive',
  'strict-transport-security': SITE_HEADERS['Strict-Transport-Security'],
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'permissions-policy': SITE_HEADERS['Permissions-Policy'],
  'x-frame-options': 'DENY',
  'content-security-policy': API_CSP,
};
const HEADERS = API_HEADERS;

function respond(a: Answer, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(a.body), { status: a.status, headers: { ...HEADERS, ...(a.retryAfter !== undefined ? { 'retry-after': String(a.retryAfter) } : {}), ...extra } });
}

/** A `Retry-After` of whole seconds, as our answers give it. */
const RETRY_AFTER = new RegExp('^[0-9]{1,7}$');

/** The statuses a start can answer with (A5 part 2 and 3; 403 since C3, a refused ALTCHA solution); anything else from the object is its own failure. */
const START_STATUSES = new Set([200, 202, 400, 403, 429, 503]);

/** The `limit` of a refusal by the visitor's limits of this Worker (`starts` as for the start budget of the queue object). */
const LIMIT_NAMES: Record<LimitKind, string> = { read: 'reads', cancel: 'cancel', start: 'starts', lead: 'leads' };

/** Session C3: 429 when the visitor's bucket of this kind is empty, else null (and one token taken). */
function limited(request: Request, deps: ApiDeps, kind: LimitKind): Response | null {
  if (deps.limiter === undefined) return null;
  const result = deps.limiter.take(kind, visitorKeyOf(request.headers.get('cf-connecting-ip')), (deps.now ?? Date.now)());
  if (result.allowed) return null;
  return respond(errorAnswer(429, 'rate-limited', { limit: LIMIT_NAMES[kind], retryAfterSeconds: result.retryAfterSeconds }, result.retryAfterSeconds));
}

/** Reads at most `maxBytes`; null when the body is larger (the rest is not read). */
async function readSmallBody(request: Request, maxBytes: number): Promise<string | null> {
  const announced = Number(request.headers.get('content-length') ?? '');
  if (Number.isFinite(announced) && announced > maxBytes) return null;
  const reader = request.body?.getReader();
  if (reader === undefined) return '';
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/** The small JSON body of a start or a cancel (at most `MAX_BODY_BYTES`; a lead `MAX_LEAD_BODY_BYTES`), parsed in this one place. */
async function readJsonBody(request: Request, maxBytes: number = MAX_BODY_BYTES): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  const type = request.headers.get('content-type') ?? '';
  if (!/^application\/json\b/i.test(type)) return { ok: false, response: respond(errorAnswer(415, 'unsupported-media-type')) };
  const text = await readSmallBody(request, maxBytes);
  if (text === null) return { ok: false, response: respond(errorAnswer(413, 'body-too-large')) };
  try {
    return { ok: true, body: JSON.parse(text) };
  } catch {
    return { ok: false, response: respond(errorAnswer(400, 'invalid-request')) };
  }
}

/** One field of a JSON object body; undefined for anything else. */
function fieldOf(body: unknown, name: string): unknown {
  return typeof body === 'object' && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>)[name] : undefined;
}

async function startScan(request: Request, deps: ApiDeps): Promise<Response> {
  const read = await readJsonBody(request);
  if (!read.ok) return read.response;
  const input = fieldOf(read.body, 'url');
  if (typeof input !== 'string') return respond(errorAnswer(400, 'invalid-request'));
  // Session C3: no start without the solution of an ALTCHA challenge; only its form is checked here.
  const altcha = fieldOf(read.body, 'altcha');
  if (!isAltchaPayloadShape(altcha)) return respond(errorAnswer(403, 'verification-failed'));

  const address = normalizeSiteAddress(input, deps.exempt);
  if (!address.ok) return respond(refusal(address.rejection));

  const handOver: StartInput = {
    url: address.url,
    visitor: visitorKeyOf(request.headers.get('cf-connecting-ip')),
    altcha,
    ...(deps.ratePerHour !== undefined ? { ratePerHour: deps.ratePerHour } : {}),
    ...(deps.force !== undefined ? { force: deps.force } : {}),
  };
  let answer: Response;
  try {
    answer = await deps.start(handOver);
  } catch {
    return respond(errorAnswer(503, 'queue-unavailable', {}, 60));
  }
  if (!START_STATUSES.has(answer.status)) {
    await answer.body?.cancel().catch(() => undefined);
    return respond(errorAnswer(503, 'queue-unavailable', {}, 60));
  }
  const retryAfter = answer.headers.get('retry-after');
  return new Response(answer.body, { status: answer.status, headers: { ...HEADERS, ...(retryAfter !== null && /^\d{1,7}$/.test(retryAfter) ? { 'retry-after': retryAfter } : {}) } });
}

/**
 * Session B2 part 2 (Fedor's answer 2): `POST /api/scans/{id}/cancel` with `{"token": "…"}`, the cancel token the
 * visitor got with the start. The queue object removes the visitor's token and the scan when nobody else waits for
 * it and it has not started. The answer is 204 whatever the queue did, so the call tells nobody whether other
 * visitors wait for the same address or whether a token was right.
 */
async function cancelScan(request: Request, id: string, deps: ApiDeps): Promise<Response> {
  const read = await readJsonBody(request);
  if (!read.ok) return read.response;
  const token = fieldOf(read.body, 'token');
  if (typeof token !== 'string' || !isCancelToken(token)) return respond(errorAnswer(400, 'invalid-request'));
  if (deps.cancel === undefined) return respond(errorAnswer(503, 'queue-unavailable', {}, 60));
  try {
    await deps.cancel(id, token);
  } catch {
    return respond(errorAnswer(503, 'queue-unavailable', {}, 60));
  }
  const { 'content-type': _type, ...headers } = HEADERS;
  return new Response(null, { status: 204, headers });
}

/** Session C3: `GET /api/challenge`, the queue object's answer with the API's headers (200 the challenge, 503 not configured). */
async function newChallenge(deps: ApiDeps): Promise<Response> {
  if (deps.challenge === undefined) return respond(errorAnswer(503, 'queue-unavailable', {}, 60));
  let answer: Response;
  try {
    answer = await deps.challenge();
  } catch {
    return respond(errorAnswer(503, 'queue-unavailable', {}, 60));
  }
  if (answer.status !== 200 && answer.status !== 503) {
    await answer.body?.cancel().catch(() => undefined);
    return respond(errorAnswer(503, 'queue-unavailable', {}, 60));
  }
  return new Response(answer.body, { status: answer.status, headers: HEADERS });
}

/** The statuses of the queue object's gate of a lead that go back to the visitor as they are. */
const LEAD_GATE_REFUSALS = new Set([403, 429, 503]);

/**
 * Session C5: `POST /api/leads`, the lead form ("Hilfe bei der Umsetzung anfragen"). In this order: the visitor's bucket of
 * this isolate (`lead`, before the body is read), the body (at most 16 KB), the fields (`parseLead` of
 * `@website-check/scanner/lead`, the same rules as the page: 400 `invalid-lead` with every problem), the form of the ALTCHA
 * solution (403), the cap of the day of all visitors (`LEAD_DAY_CAP`, one D1 read: 503 `daily-limit`), the gate in the
 * queue object (the solution verified and accepted once, the visitor's limit of leads in D1: 403, 429 or 503 as it
 * answers), then the lead in D1 (its number) and the notification. 201 `{ok: true}`: the answer says nothing about the
 * notification, which never holds it longer than 5 s; a failed notification is logged without personal data and the lead
 * stays in D1. Nothing of the lead goes back in any answer.
 */
async function sendLead(request: Request, deps: ApiDeps): Promise<Response> {
  const read = await readJsonBody(request, MAX_LEAD_BODY_BYTES);
  if (!read.ok) return read.response;
  const parsed = parseLead(read.body);
  if (!parsed.ok) return respond(errorAnswer(400, 'invalid-lead', { problems: parsed.problems }));
  const altcha = fieldOf(read.body, 'altcha');
  if (!isAltchaPayloadShape(altcha)) return respond(errorAnswer(403, 'verification-failed'));
  if (deps.leadGate === undefined) return respond(errorAnswer(503, 'queue-unavailable', {}, 60));
  const now = (deps.now ?? Date.now)();
  try {
    const dayStart = Date.parse(`${utcDay(now)}T00:00:00Z`);
    if ((await countLeadsSince(deps.db, dayStart)) >= LEAD_DAY_CAP) {
      const retryAfterSeconds = Math.max(1, Math.ceil((dayStart + DAY_MS - now) / 1000));
      return respond(errorAnswer(503, 'daily-limit', { retryAfterSeconds }, retryAfterSeconds));
    }
  } catch {
    return respond(errorAnswer(503, 'unavailable', {}, 60));
  }
  let gate: Response;
  try {
    gate = await deps.leadGate({ visitor: visitorKeyOf(request.headers.get('cf-connecting-ip')), altcha });
  } catch {
    return respond(errorAnswer(503, 'queue-unavailable', {}, 60));
  }
  if (gate.status !== 200) {
    if (!LEAD_GATE_REFUSALS.has(gate.status)) {
      await gate.body?.cancel().catch(() => undefined);
      return respond(errorAnswer(503, 'queue-unavailable', {}, 60));
    }
    const retryAfter = gate.headers.get('retry-after');
    return new Response(gate.body, { status: gate.status, headers: { ...HEADERS, ...(retryAfter !== null && RETRY_AFTER.test(retryAfter) ? { 'retry-after': retryAfter } : {}) } });
  }
  await gate.body?.cancel().catch(() => undefined);
  let number: number;
  try {
    number = await insertLead(deps.db, parsed.lead, now);
  } catch {
    return respond(errorAnswer(503, 'unavailable', {}, 60));
  }
  if (deps.notify !== undefined) {
    const notice = await deps.notify(number, now).catch(() => ({ ok: false as const, reason: 'network' }));
    // Review of C5: Workers Logs are off, so a notification that did not go out is kept with the lead (one more write).
    if (notice !== undefined && !notice.ok) await markLeadNotice(deps.db, number, notice.reason).catch(() => undefined);
  }
  return respond({ status: 201, body: { ok: true } });
}

export function createApi(deps: ApiDeps): (request: Request) => Promise<Response> {
  return async (request) => {
    const path = new URL(request.url).pathname;
    if (path === '/api/leads') {
      if (request.method !== 'POST') return respond(errorAnswer(405, 'method-not-allowed'), { allow: 'POST' });
      return limited(request, deps, 'lead') ?? sendLead(request, deps);
    }
    if (path === '/api/scans') {
      if (request.method !== 'POST') return respond(errorAnswer(405, 'method-not-allowed'), { allow: 'POST' });
      return limited(request, deps, 'start') ?? startScan(request, deps);
    }
    if (path === '/api/challenge') {
      if (request.method !== 'GET') return respond(errorAnswer(405, 'method-not-allowed'), { allow: 'GET' });
      return limited(request, deps, 'start') ?? newChallenge(deps);
    }
    const cancel = /^\/api\/scans\/([^/]+)\/cancel$/.exec(path);
    if (cancel !== null) {
      if (request.method !== 'POST') return respond(errorAnswer(405, 'method-not-allowed'), { allow: 'POST' });
      const id = cancel[1] ?? '';
      if (!isScanId(id)) return respond(errorAnswer(404, 'not-found'));
      return limited(request, deps, 'cancel') ?? cancelScan(request, id, deps);
    }
    const match = /^\/api\/scans\/([^/]+)(\/report)?$/.exec(path);
    if (match !== null) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return respond(errorAnswer(405, 'method-not-allowed'), { allow: 'GET, HEAD' });
      const id = match[1] ?? '';
      if (!isScanId(id)) return respond(errorAnswer(404, 'not-found'));
      const refused = limited(request, deps, 'read');
      if (refused !== null) return refused;
      if (match[2] === undefined) {
        const scan = await getScan(deps.db, id);
        if (scan === null) return respond(errorAnswer(404, 'not-found'));
        const position = scan.status === 'queued' && deps.position !== undefined ? await deps.position(id).catch(() => null) : null;
        return respond({ status: 200, body: scanBody(scan, false, position) });
      }
      const stored = await getReportText(deps.db, id);
      if (stored === null) return respond(errorAnswer(404, 'not-found'));
      if (stored.status !== 'done' || stored.report === null) return respond(errorAnswer(409, 'not-ready', { status: stored.status }));
      // The stored text as it is: the Worker never parses a report.
      return new Response(request.method === 'HEAD' ? null : stored.report, { status: 200, headers: HEADERS });
    }
    return respond(errorAnswer(404, 'not-found'));
  };
}
