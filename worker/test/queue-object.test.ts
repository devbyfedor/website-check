import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Capture } from '@website-check/scanner';
import { shopCapture } from '../../scanner/test/report-helpers.ts';
import { MemoryKv, utcDayOf } from '../src/queue/core.ts';
import { ALTCHA_KEY, solve, solvedPayload } from './altcha-helpers.ts';
import { D1_TEST_TIMEOUT_MS, countingD1, localD1, TABLES, type LocalD1 } from './d1.ts';

// Tests against the local D1 measure no time; the timeout only stops one whose local D1 never answers (test/d1.ts).
vi.setConfig({ testTimeout: D1_TEST_TIMEOUT_MS, hookTimeout: D1_TEST_TIMEOUT_MS });

/**
 * The production queue object `ScanQueueObject` itself (session fix-a5, review finding 31: no test ran
 * `worker/src/queue/object.ts`), with the findings of the session about its browser (47, 49, 50) and its day cap
 * (46). `cloudflare:workers` is a stub (worker/vitest.config.ts); Browser Run, the capture in the browser and the
 * trace page are fakes; the start, the queue, the drain, the report and D1 (the local one) are the real code.
 */

const fake = vi.hoisted(() => {
  interface FakeBrowser {
    id: number;
    connected: boolean;
    closed: boolean;
    version(): Promise<string>;
    target(): { createCDPSession(): Promise<object> };
    close(): Promise<void>;
  }
  const state = {
    acquired: 0,
    connects: 0,
    /** Connections that fail before one succeeds (finding 50). */
    connectFailures: 0,
    browsers: [] as FakeBrowser[],
    /** Called at the start of a browser's close; the close ends when the returned promise does (finding 49). */
    onClose: null as null | ((browser: FakeBrowser) => Promise<void>),
    /** Whether a browser was open while each quick check ran (finding 47). */
    openAtQuick: [] as boolean[],
    capture: null as null | (() => Capture),
    /** Session B2 part 2: a capture waits for this before it ends (a scan that is running while a visitor cancels). */
    captureGate: null as null | Promise<void>,
    log: [] as string[],
    /** Session C2: texts Browser Run throws at the next acquires, in turn (empty: the acquire works). */
    acquireAnswers: [] as string[],
    /** Session C2: what Browser Run's limits() reads. */
    reading: { usedBrowserTimeSeconds: 0, timeUntilNextAllowedBrowserAcquisition: 0 } as Record<string, number>,
    /** Session C2: every wait the code asked for (the fake sleep waits at most 5 ms). */
    sleeps: [] as number[],
  };
  const newBrowser = (): FakeBrowser => {
    const browser: FakeBrowser = {
      id: state.browsers.length + 1,
      connected: true,
      closed: false,
      version: async () => 'HeadlessChrome/152.0.0.0',
      target: () => ({ createCDPSession: async () => ({}) }),
      close: async () => {
        state.log.push(`close ${browser.id}`);
        if (state.onClose !== null) await state.onClose(browser);
        browser.connected = false;
        browser.closed = true;
      },
    };
    state.browsers.push(browser);
    return browser;
  };
  const puppeteer = {
    limits: async () => ({ ...state.reading }),
    history: async () => [],
    acquire: async () => {
      const refusal = state.acquireAnswers.shift();
      if (refusal !== undefined) {
        state.log.push('refused');
        throw new Error(refusal);
      }
      state.acquired += 1;
      state.log.push(`acquire ${state.acquired}`);
      return { sessionId: `session-${state.acquired}` };
    },
    connect: async () => {
      state.connects += 1;
      if (state.connectFailures > 0) {
        state.connectFailures -= 1;
        throw new Error('Unable to connect to existing session (it may still be in use or not ready yet) - retry or launch a new browser');
      }
      const browser = newBrowser();
      state.log.push(`connect ${browser.id}`);
      return browser;
    },
    // What @cloudflare/puppeteer 2.0.1 does: acquire, then connect (used by the object before fix-a5).
    launch: async (endpoint: unknown, options: unknown) => {
      const { sessionId } = await puppeteer.acquire();
      void endpoint;
      void options;
      void sessionId;
      return puppeteer.connect();
    },
  };
  return { state, puppeteer };
});

