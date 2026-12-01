import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createApi } from '../src/api/router.ts';
import { VISITOR_LIMITS, VisitorLimiter } from '../src/api/visitor-limits.ts';
import { ALTCHA_SHAPE } from './altcha-helpers.ts';

/**
 * Session C3: the limits of their own of status, report, cancel and the challenge (brief of stage C, C3; backlog of
 * B2 part 2), in the memory of the API Worker. The scan screen asks for the status every 2 s (web/components/scan/
 * live-scan.tsx, `POLL_MS`); three open tabs of one visitor must never be refused.
 */

const ID = 'abcdefghijklmnopqrstuvwxyz';
const TOKEN = 'zyxwvutsrqponmlkjihgfedcba';
const SCAN_ROW = { id: ID, url: 'https://kaffee-beispiel.de/', host: 'kaffee-beispiel.de', status: 'running', state: null, error: null, mode: 'full', created_at: 0, started_at: 0, finished_at: null, country: null, report: '{}' };

/** A D1 stand-in that answers every read with one running scan and counts the reads. */
function fakeDb(): { db: D1Database; reads: () => number } {
  let reads = 0;
  const statement = {
    bind: () => statement,
    first: async () => {
      reads += 1;
      return SCAN_ROW;
    },
    all: async () => {
      reads += 1;
      return { results: [SCAN_ROW] };
    },
  };
  return { db: { prepare: () => statement } as unknown as D1Database, reads: () => reads };
}

function harness(start = 1_800_000_000_000) {
  let clock = start;
  const limiter = new VisitorLimiter();
  const db = fakeDb();
  const calls = { position: 0, cancel: 0, challenge: 0, start: 0 };
  const api = createApi({
    db: db.db,
    now: () => clock,
    limiter,
    position: async () => {
      calls.position += 1;
      return 1;
    },
    cancel: async () => {
      calls.cancel += 1;
    },
    challenge: async () => {
      calls.challenge += 1;
      return new Response('{"parameters":{},"signature":"00"}', { status: 200, headers: { 'content-type': 'application/json' } });
    },
    start: async () => {
      calls.start += 1;
      return new Response('{"error":"rate-limited"}', { status: 429 });
    },
  });
  const headers = (ip: string) => ({ 'cf-connecting-ip': ip, 'content-type': 'application/json' });
  return {
    api,
    calls,
    reads: db.reads,
    advance: (ms: number) => {
      clock += ms;
    },
    status: (ip = '203.0.113.7') => api(new Request(`https://website-check.test/api/scans/${ID}`, { headers: headers(ip) })),
    report: (ip = '203.0.113.7') => api(new Request(`https://website-check.test/api/scans/${ID}/report`, { headers: headers(ip) })),
    cancel: (ip = '203.0.113.7') => api(new Request(`https://website-check.test/api/scans/${ID}/cancel`, { method: 'POST', headers: headers(ip), body: JSON.stringify({ token: TOKEN }) })),
    challenge: (ip = '203.0.113.7') => api(new Request('https://website-check.test/api/challenge', { headers: headers(ip) })),
    startScan: (ip = '203.0.113.7') => api(new Request('https://website-check.test/api/scans', { method: 'POST', headers: headers(ip), body: JSON.stringify({ url: 'kaffee-beispiel.de', altcha: ALTCHA_SHAPE }) })),
  };
}

const POLL_MS = Number((/export const POLL_MS = ([\d_]+);/.exec(readFileSync(resolve(import.meta.dirname, '../../web/components/scan/live-scan.tsx'), 'utf8'))?.[1] ?? 'NaN').replaceAll('_', ''));

