import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApi, LEAD_DAY_CAP, MAX_LEAD_BODY_BYTES, type ApiDeps } from '../src/api/router.ts';
import { leadNotice, notifyLead, sendTelegram, telegramConfig, TELEGRAM_API } from '../src/api/telegram.ts';
import { VisitorLimiter } from '../src/api/visitor-limits.ts';
import { telegramBase } from '../src/app.ts';
import { ALTCHA_SHAPE } from './altcha-helpers.ts';
import { D1_TEST_TIMEOUT_MS, localD1, type LocalD1 } from './d1.ts';

vi.setConfig({ testTimeout: D1_TEST_TIMEOUT_MS, hookTimeout: D1_TEST_TIMEOUT_MS });

/**
 * Session C5: the lead form's call of the API Worker (`POST /api/leads`, brief of stage C, C5) on the local D1: the fields,
 * the limits (the visitor's bucket of the isolate, the cap of the day, the gate of the queue object with the ALTCHA
 * solution and the visitor's limit in D1), the lead in D1 and its notification (Telegram, only the number and the time),
 * also when the notification fails. The gate of the queue object itself is tested in queue-object.test.ts.
 */

let d1: LocalD1;
beforeAll(async () => {
  d1 = await localD1();
}, 60_000);
afterAll(async () => {
  await d1?.dispose();
});
beforeEach(async () => {
  await d1.clear();
});

const NOW = Date.UTC(2026, 11, 1, 9, 15, 0);
const TOKEN = '123456789:AAbbCCddEEffGGhhIIjjKKllMMnnOOppQQr';
const CHAT = '987654321';
const LEAD = { name: 'Erika Beispiel', email: 'erika@beispiel.example', website: 'beispiel.example', message: 'Guten Tag,\r\nbitte helfen Sie mir.' };

const okGate = async (): Promise<Response> => new Response(JSON.stringify({ ok: true }), { status: 200 });

function api(extra: Partial<ApiDeps> = {}) {
  const calls = { gate: [] as { visitor: string; altcha: string }[], notify: [] as [number, number][] };
  const handler = createApi({
    db: d1.db,
    start: () => Promise.reject(new Error('no start in these tests')),
    leadGate: async (input) => {
      calls.gate.push(input);
      return okGate();
    },
    notify: async (n, at) => {
      calls.notify.push([n, at]);
    },
    now: () => NOW,
    ...extra,
  });
  return { handler, calls };
}