vi.mock('@cloudflare/puppeteer', () => ({ default: fake.puppeteer }));
vi.mock('../src/capture/axe-source.ts', () => ({ AXE_SOURCE: '' }));
vi.mock('../src/capture/visit.ts', () => ({
  TRACE_URL: 'https://trace.invalid/',
  traceBrowserVisit: async () => ({ visit: { country: 'AT', colo: 'VIE', source: 'browser-trace' }, ms: 1 }),
  traceObjectVisit: async () => ({ country: 'AT', colo: 'VIE', source: 'object-trace' }),
}));
vi.mock('../src/capture/cdp-events.ts', () => ({
  captureWithCdpEvents: async (browser: { closed: boolean }) => {
    if (browser.closed) throw new Error('browser closed under the capture');
    await new Promise((resolve) => setTimeout(resolve, 5));
    if (fake.state.captureGate !== null) await fake.state.captureGate;
    return { capture: fake.state.capture?.() ?? shopCapture(), stats: { homepageMs: 5, events: 1 } };
  },
}));
vi.mock('../src/capture/common.ts', async (original) => ({
  ...(await original<typeof import('../src/capture/common.ts')>()),
  // Launch spacing and polling in milliseconds instead of seconds.
  sleep: (ms: number) => {
    fake.state.sleeps.push(ms);
    return new Promise<void>((resolve) => setTimeout(resolve, Math.min(ms, 5)));
  },
}));
vi.mock('@website-check/scanner', async (original) => ({
  ...(await original<typeof import('@website-check/scanner')>()),
  createDohResolver: () => async () => ['93.184.215.14'],
  installPopupGuard: async () => ({ blocked: [] }),
  quickCapture: async (url: string) => {
    fake.state.openAtQuick.push(fake.state.browsers.some((b) => !b.closed));
    return { ...shopCapture(), requestedUrl: url, axe: null, adapter: 'quick-fetch' } as Capture;
  },
}));

const { ScanQueueObject } = await import('../src/queue/object.ts');

const SECRET = 'test-secret-of-the-unit-tests-only-0123456789';

class FakeStorage extends MemoryKv {
  alarm: number | null = null;
  async setAlarm(at: number): Promise<void> {
    this.alarm = at;
  }
  async getAlarm(): Promise<number | null> {
    return this.alarm;
  }
}

let d1: LocalD1;

function objectWith(storage: FakeStorage, env: Record<string, unknown> = {}, db: D1Database = d1.db) {
  const ctx = { storage, id: { jurisdiction: 'eu' } } as unknown as DurableObjectState;
  return new ScanQueueObject(ctx, { DB: db, BROWSER: {} as never, RATE_LIMIT_SECRET: SECRET, ALTCHA_HMAC_KEY: ALTCHA_KEY, ...env });
}