describe('the limits of the visitor in the API Worker', () => {
  it('the scan screen polls every 2 s', () => {
    expect(POLL_MS).toBe(2_000);
    expect(VISITOR_LIMITS).toEqual({ read: { capacity: 60, perSecond: 2 }, cancel: { capacity: 6, perSecond: 0.1 }, start: { capacity: 20, perSecond: 1 / 3 }, lead: { capacity: 3, perSecond: 1 / 20 } });
    // Session C5: every bucket is full again within a minute (the Datenschutzerklärung says so).
    for (const l of Object.values(VISITOR_LIMITS)) expect(l.capacity / l.perSecond).toBeLessThanOrEqual(60);
  });

  it('three tabs of one visitor that poll every 2 s for an hour, each with its report at the end: never refused', async () => {
    const h = harness();
    let refused = 0;
    let requests = 0;
    // The tabs start a moment apart (opened one after the other), each polls on its own schedule.
    const offsets = [0, 700, 1_300];
    for (let t = 0; t < 3_600_000; t += 100) {
      for (const offset of offsets) {
        if (t >= offset && (t - offset) % POLL_MS === 0) {
          requests += 1;
          if ((await h.status()).status === 429) refused += 1;
        }
      }
      h.advance(100);
    }
    for (let i = 0; i < 3; i += 1) if ((await h.report()).status === 429) refused += 1;
    expect(requests).toBe(5_400);
    expect(refused).toBe(0);
  }, 30_000);

  it('a fourth and a fifth tab, and a reload of every tab at once, are not refused either', async () => {
    const h = harness();
    let refused = 0;
    for (let i = 0; i < 20; i += 1) if ((await h.status()).status === 429) refused += 1; // five tabs loaded at once, four requests each
    for (let t = 0; t < 600_000; t += POLL_MS / 2) {
      // four tabs: two requests every second
      for (let k = 0; k < 2; k += 1) if ((await h.status()).status === 429) refused += 1;
      h.advance(POLL_MS / 2);
    }
    expect(refused).toBe(0);
  });

  it('a client that floods the status is refused after the burst, with Retry-After, and costs no D1 read then', async () => {
    const h = harness();
    const answers = [];
    for (let i = 0; i < 100; i += 1) answers.push(await h.status());
    const refused = answers.filter((a) => a.status === 429);
    expect(answers.filter((a) => a.status === 200)).toHaveLength(60);
    expect(refused).toHaveLength(40);
    expect(await refused[0]!.json()).toEqual({ error: 'rate-limited', limit: 'reads', retryAfterSeconds: 1 });
    expect(refused[0]!.headers.get('retry-after')).toBe('1');
    expect(refused[0]!.headers.get('x-robots-tag')).toBe('noindex, nofollow, noarchive');
    expect(h.reads()).toBe(60);
    // Another visitor is not affected; the flooding one gets two a second again.
    expect((await h.status('198.51.100.9')).status).toBe(200);
    h.advance(1_000);
    expect((await h.status()).status).toBe(200);
    expect((await h.status()).status).toBe(200);
    expect((await h.status()).status).toBe(429);
  });

  it('the report counts with the status', async () => {
    const h = harness();
    for (let i = 0; i < 60; i += 1) await h.report();
    expect((await h.status()).status).toBe(429);
  });

  it('cancel: six at once, then one every 10 s; a refused cancel never reaches the queue object', async () => {
    const h = harness();
    const statuses = [];
    for (let i = 0; i < 8; i += 1) statuses.push((await h.cancel()).status);
    expect(statuses).toEqual([204, 204, 204, 204, 204, 204, 429, 429]);
    expect(h.calls.cancel).toBe(6);
    h.advance(10_000);
    expect((await h.cancel()).status).toBe(204);
    const refused = await h.cancel();
    expect(await refused.json()).toEqual({ error: 'rate-limited', limit: 'cancel', retryAfterSeconds: 10 });
    // The status of the same visitor has its own bucket.
    expect((await h.status()).status).toBe(200);
  });

  it('challenge and start: twenty at once, then one every 3 s; refused before the queue object', async () => {
    const h = harness();
    for (let i = 0; i < 15; i += 1) expect((await h.challenge()).status).toBe(200);
    // The fake queue object answers every start itself (a 429 of the start budget): five reach it, then the bucket is empty.
    for (let i = 0; i < 8; i += 1) await h.startScan();
    expect(h.calls.challenge).toBe(15);
    expect(h.calls.start).toBe(5);
    const refused = await h.challenge();
    expect(refused.status).toBe(429);
    expect(await refused.json()).toEqual({ error: 'rate-limited', limit: 'starts', retryAfterSeconds: 3 });
    expect(h.calls.challenge).toBe(15);
    h.advance(3_000);
    expect((await h.challenge()).status).toBe(200);
  });

  it('keeps at most 10,000 buckets: full ones go first, then the ones used longest ago', () => {
    const limiter = new VisitorLimiter(VISITOR_LIMITS, 3);
    limiter.take('read', 'a', 0);
    limiter.take('read', 'b', 0);
    limiter.take('read', 'c', 0);
    limiter.take('read', 'd', 60_000); // a, b and c are full again by now
    expect(limiter.size).toBe(1);
    for (const v of ['e', 'f', 'g']) limiter.take('read', v, 60_000);
    expect(limiter.size).toBe(3);
  });

  it('session C4: drops a bucket at the next call once it is full again for sure, a minute after its last use, also below the cap', () => {
    const limiter = new VisitorLimiter();
    limiter.take('cancel', '4:1', 0);
    limiter.take('read', '4:2', 30_000);
    expect(limiter.size).toBe(2);
    limiter.take('start', '4:3', 59_999); // the first bucket is 59.999 s old: kept
    expect(limiter.size).toBe(3);
    limiter.take('start', '4:3', 60_000); // now it is 60 s old and full: dropped
    expect(limiter.size).toBe(2);
    limiter.take('read', '4:4', 90_000); // the second is 60 s old: dropped; 4:3 stays
    expect(limiter.size).toBe(2);
    limiter.take('read', '4:4', 160_000); // only its own, new again
    expect(limiter.size).toBe(1);
  });

  it('session C4: dropping full buckets changes no answer (against plain token buckets that are never dropped)', () => {
    // The reference: the same token buckets, every one kept for ever.
    const kept = new Map<string, { tokens: number; at: number }>();
    const reference = (kind: keyof typeof VISITOR_LIMITS, visitor: string, now: number): string => {
      const limit = VISITOR_LIMITS[kind];
      const last = kept.get(`${kind}|${visitor}`);
      const tokens = last === undefined ? limit.capacity : Math.min(limit.capacity, last.tokens + ((now - last.at) / 1000) * limit.perSecond);
      if (tokens < 1) {
        kept.set(`${kind}|${visitor}`, { tokens, at: now });
        return JSON.stringify({ allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((1 - tokens) / limit.perSecond)) });
      }
      kept.set(`${kind}|${visitor}`, { tokens: tokens - 1, at: now });
      return JSON.stringify({ allowed: true });
    };
    const limiter = new VisitorLimiter();
    const kinds = ['read', 'cancel', 'start'] as const;
    let now = 0;
    let refused = 0;
    let largest = 0;
    // 300 bursts of one visitor and one kind (three visitors, every kind), 1 to 70 calls 0 to 600 ms apart, with
    // pauses of 0 to 2 minutes between them: around the refill times of 30 and 60 s.
    for (let burst = 0; burst < 300; burst += 1) {
      now += [0, 400, 3_000, 10_000, 29_999, 30_000, 59_999, 60_000, 61_000, 120_000][(burst * 7) % 10]!;
      const kind = kinds[burst % 3]!;
      const visitor = `4:${Math.floor(burst / 3) % 3}`;
      const calls = [1, 7, 21, 70, 5, 61][burst % 6]!;
      for (let i = 0; i < calls; i += 1) {
        now += [0, 0, 100, 600][(burst + i) % 4]!;
        const expected = reference(kind, visitor, now);
        expect(JSON.stringify(limiter.take(kind, visitor, now)), `burst ${burst}, call ${i}`).toBe(expected);
        if (expected.includes('false')) refused += 1;
        largest = Math.max(largest, limiter.size);
      }
    }
    expect(refused).toBeGreaterThan(500);
    expect(kept.size).toBe(9);
    expect(largest).toBeLessThan(9);
  });
});