const post = (body: unknown, headers: Record<string, string> = {}): Request =>
  new Request('https://website-check.example/api/leads', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.7', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });

async function answer(response: Response): Promise<{ status: number; body: Record<string, unknown> }> {
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

const leads = async () => (await d1.db.prepare('SELECT id, created_at, scan_id, name, email, website, message, status FROM leads ORDER BY id').all()).results;

describe('POST /api/leads: a valid lead', () => {
  it('is stored with its number, notified with that number and the time, and answered 201 with nothing of the lead', async () => {
    const { handler, calls } = api();
    const response = await handler(post({ ...LEAD, report: null, altcha: ALTCHA_SHAPE }));
    expect(await answer(response)).toEqual({ status: 201, body: { ok: true } });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await leads()).toEqual([{ id: 1, created_at: NOW, scan_id: null, name: 'Erika Beispiel', email: 'erika@beispiel.example', website: 'beispiel.example', message: 'Guten Tag,\nbitte helfen Sie mir.', status: 'new' }]);
    expect(calls.gate).toEqual([{ visitor: '4:3405803783', altcha: ALTCHA_SHAPE }]);
    expect(calls.notify).toEqual([[1, NOW]]);
    // The next one gets the next number.
    await handler(post({ ...LEAD, altcha: ALTCHA_SHAPE }));
    expect((await leads()).map((r) => r.id)).toEqual([1, 2]);
  });

  it('keeps the report it came from while that scan exists; an unknown report id is stored as none', async () => {
    await d1.db.prepare('INSERT INTO sites (id, url, host, created_at) VALUES (1, ?1, ?2, ?3)').bind('https://beispiel.example/', 'beispiel.example', NOW).run();
    await d1.db.prepare("INSERT INTO scans (id, site_id, created_at, status) VALUES ('abcdefghijklmnopqrstuvwxyz', 1, ?1, 'queued')").bind(NOW).run();
    const { handler } = api();
    expect((await handler(post({ ...LEAD, report: 'abcdefghijklmnopqrstuvwxyz', altcha: ALTCHA_SHAPE }))).status).toBe(201);
    expect((await handler(post({ ...LEAD, report: 'zzzzzzzzzzzzzzzzzzzzzzzzzz', altcha: ALTCHA_SHAPE }))).status).toBe(201);
    expect((await leads()).map((r) => r.scan_id)).toEqual(['abcdefghijklmnopqrstuvwxyz', null]);
  });
});

describe('POST /api/leads: validation (the rules of @website-check/scanner/lead)', () => {
  it('refuses wrong fields with every problem (400 invalid-lead), before the gate and without a row', async () => {
    const { handler, calls } = api();
    const cases: [Record<string, unknown>, unknown[]][] = [
      [{ ...LEAD, name: '  ', email: 'erika(at)beispiel', message: '' }, [{ field: 'name', problem: 'empty' }, { field: 'email', problem: 'invalid' }, { field: 'message', problem: 'empty' }]],
      [{ ...LEAD, message: 'x'.repeat(2001) }, [{ field: 'message', problem: 'too-long' }]],
      [{ ...LEAD, name: 'Erika\u001b[31m Beispiel' }, [{ field: 'name', problem: 'invalid' }]],
      [{ ...LEAD, website: 'beispiel.example\u202e' }, [{ field: 'website', problem: 'invalid' }]],
      [{ ...LEAD, name: 'Erika\nBeispiel' }, [{ field: 'name', problem: 'invalid' }]],
      [{ ...LEAD, report: 'not-an-id' }, [{ field: 'report', problem: 'invalid' }]],
      [{ ...LEAD, email: 42 }, [{ field: 'email', problem: 'invalid' }]],
    ];
    for (const [body, problems] of cases) {
      expect(await answer(await handler(post({ ...body, altcha: ALTCHA_SHAPE }))), JSON.stringify(body).slice(0, 60)).toEqual({ status: 400, body: { error: 'invalid-lead', problems } });
    }
    expect(calls.gate).toEqual([]);
    expect(await leads()).toEqual([]);
  });

  it('refuses a lead without an ALTCHA solution of the right form (403), a body that is not JSON (415, 400) or too large (413)', async () => {
    const { handler, calls } = api();
    expect(await answer(await handler(post({ ...LEAD })))).toEqual({ status: 403, body: { error: 'verification-failed' } });
    expect(await answer(await handler(post({ ...LEAD, altcha: 'kurz' })))).toEqual({ status: 403, body: { error: 'verification-failed' } });
    expect((await handler(post('{"name":', {}))).status).toBe(400);
    expect((await handler(new Request('https://website-check.example/api/leads', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: 'x' }))).status).toBe(415);
    expect((await handler(post({ ...LEAD, message: 'ä'.repeat(MAX_LEAD_BODY_BYTES), altcha: ALTCHA_SHAPE }))).status).toBe(413);
    expect((await handler(new Request('https://website-check.example/api/leads'))).status).toBe(405);
    expect(calls.gate).toEqual([]);
    expect(await leads()).toEqual([]);
  });
});