async function start(object: InstanceType<typeof ScanQueueObject>, url: string, extra: Record<string, unknown> = {}): Promise<{ status: number; body: Record<string, unknown> }> {
  // Session C3: every start carries a solution of a challenge signed with the object's key, unless the test gives its own.
  const altcha = 'altcha' in extra ? {} : { altcha: await solvedPayload() };
  const response = await object.fetch(new Request('https://queue/start', { method: 'POST', body: JSON.stringify({ url, visitor: '4:3405803853', ...altcha, ...extra }) }));
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

async function stats(object: InstanceType<typeof ScanQueueObject>): Promise<{ browserOpen: boolean; day: { full: number; quick: number; browserMs: number }; browsers: { closedAt: number | null; openMs: number | null; launchedAt: number }[] }> {
  return (await (await object.fetch(new Request('https://queue/stats'))).json()) as never;
}

async function scanRow(id: unknown): Promise<{ status: string; state: string | null; error: string | null; mode: string | null }> {
  return (await d1.db.prepare('SELECT status, state, error, mode FROM scans WHERE id = ?1').bind(id).all<{ status: string; state: string | null; error: string | null; mode: string | null }>()).results[0]!;
}

beforeAll(async () => {
  d1 = await localD1();
}, 60_000);

afterAll(async () => {
  await d1?.dispose();
});

beforeEach(async () => {
  await d1.clear();
  Object.assign(fake.state, { acquired: 0, connects: 0, connectFailures: 0, browsers: [], onClose: null, openAtQuick: [], capture: null, captureGate: null, log: [], acquireAnswers: [], reading: { usedBrowserTimeSeconds: 0, timeUntilNextAllowedBrowserAcquisition: 0 }, sleeps: [] });
});

describe('finding 31: the production queue object runs a scan from the start to the closed browser', () => {
  it('start, full check with the browser, report in D1, browser closed and its time counted', async () => {
    const object = objectWith(new FakeStorage());
    const started = await start(object, 'https://kaffee-beispiel.de/');
    expect(started.status).toBe(202);
    expect(started.body.queuePosition).toBe(1);
    await object.alarm();
    expect(await scanRow(started.body.id)).toEqual({ status: 'done', state: 'complete', error: null, mode: 'full' });
    expect(fake.state.log).toEqual(['acquire 1', 'connect 1', 'close 1']);
    const after = await stats(object);
    expect(after.browserOpen).toBe(false);
    expect(after.day.full).toBe(1);
    expect(after.browsers).toHaveLength(1);
    expect(after.browsers[0]?.closedAt).not.toBeNull();
    expect(after.day.browserMs).toBe(after.browsers[0]?.openMs);
  });

  it('finding 46 through the object: at the stored day cap a start writes nothing in D1, also in a fresh instance', async () => {
    const storage = new FakeStorage();
    const now = Date.now();
    await storage.put('day', { day: utcDayOf(now), accepted: 150, full: 80, quick: 70, browserMs: 0, exhausted: false });
    const counting = countingD1(d1.db);
    for (let instance = 0; instance < 3; instance += 1) {
      const refused = await start(objectWith(storage, {}, counting.db), `https://laden-${instance}-beispiel.de/`);
      expect(refused.status).toBe(503);
      expect(refused.body.error).toBe('daily-limit');
    }
    expect(counting.written()).toBe(0);
    for (const table of TABLES) expect((await d1.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).all<{ n: number }>()).results[0]?.n, table).toBe(0);
  });
});

describe('finding 47: the browser closes as soon as only quick checks are left', () => {
  it('a full check, then two quick checks: the browser is closed before the first quick check runs', async () => {
    const object = objectWith(new FakeStorage(), { QUEUE_MAX_PARALLEL: '1' });
    const full = await start(object, 'https://voll-beispiel.de/');
    const quick1 = await start(object, 'https://schnell-1-beispiel.de/', { force: 'quick' });
    const quick2 = await start(object, 'https://schnell-2-beispiel.de/', { force: 'quick' });
    for (let run = 0; run < 3 && (await d1.db.prepare("SELECT COUNT(*) AS n FROM scans WHERE status IN ('queued', 'running')").all<{ n: number }>()).results[0]?.n; run += 1) await object.alarm();
    expect((await scanRow(full.body.id)).mode).toBe('full');
    expect([(await scanRow(quick1.body.id)).mode, (await scanRow(quick2.body.id)).mode]).toEqual(['quick', 'quick']);
    expect(fake.state.openAtQuick).toEqual([false, false]);
    expect(fake.state.log).toEqual(['acquire 1', 'connect 1', 'close 1']);
  });

  it('control: a full check waiting behind the first keeps the browser open (one launch for both)', async () => {
    const object = objectWith(new FakeStorage(), { QUEUE_MAX_PARALLEL: '1' });
    await start(object, 'https://voll-1-beispiel.de/');
    await start(object, 'https://voll-2-beispiel.de/');
    await object.alarm();
    expect(fake.state.log).toEqual(['acquire 1', 'connect 1', 'close 1']);
  });
});

describe('finding 49: the time of a closed browser is counted from its own launch', () => {
  it('a new browser opened while the old one closes does not take over the old one\'s time', async () => {
    const object = objectWith(new FakeStorage());
    let opened!: () => void;
    const secondOpen = new Promise<void>((resolve) => (opened = resolve));
    fake.state.onClose = async (browser) => {
      if (browser.id !== 1) return;
      // While browser 1 closes, a new full check arrives and the same run opens browser 2.
      expect((await start(object, 'https://zweite-beispiel.de/')).status).toBe(202);
      const wait = setInterval(() => {
        if (fake.state.browsers.length >= 2) opened();
      }, 1);
      await secondOpen;
      clearInterval(wait);
      await new Promise((resolve) => setTimeout(resolve, 30));
    };
    await start(object, 'https://erste-beispiel.de/');
    await object.alarm();
    const after = await stats(object);
    expect(fake.state.log.filter((l) => !l.startsWith('acquire'))).toEqual(['connect 1', 'close 1', 'connect 2', 'close 2']);
    expect(after.browsers).toHaveLength(2);
    const [first, second] = after.browsers;
    // Browser 1 was open until its slow close ended, after browser 2 had launched.
    expect(first?.closedAt).not.toBeNull();
    expect(first!.closedAt!).toBeGreaterThan(second!.launchedAt);
    expect(first!.openMs!).toBe(first!.closedAt! - first!.launchedAt);
    expect(second!.openMs!).toBe(second!.closedAt! - second!.launchedAt);
    expect(after.day.browserMs).toBe(first!.openMs! + second!.openMs!);
  });
});

describe('finding 44: when D1 takes neither the report nor the error, the queue writes the error with its next alarm', () => {
  it('the scan does not stay running until the hourly cron: one minute later it is our error', async () => {
    const storage = new FakeStorage();
    let failing = false;
    const db = new Proxy(d1.db, {
      get(target, prop) {
        if (failing && (prop === 'prepare' || prop === 'batch')) {
          return () => {
            throw new Error('Too many subrequests.');
          };
        }
        const value: unknown = Reflect.get(target, prop);
        return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
      },
    });
    fake.state.capture = () => {
      failing = true;
      return shopCapture();
    };
    const object = objectWith(storage, {}, db);
    const started = await start(object, 'https://kaffee-beispiel.de/');
    await object.alarm();
    expect((await scanRow(started.body.id)).status).toBe('running');
    // The next try is set a minute ahead, not only for the next scan.
    expect(storage.alarm).not.toBeNull();
    expect(storage.alarm! - Date.now()).toBeGreaterThan(30_000);
    failing = false;
    await object.alarm();
    const row = await scanRow(started.body.id);
    expect(row.status).toBe('error');
    expect(row.error).toMatch(/^save-failed: /);
  });
});

describe('finding 50: a session acquired without a connection is retried, or closed by Browser Run and counted', () => {
  it('the connection fails once: one more try, the scan runs, the browser is closed', async () => {
    fake.state.connectFailures = 1;
    const object = objectWith(new FakeStorage());
    const started = await start(object, 'https://kaffee-beispiel.de/');
    await object.alarm();
    expect(await scanRow(started.body.id)).toMatchObject({ status: 'done', state: 'complete' });
    expect([fake.state.acquired, fake.state.connects]).toEqual([1, 2]);
    expect(fake.state.log).toEqual(['acquire 1', 'connect 1', 'close 1']);
  });

  it('the connection fails twice: the scan is our error, and the session counts with its keep-alive of 20 s', async () => {
    fake.state.connectFailures = 2;
    const object = objectWith(new FakeStorage());
    const started = await start(object, 'https://kaffee-beispiel.de/');
    await object.alarm();
    const row = await scanRow(started.body.id);
    expect(row.status).toBe('error');
    expect(row.error).toMatch(/^queue: /);
    expect(fake.state.acquired).toBe(1);
    const after = await stats(object);
    expect(after.browserOpen).toBe(false);
    expect(after.day.browserMs).toBeGreaterThanOrEqual(20_000);
  });
});