describe('POST /api/leads: the limits', () => {
  it("passes the gate's refusals on as they are: a refused or replayed ALTCHA solution (403), the visitor's limit (429)", async () => {
    for (const [status, body, retryAfter] of [
      [403, { error: 'verification-failed' }, null],
      [429, { error: 'rate-limited', limit: 'leads', retryAfterSeconds: 3000 }, '3000'],
      [503, { error: 'not-configured' }, null],
    ] as const) {
      const { handler, calls } = api({ leadGate: async () => new Response(JSON.stringify(body), { status, headers: retryAfter === null ? {} : { 'retry-after': retryAfter } }) });
      const response = await handler(post({ ...LEAD, altcha: ALTCHA_SHAPE }));
      expect(await answer(response)).toEqual({ status, body });
      expect(response.headers.get('retry-after')).toBe(retryAfter);
      expect(calls.notify).toEqual([]);
    }
    // Anything else of the gate, or no answer at all, is our error.
    for (const leadGate of [async () => new Response('{}', { status: 500 }), async () => Promise.reject(new Error('gone'))]) {
      expect((await api({ leadGate }).handler(post({ ...LEAD, altcha: ALTCHA_SHAPE }))).status).toBe(503);
    }
    expect(await leads()).toEqual([]);
  });

  it(`the cap of the day of all visitors: the ${LEAD_DAY_CAP + 1}th lead of a UTC day gets 503 daily-limit until 00:00 UTC, without asking the gate`, async () => {
    for (let i = 0; i < LEAD_DAY_CAP; i += 1) {
      await d1.db.prepare("INSERT INTO leads (created_at, name, email, website, message) VALUES (?1, 'A', 'a@b.example', '', 'x')").bind(NOW - i * 60_000).run();
    }
    // One of yesterday does not count.
    await d1.db.prepare("INSERT INTO leads (created_at, name, email, website, message) VALUES (?1, 'A', 'a@b.example', '', 'x')").bind(NOW - 10 * 3600_000).run();
    const { handler, calls } = api();
    const response = await handler(post({ ...LEAD, altcha: ALTCHA_SHAPE }));
    const until = Math.ceil((Date.UTC(2026, 11, 2) - NOW) / 1000);
    expect(await answer(response)).toEqual({ status: 503, body: { error: 'daily-limit', retryAfterSeconds: until } });
    expect(response.headers.get('retry-after')).toBe(String(until));
    expect(calls.gate).toEqual([]);
  });

  it("the visitor's bucket of the isolate: three at once, then one every 20 s (429 limit leads, before the body is read)", async () => {
    let clock = NOW;
    const { handler, calls } = api({ limiter: new VisitorLimiter(), now: () => clock });
    for (let i = 0; i < 3; i += 1) expect((await handler(post({ ...LEAD, altcha: ALTCHA_SHAPE }))).status).toBe(201);
    const refused = await handler(post({ ...LEAD, altcha: ALTCHA_SHAPE }));
    expect(await answer(refused)).toEqual({ status: 429, body: { error: 'rate-limited', limit: 'leads', retryAfterSeconds: 20 } });
    // Another visitor is not touched; the same one again after 20 s.
    expect((await handler(post({ ...LEAD, altcha: ALTCHA_SHAPE }, { 'cf-connecting-ip': '203.0.113.8' }))).status).toBe(201);
    clock += 20_000;
    expect((await handler(post({ ...LEAD, altcha: ALTCHA_SHAPE }))).status).toBe(201);
    expect(calls.gate).toHaveLength(5);
  });
});