describe('session B2 part 2: "Prüfung abbrechen" through the production queue object', () => {
  async function cancel(object: InstanceType<typeof ScanQueueObject>, id: unknown, token: unknown): Promise<string> {
    const response = await object.fetch(new Request('https://queue/cancel', { method: 'POST', body: JSON.stringify({ id, token }) }));
    return ((await response.json()) as { outcome: string }).outcome;
  }
  const waitFor = async (check: () => Promise<boolean>): Promise<void> => {
    for (let i = 0; i < 400 && !(await check()); i += 1) await new Promise((resolve) => setTimeout(resolve, 5));
  };

  it('a scan cancelled in the queue never starts a browser, ends in D1 as cancelled, and is never reused', async () => {
    const object = objectWith(new FakeStorage());
    const started = await start(object, 'https://kaffee-beispiel.de/');
    expect(started.status).toBe(202);
    expect(started.body.cancelToken).toMatch(/^[a-z2-7]{26}$/);
    expect(started.body.displayHost).toBe('kaffee-beispiel.de');
    expect(await cancel(object, started.body.id, started.body.cancelToken)).toBe('removed');
    expect(await scanRow(started.body.id)).toEqual({ status: 'error', state: null, error: 'cancelled', mode: null });
    await object.alarm();
    expect(fake.state.acquired).toBe(0);
    expect(fake.state.log).toEqual([]);
    const again = await start(object, 'https://kaffee-beispiel.de/', { visitor: '4:16909060' });
    expect(again.status).toBe(202);
    expect(again.body.id).not.toBe(started.body.id);
  });

  it('a scan another visitor joined stays for that visitor and runs to its report', async () => {
    const object = objectWith(new FakeStorage());
    const first = await start(object, 'https://kaffee-beispiel.de/');
    const second = await start(object, 'https://kaffee-beispiel.de/', { visitor: '4:16909060' });
    expect(second.status).toBe(200);
    expect(second.body).toMatchObject({ id: first.body.id, cached: true, status: 'queued', displayHost: 'kaffee-beispiel.de' });
    expect(second.body.cancelToken).toMatch(/^[a-z2-7]{26}$/);
    expect(second.body.cancelToken).not.toBe(first.body.cancelToken);
    expect(await cancel(object, first.body.id, first.body.cancelToken)).toBe('kept');
    expect((await scanRow(first.body.id)).status).toBe('queued');
    await object.alarm();
    expect(await scanRow(first.body.id)).toEqual({ status: 'done', state: 'complete', error: null, mode: 'full' });
    expect(fake.state.acquired).toBe(1);
    expect(await cancel(object, first.body.id, second.body.cancelToken)).toBe('unknown');
    expect((await scanRow(first.body.id)).status).toBe('done');
  });

  it('a running scan is not stopped: the cancel changes nothing and the report is saved', async () => {
    const object = objectWith(new FakeStorage());
    const started = await start(object, 'https://kaffee-beispiel.de/');
    let open: () => void = () => undefined;
    fake.state.captureGate = new Promise<void>((resolve) => {
      open = resolve;
    });
    const run = object.alarm();
    await waitFor(async () => (await scanRow(started.body.id)).status === 'running');
    expect((await scanRow(started.body.id)).status).toBe('running');
    expect(await cancel(object, started.body.id, started.body.cancelToken)).toBe('running');
    open();
    await run;
    expect(await scanRow(started.body.id)).toEqual({ status: 'done', state: 'complete', error: null, mode: 'full' });
    expect(fake.state.acquired).toBe(1);
  });

  it('a wrong token or a malformed request changes nothing', async () => {
    const object = objectWith(new FakeStorage());
    const started = await start(object, 'https://kaffee-beispiel.de/');
    expect(await cancel(object, started.body.id, 'a'.repeat(26))).toBe('not-holder');
    const malformed = await object.fetch(new Request('https://queue/cancel', { method: 'POST', body: JSON.stringify({ id: started.body.id, token: 'kurz' }) }));
    expect(malformed.status).toBe(500);
    expect((await scanRow(started.body.id)).status).toBe('queued');
    await object.alarm();
    expect((await scanRow(started.body.id)).status).toBe('done');
  });
});
describe('session C2: a refused browser launch through the production queue object (Fedor\'s answer 1 after C1)', () => {
  const TOO_MANY = 'Unable to create new browser: code: 429: message: Too many requests';
  const DAY_USED = 'Unable to create new browser: code: 429: message: Browser time limit exceeded for today';

  async function day(object: InstanceType<typeof ScanQueueObject>): Promise<{ exhausted: boolean; full: number; quick: number }> {
    return ((await (await object.fetch(new Request('https://queue/stats'))).json()) as { day: { exhausted: boolean; full: number; quick: number } }).day;
  }

  async function launches(object: InstanceType<typeof ScanQueueObject>): Promise<{ browsers: { refusals: string[]; waitedMs: number }[]; launchFailures: { kind: string; refusals: string[] }[] }> {
    return (await (await object.fetch(new Request('https://queue/stats'))).json()) as never;
  }

  it('refused once by the 20 s rule: one more attempt after 22 s, a full check, the day stays open for the next one', async () => {
    const object = objectWith(new FakeStorage());
    fake.state.acquireAnswers = [TOO_MANY];
    const first = await start(object, 'https://kaffee-beispiel.de/');
    await object.alarm();
    expect(await scanRow(first.body.id)).toEqual({ status: 'done', state: 'complete', error: null, mode: 'full' });
    expect(fake.state.log).toEqual(['refused', 'acquire 1', 'connect 1', 'close 1']);
    expect(fake.state.sleeps).toContain(22_000);
    expect((await launches(object)).browsers[0]?.refusals).toEqual([TOO_MANY]);
    expect(await day(object)).toMatchObject({ exhausted: false, full: 1, quick: 0 });
    const second = await start(object, 'https://tee-beispiel.de/');
    await object.alarm();
    expect((await scanRow(second.body.id)).mode).toBe('full');
    expect(await day(object)).toMatchObject({ exhausted: false, full: 2, quick: 0 });
  });

  it('refused twice without the day\'s end: the scan is our error, no quick check, the day stays open', async () => {
    const object = objectWith(new FakeStorage());
    fake.state.acquireAnswers = [TOO_MANY, TOO_MANY];
    const refused = await start(object, 'https://kaffee-beispiel.de/');
    await object.alarm();
    const row = await scanRow(refused.body.id);
    expect(row.status).toBe('error');
    expect(row.error).toMatch(/^queue: browser launch refused twice: .*Too many requests/);
    expect(fake.state.openAtQuick).toEqual([]);
    expect(await day(object)).toMatchObject({ exhausted: false, full: 0, quick: 0 });
    expect((await launches(object)).launchFailures).toEqual([expect.objectContaining({ kind: 'refused-twice', refusals: [TOO_MANY, TOO_MANY] })]);
    // The next scan of the day gets the full check.
    const next = await start(object, 'https://tee-beispiel.de/');
    await object.alarm();
    expect(await scanRow(next.body.id)).toMatchObject({ status: 'done', mode: 'full' });
  });

  it('Browser Run\'s answer at the daily limit: the day is used up and the scan gets the quick check', async () => {
    const object = objectWith(new FakeStorage());
    fake.state.acquireAnswers = [DAY_USED];
    const started = await start(object, 'https://kaffee-beispiel.de/');
    await object.alarm();
    expect(await scanRow(started.body.id)).toMatchObject({ status: 'done', mode: 'quick' });
    expect(fake.state.log).toEqual(['refused']);
    expect(await day(object)).toMatchObject({ exhausted: true, full: 0, quick: 1 });
    expect((await launches(object)).launchFailures).toEqual([expect.objectContaining({ kind: 'day-used-up', refusals: [DAY_USED] })]);
  });

  it('a refusal while Cloudflare\'s own count is at the budget: the day is used up and the scan gets the quick check', async () => {
    const object = objectWith(new FakeStorage());
    fake.state.acquireAnswers = [TOO_MANY];
    const started = await start(object, 'https://kaffee-beispiel.de/');
    // The count before the attempt still leaves room; the refusal comes with a count at the budget (the fake reads the
    // same value every time, so the count is set when the refusal is thrown).
    const shift = fake.state.acquireAnswers.shift.bind(fake.state.acquireAnswers);
    fake.state.acquireAnswers.shift = () => {
      const answer = shift();
      if (answer !== undefined) fake.state.reading = { usedBrowserTimeSeconds: 500, timeUntilNextAllowedBrowserAcquisition: 0 };
      return answer;
    };
    await object.alarm();
    expect(await scanRow(started.body.id)).toMatchObject({ status: 'done', mode: 'quick' });
    expect(fake.state.log).toEqual(['refused']);
    expect(await day(object)).toMatchObject({ exhausted: true, quick: 1 });
  });
});

describe('session C3: ALTCHA on the start, through the production queue object', () => {
  const rows = async (): Promise<Record<string, number>> => {
    const out: Record<string, number> = {};
    for (const table of TABLES) out[table] = (await d1.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).all<{ n: number }>()).results[0]?.n ?? -1;
    return out;
  };
  const empty = Object.fromEntries(TABLES.map((t) => [t, 0]));
  const challengeOf = async (object: InstanceType<typeof ScanQueueObject>) => {
    const response = await object.fetch(new Request('https://queue/challenge'));
    return { status: response.status, body: (await response.json()) as Record<string, unknown> };
  };

  it('a start without a solution, with a wrong one and with an expired one is refused (403), before any D1 read or write', async () => {
    const counting = countingD1(d1.db);
    const counted = objectWith(new FakeStorage(), {}, counting.db);
    const good = JSON.parse(atob(await solvedPayload())) as { solution: { derivedKey: string } };
    const wrong = btoa(JSON.stringify({ ...good, solution: { ...good.solution, derivedKey: '0'.repeat(64) } }));
    for (const [name, altcha] of [['without', undefined], ['not one', 'A'.repeat(64)], ['wrong', wrong], ['expired', await solvedPayload({ now: Date.now() - 301_000 })], ['another key', await solvedPayload({ key: `${'x'.repeat(40)}-another` })]] as const) {
      const answer = await start(counted, 'https://kaffee-beispiel.de/', { altcha });
      expect(answer, name).toEqual({ status: 403, body: { error: 'verification-failed' } });
    }
    expect(counting.queries()).toBe(0);
    expect(await rows()).toEqual(empty);
    expect((await stats(counted) as unknown as { altcha: Record<string, number> }).altcha).toEqual({ ok: 0, malformed: 2, expired: 1, invalid: 2, replayed: 0 });
  });

  it('a valid solution is accepted once; its replay is refused, also by the object after a restart', async () => {
    const storage = new FakeStorage();
    const altcha = await solvedPayload();
    const first = await start(objectWith(storage), 'https://kaffee-beispiel.de/', { altcha });
    expect(first.status).toBe(202);
    const again = await start(objectWith(storage), 'https://kaffee-beispiel.de/', { altcha });
    expect(again).toEqual({ status: 403, body: { error: 'verification-failed' } });
    // The replay wrote nothing: one scan, one visitor row.
    expect((await rows()).scans).toBe(1);
    // Another solution of the same visitor is a start again (the cache answers it).
    expect((await start(objectWith(storage), 'https://kaffee-beispiel.de/')).status).toBe(200);
  });

  it("the object's own challenge is the production one, and its solution (found as the page finds it) starts a scan", async () => {
    const object = objectWith(new FakeStorage());
    const now = Date.now();
    const { status, body } = await challengeOf(object);
    expect(status).toBe(200);
    const parameters = body.parameters as Record<string, unknown>;
    expect(parameters).toMatchObject({ algorithm: 'PBKDF2/SHA-256', cost: 1_000, keyLength: 32 });
    expect(Number(parameters.expiresAt)).toBeGreaterThanOrEqual(Math.floor(now / 1000) + 299);
    expect(Number(parameters.expiresAt)).toBeLessThanOrEqual(Math.floor(now / 1000) + 301);
    const altcha = await solve(body as never);
    expect((await start(object, 'https://kaffee-beispiel.de/', { altcha })).status).toBe(202);
  }, 60_000);

  it('without the key (or one too short) no challenge and no start: 503 not-configured, nothing written', async () => {
    for (const ALTCHA_HMAC_KEY of [undefined, 'short']) {
      const object = objectWith(new FakeStorage(), { ALTCHA_HMAC_KEY });
      expect(await challengeOf(object)).toEqual({ status: 503, body: { error: 'not-configured' } });
      expect(await start(object, 'https://kaffee-beispiel.de/')).toEqual({ status: 503, body: { error: 'not-configured' } });
    }
    expect(await rows()).toEqual(empty);
  });

  it('the easy challenges of the integration tests only in local wrangler dev', async () => {
    const dev = await challengeOf(objectWith(new FakeStorage(), { DEV_MODE: '1', DEV_ALTCHA: 'easy' }));
    expect((dev.body.parameters as Record<string, unknown>).cost).toBe(1);
    const prod = await challengeOf(objectWith(new FakeStorage(), { DEV_ALTCHA: 'easy' }));
    expect((prod.body.parameters as Record<string, unknown>).cost).toBe(1_000);
  });
});