describe('the notification (Telegram, only the number and the time; Fedor, 30.11.2026)', () => {
  it('is "Neue Anfrage #<number>" and the time in Berlin, nothing else', () => {
    expect(leadNotice(12, NOW)).toBe('Neue Anfrage #12\n01.12.2026, 10:15');
    expect(leadNotice(3, Date.UTC(2026, 6, 1, 22, 5))).toBe('Neue Anfrage #3\n02.07.2026, 00:05');
  });

  it('goes to the Bot API as plain text to the chat of the secret, with nothing of the lead', async () => {
    const sent: { url: string; init: RequestInit }[] = [];
    const fetchFn = (async (url: string, init: RequestInit) => {
      sent.push({ url, init });
      return new Response(JSON.stringify({ ok: true, result: {} }), { status: 200 });
    }) as unknown as typeof fetch;
    const { handler } = api({ notify: (n, at) => notifyLead(telegramConfig(TOKEN, CHAT), n, at, fetchFn) });
    expect((await handler(post({ ...LEAD, altcha: ALTCHA_SHAPE }))).status).toBe(201);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.url).toBe(`${TELEGRAM_API}/bot${TOKEN}/sendMessage`);
    const body = JSON.parse(String(sent[0]?.init.body)) as Record<string, unknown>;
    expect(body).toEqual({ chat_id: CHAT, text: 'Neue Anfrage #1\n01.12.2026, 10:15' });
    for (const value of Object.values(LEAD)) expect(String(sent[0]?.init.body)).not.toContain(value.split('\r')[0]);
    // A message that went out leaves nothing with the lead.
    expect((await d1.db.prepare('SELECT notice_error FROM leads').all<{ notice_error: string | null }>()).results).toEqual([{ notice_error: null }]);
  });

  it('a failed notification leaves the lead in D1, answers 201, and logs one line without personal data and without the token', async () => {
    const failures: (typeof fetch)[] = [
      (async () => new Response(JSON.stringify({ ok: false, error_code: 500, description: `boom ${TOKEN}` }), { status: 500 })) as unknown as typeof fetch,
      (async () => {
        throw new TypeError(`fetch failed for ${TELEGRAM_API}/bot${TOKEN}/sendMessage`);
      }) as unknown as typeof fetch,
      (async () => new Response('not json', { status: 200 })) as unknown as typeof fetch,
    ];
    const logged: string[] = [];
    for (const fetchFn of failures) {
      const { handler } = api({ notify: (n, at) => notifyLead(telegramConfig(TOKEN, CHAT), n, at, fetchFn, (line) => logged.push(line)) });
      expect(await answer(await handler(post({ ...LEAD, altcha: ALTCHA_SHAPE })))).toEqual({ status: 201, body: { ok: true } });
    }
    expect((await leads()).map((r) => r.id)).toEqual([1, 2, 3]);
    // Review of C5: kept with the lead, for npm run leads (Workers Logs are off).
    expect((await d1.db.prepare('SELECT notice_error FROM leads ORDER BY id').all<{ notice_error: string | null }>()).results.map((r) => r.notice_error)).toEqual(['refused', 'network', 'refused']);
    expect(logged.map((l) => JSON.parse(l))).toEqual([
      { event: 'lead-notification-failed', lead: 1, reason: 'refused', status: 500 },
      { event: 'lead-notification-failed', lead: 2, reason: 'network' },
      { event: 'lead-notification-failed', lead: 3, reason: 'refused', status: 200 },
    ]);
    for (const line of logged) {
      expect(line).not.toContain(TOKEN.split(':')[1]);
      for (const value of [LEAD.name, LEAD.email, LEAD.website, 'Guten Tag']) expect(line).not.toContain(value);
    }
  });

  it('a Bot API that does not answer within 5 s is given up (the visitor waits no longer)', async () => {
    const hang = ((_url: string, init: RequestInit) => new Promise<Response>((_, reject) => init.signal?.addEventListener('abort', () => reject(init.signal?.reason)))) as unknown as typeof fetch;
    const started = Date.now();
    expect(await sendTelegram(telegramConfig(TOKEN, CHAT), 'x', hang, 50)).toEqual({ ok: false, reason: 'timeout' });
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('without the secrets (or with values not of their form) nothing is sent and the lead is still stored', async () => {
    expect(telegramConfig(undefined, CHAT)).toBeNull();
    expect(telegramConfig(TOKEN, undefined)).toBeNull();
    expect(telegramConfig('nicht-ein-token', CHAT)).toBeNull();
    expect(telegramConfig(TOKEN, '@kanal')).toBeNull();
    expect(telegramConfig(` ${TOKEN} `, ` ${CHAT}\n`)).toEqual({ token: TOKEN, chatId: CHAT, base: TELEGRAM_API });
    const logged: string[] = [];
    const { handler } = api({ notify: (n, at) => notifyLead(null, n, at, fetch, (line) => logged.push(line)) });
    expect((await handler(post({ ...LEAD, altcha: ALTCHA_SHAPE }))).status).toBe(201);
    expect(logged).toEqual(['{"event":"lead-notification-failed","lead":1,"reason":"not-configured"}']);
  });

  it('the fake Bot API of local wrangler dev only with the dev switch and a loopback origin', () => {
    expect(telegramBase({ DB: d1.db, DEV_MODE: '1', DEV_TELEGRAM_URL: 'http://127.0.0.1:8794' })).toBe('http://127.0.0.1:8794');
    expect(telegramBase({ DB: d1.db, DEV_TELEGRAM_URL: 'http://127.0.0.1:8794' })).toBe(TELEGRAM_API);
    expect(telegramBase({ DB: d1.db, DEV_MODE: '1', DEV_TELEGRAM_URL: 'https://evil.example' })).toBe(TELEGRAM_API);
  });
});