describe('session C5: the gate of a lead (ALTCHA and the visitor limit of leads), through the production queue object', () => {
  const gate = async (object: InstanceType<typeof ScanQueueObject>, body: Record<string, unknown>) => {
    const response = await object.fetch(new Request('https://queue/lead-gate', { method: 'POST', body: JSON.stringify(body) }));
    return { status: response.status, body: (await response.json()) as Record<string, unknown>, retryAfter: response.headers.get('retry-after') };
  };
  const leadRows = async (): Promise<number> => (await d1.db.prepare('SELECT COUNT(*) AS n FROM leads').all<{ n: number }>()).results[0]?.n ?? -1;

  it('a valid solution passes once; its replay is refused (403), and so is a solution that already started a scan', async () => {
    const storage = new FakeStorage();
    const altcha = await solvedPayload();
    expect(await gate(objectWith(storage), { visitor: '4:3405803853', altcha })).toEqual({ status: 200, body: { ok: true }, retryAfter: null });
    expect(await gate(objectWith(storage), { visitor: '4:3405803853', altcha })).toEqual({ status: 403, body: { error: 'verification-failed' }, retryAfter: null });
    const used = await solvedPayload();
    expect((await start(objectWith(storage), 'https://kaffee-beispiel.de/', { altcha: used })).status).toBe(202);
    expect((await gate(objectWith(storage), { visitor: '4:3405803853', altcha: used })).status).toBe(403);
    // The gate never writes a lead (the API Worker does, after it).
    expect(await leadRows()).toBe(0);
  });

  it('without a solution, with a wrong or an expired one: 403 before any D1 query', async () => {
    const counting = countingD1(d1.db);
    const object = objectWith(new FakeStorage(), {}, counting.db);
    const good = JSON.parse(atob(await solvedPayload())) as { solution: { derivedKey: string } };
    const wrong = btoa(JSON.stringify({ ...good, solution: { ...good.solution, derivedKey: '0'.repeat(64) } }));
    for (const altcha of [wrong, await solvedPayload({ now: Date.now() - 301_000 })]) {
      expect((await gate(object, { visitor: '4:3405803853', altcha })).status).toBe(403);
    }
    // Not the shape the API Worker sends (no solution, a visitor that is not a key of ours): our fault, 500.
    expect((await gate(object, { visitor: '4:3405803853' })).status).toBe(500);
    expect((await gate(object, { visitor: 'erika@example.org', altcha: await solvedPayload() })).status).toBe(500);
    expect(counting.queries()).toBe(0);
  });

  it('the visitor limit of leads: 3 an hour (the 4th is 429 with Retry-After), other visitors are not touched', async () => {
    const storage = new FakeStorage();
    for (let i = 0; i < 3; i += 1) expect((await gate(objectWith(storage), { visitor: '4:3405803853', altcha: await solvedPayload() })).status).toBe(200);
    const fourth = await gate(objectWith(storage), { visitor: '4:3405803853', altcha: await solvedPayload() });
    expect(fourth.status).toBe(429);
    expect(fourth.body).toMatchObject({ error: 'rate-limited', limit: 'leads' });
    expect(Number(fourth.retryAfter)).toBeGreaterThan(3500);
    expect((await gate(objectWith(storage), { visitor: '4:3405803854', altcha: await solvedPayload() })).status).toBe(200);
    // The leads count in the visitor's state of the day, not in the starts: the same visitor can still start a check.
    expect((await start(objectWith(storage), 'https://kaffee-beispiel.de/')).status).toBe(202);
  });

  it('without the secret of the visitor hash nothing can be counted: 503 not-configured', async () => {
    expect((await gate(objectWith(new FakeStorage(), { RATE_LIMIT_SECRET: undefined }), { visitor: '4:3405803853', altcha: await solvedPayload() })).body).toEqual({ error: 'not-configured' });
  });
});
