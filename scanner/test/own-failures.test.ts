import { describe, expect, it } from 'vitest';
import { analyzeSecurity } from '../src/analyzers/security.ts';
import { notAllowedCapture } from '../src/capture/failure.ts';
import type { Capture } from '../src/capture/types.ts';
import { DEFAULT_RULES, RULES_FILE } from '../src/data.ts';
import { SCANNER_VERSION } from '../src/index.ts';
import { quickCapture } from '../src/quick/quick-capture.ts';
import { buildReport } from '../src/report/build.ts';
import { validateReport } from '../src/report/validate.ts';
import { createDohResolver } from '../src/security/doh.ts';
import { isConnectionFailure, isConnectionReset } from '../src/security/fetch-errors.ts';
import { probeHttpRedirect } from '../src/security/http-probe.ts';
import { createUrlGuard, describeRejection } from '../src/security/ssrf.ts';
import { shopCapture } from './report-helpers.ts';

/**
 * Review findings 32 and 80 (session fix-a5), built from the review's reproductions (fake resolver and fake
 * `fetch`, no network, invented names): a failure on our side during a check (the name lookup failed, the Worker
 * used up its subrequests, an internal error) gave a final report "the address was refused by the SSRF
 * protection" (32) or the hint "Unter http:// nicht erreichbar" (80), both statements about the site.
 */

const SITE = 'https://www.gewoehnliche-seite-erfunden.de/';
const page = (async () => new Response('<html lang="de"><title>ok</title><body>Hallo</body></html>', { status: 200, headers: { 'content-type': 'text/html' } })) as unknown as typeof fetch;

function report(capture: Capture, mode: 'full' | 'quick' = 'quick') {
  return buildReport({ id: 'abcdefghijklmnopqrstuvwxyz', createdAt: '2026-11-24T10:00:00.000Z', siteUrl: SITE, mode, capture, rules: DEFAULT_RULES, scannerVersion: SCANNER_VERSION, rulesUpdated: RULES_FILE.updated }).report;
}

describe('finding 32: a failed name lookup during the check is our failure, not a refused address', () => {
  for (const [name, doh] of [
    ['the resolver answers HTTP 503', (async () => new Response('busy', { status: 503 })) as unknown as typeof fetch],
    ['the subrequests are used up', (async () => {
      throw new Error('Too many subrequests.');
    }) as unknown as typeof fetch],
  ] as const) {
    it(`quick check, ${name}: state failed (reason other), not not-allowed; valid; not cached`, async () => {
      const guard = createUrlGuard({ resolve: createDohResolver(doh) });
      const capture = await quickCapture(SITE, { guard, userAgent: 'UA', fetch: page });
      expect(capture.failure?.reason).toBe('other');
      expect(capture.failure?.message).toMatch(/^name lookup failed during the scan: dns-error/);
      const built = report(capture);
      expect(validateReport(built)).toEqual([]);
      expect(built.state).toBe('failed');
      expect(built.failure).toEqual({ reason: 'other', status: null });
      expect(JSON.stringify(built)).not.toContain('report-not-allowed');
    });
  }

  it('a browser capture refused by a failed lookup, saved before the fix, is decided again', () => {
    const verdict = { allowed: false as const, url: SITE, rejection: 'dns-error' as const, detail: 'name resolution failed: Too many subrequests.' };
    const capture = notAllowedCapture('cloudflare-browser-run', shopCapture().environment, SITE, describeRejection(verdict), 'cdp-events');
    const built = report(capture, 'full');
    expect(built.state).toBe('failed');
    expect(built.failure?.reason).toBe('other');
  });

  it('control: a real refusal of the address stays not-allowed', async () => {
    const guard = createUrlGuard({ resolve: async () => ['127.0.0.1'] });
    const capture = await quickCapture(SITE, { guard, userAgent: 'UA', fetch: page });
    expect(capture.failure?.reason).toBe('not-allowed');
    expect(report(capture).state).toBe('not-allowed');
  });

  it('quick check: a request that failed on our side is not "unreachable"', async () => {
    const guard = createUrlGuard({ resolve: async () => ['93.184.215.14'] });
    const throwing = (async () => {
      throw new Error('Too many subrequests.');
    }) as unknown as typeof fetch;
    const capture = await quickCapture(SITE, { guard, userAgent: 'UA', fetch: throwing });
    expect(capture.failure?.reason).toBe('other');
    const refused = (async () => {
      throw new TypeError('fetch failed', { cause: Object.assign(new Error('connect ECONNREFUSED 93.184.215.14:443'), { code: 'ECONNREFUSED' }) });
    }) as unknown as typeof fetch;
    expect((await quickCapture(SITE, { guard, userAgent: 'UA', fetch: refused })).failure?.reason).toBe('unreachable');
  });
});

describe('finding 80: only a failed connection is "Unter http:// nicht erreichbar"', () => {
  const guard = createUrlGuard({ resolve: async () => ['93.184.216.34'] });
  const probe = async (impl: () => Promise<Response>) => {
    const result = await probeHttpRedirect('http://wc-review-erfunden.de/', { guard, fetch: impl as unknown as typeof fetch });
    const security = analyzeSecurity({ finalUrl: 'https://wc-review-erfunden.de/', mainDocument: { status: 200, headers: {}, redirectChain: [] }, page: null, httpProbe: result } as unknown as Capture);
    return { outcome: result.outcome, result: security.httpRedirect.result, textId: security.httpRedirect.textId };
  };

  it('the subrequest limit and an internal error are a manual check, not "nicht erreichbar"', async () => {
    for (const error of [new Error('Too many subrequests.'), new TypeError('internal error')]) {
      const r = await probe(async () => {
        throw error;
      });
      expect(r.outcome, error.message).toBe('stopped');
      expect(r.textId).not.toBe('security-http-unavailable');
      expect(r.result).toBe('manual');
    }
  });

  it('control: a refused connection is still "nicht erreichbar"; a reset no longer is (session C10a)', async () => {
    const refused = await probe(async () => {
      throw new TypeError('fetch failed', { cause: Object.assign(new Error('connect ECONNREFUSED 93.184.216.34:80'), { code: 'ECONNREFUSED' }) });
    });
    expect(refused.outcome).toBe('unavailable');
    expect(refused.textId).toBe('security-http-unavailable');
    const reset = await probe(async () => {
      throw new TypeError('fetch failed', { cause: Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' }) });
    });
    expect(reset.outcome).toBe('connection-reset');
    expect(reset.result).toBe('manual');
    expect(reset.textId).toBe('security-http-redirect-reset');
  });

  it('isConnectionFailure', () => {
    expect(isConnectionFailure('TypeError: fetch failed: connect ECONNREFUSED 1.2.3.4:80')).toBe(true);
    expect(isConnectionFailure('Error: Network connection lost.')).toBe(true);
    expect(isConnectionFailure('Error: Too many subrequests.')).toBe(false);
    expect(isConnectionFailure('TypeError: internal error')).toBe(false);
    expect(isConnectionFailure('Error: request budget of the quick check used up')).toBe(false);
  });
});

describe('session C10a (Fedor\'s answer 2): a reset over http:// is repeated once, then "bitte manuell prüfen"', () => {
  const guard = createUrlGuard({ resolve: async () => ['93.184.216.34'] });
  const SITE_HTTP = 'http://wc-c10a-erfunden.de/';
  const resetError = () => new TypeError('fetch failed', { cause: Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' }) });
  const refusedError = () => new TypeError('fetch failed', { cause: Object.assign(new Error('connect ECONNREFUSED 93.184.216.34:80'), { code: 'ECONNREFUSED' }) });
  const moved = (location: string) => new Response(null, { status: 301, headers: { location } });

  /** A fake `fetch` that answers the calls in order, and the addresses it was asked. */
  function script(...steps: (() => Response | Error)[]): { fetch: typeof fetch; asked: string[] } {
    const asked: string[] = [];
    const fetchFn = (async (input: string) => {
      asked.push(input);
      const step = steps[asked.length - 1];
      if (step === undefined) throw new Error(`unexpected request ${asked.length}: ${input}`);
      const out = step();
      if (out instanceof Error) throw out;
      return out;
    }) as unknown as typeof fetch;
    return { fetch: fetchFn, asked };
  }

  const analyse = (probe: Awaited<ReturnType<typeof probeHttpRedirect>>) =>
    analyzeSecurity({ finalUrl: 'https://wc-c10a-erfunden.de/', mainDocument: { status: 200, headers: {}, redirectChain: [] }, page: null, httpProbe: probe } as unknown as Capture);

  it('a reset, then the redirect: the redirect counts ("erfüllt"), the reset stays in the hops', async () => {
    const s = script(resetError, () => moved('https://wc-c10a-erfunden.de/'));
    const probe = await probeHttpRedirect(SITE_HTTP, { guard, fetch: s.fetch });
    expect(probe.outcome).toBe('redirects-to-https');
    expect(s.asked).toEqual([SITE_HTTP, SITE_HTTP]);
    expect(probe.hops).toHaveLength(2);
    expect(probe.hops[0]).toMatchObject({ url: SITE_HTTP, status: null });
    expect(probe.hops[0]?.error).toMatch(/ECONNRESET/);
    expect(probe.hops[1]).toMatchObject({ status: 301, location: 'https://wc-c10a-erfunden.de/' });
    expect(analyse(probe).httpRedirect).toMatchObject({ result: 'pass', textId: 'security-http-redirect-ok', reason: null });
  });

  for (const [name, second] of [
    ['a reset', resetError],
    ['a refusal', refusedError],
    ['"Network connection lost." of the Workers runtime', () => new Error('Network connection lost.')],
  ] as const) {
    it(`a reset, then ${name}: manual check with the reason connection-reset, never "nicht erreichbar" or a finding`, async () => {
      const s = script(resetError, second);
      const probe = await probeHttpRedirect(SITE_HTTP, { guard, fetch: s.fetch });
      expect(probe.outcome).toBe('connection-reset');
      expect(s.asked).toHaveLength(2);
      const r = analyse(probe).httpRedirect;
      expect(r).toMatchObject({ result: 'manual', textId: 'security-http-redirect-reset', reason: 'connection-reset', status: null });
    });
  }

  it('the Workers runtime\'s text of a reset is a reset too', async () => {
    const s = script(() => new Error('Network connection lost.'), () => moved('https://wc-c10a-erfunden.de/'));
    expect((await probeHttpRedirect(SITE_HTTP, { guard, fetch: s.fetch })).outcome).toBe('redirects-to-https');
    expect(s.asked).toHaveLength(2);
  });

  it('a refused connection is not repeated and stays "Unter http:// nicht erreichbar"', async () => {
    const s = script(refusedError);
    const probe = await probeHttpRedirect(SITE_HTTP, { guard, fetch: s.fetch });
    expect(probe.outcome).toBe('unavailable');
    expect(s.asked).toHaveLength(1);
    expect(analyse(probe).httpRedirect).toMatchObject({ result: 'info', textId: 'security-http-unavailable' });
  });

  it('a reset, then a timeout or our own failure: their own outcomes', async () => {
    const timeout = script(resetError, () => Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' }));
    expect((await probeHttpRedirect(SITE_HTTP, { guard, fetch: timeout.fetch })).outcome).toBe('timeout');
    const own = script(resetError, () => new Error('Too many subrequests.'));
    expect((await probeHttpRedirect(SITE_HTTP, { guard, fetch: own.fetch })).outcome).toBe('stopped');
  });

  it('one repeat in the whole check: a second reset later in the chain is the manual check at once', async () => {
    const next = 'http://www.wc-c10a-erfunden.de/';
    const s = script(resetError, () => moved(next), resetError);
    const probe = await probeHttpRedirect(SITE_HTTP, { guard, fetch: s.fetch });
    expect(probe.outcome).toBe('connection-reset');
    expect(s.asked).toEqual([SITE_HTTP, SITE_HTTP, next]);
  });

  it('a reset later in the chain is repeated once too', async () => {
    const next = 'http://www.wc-c10a-erfunden.de/';
    const s = script(() => moved(next), resetError, () => moved('https://www.wc-c10a-erfunden.de/'));
    const probe = await probeHttpRedirect(SITE_HTTP, { guard, fetch: s.fetch });
    expect(probe.outcome).toBe('redirects-to-https');
    expect(s.asked).toEqual([SITE_HTTP, next, next]);
  });

  it('isConnectionReset: resets and broken connections, not a refusal, a timeout or our own failure', () => {
    for (const t of ['TypeError: fetch failed: read ECONNRESET', 'Error: Network connection lost.', 'TypeError: fetch failed: other side closed', 'Error: socket hang up', 'SocketError: UND_ERR_SOCKET', 'Error: write EPIPE', 'Error: connection reset by peer'])
      expect(isConnectionReset(t), t).toBe(true);
    for (const t of ['TypeError: fetch failed: connect ECONNREFUSED 1.2.3.4:80', 'TimeoutError: The operation was aborted due to timeout', 'Error: Too many subrequests.', 'TypeError: internal error', 'Error: connect EHOSTUNREACH 1.2.3.4:80'])
      expect(isConnectionReset(t), t).toBe(false);
  });

  it('in the report: a manual check with the reason, no finding, nothing in the priorities', () => {
    const capture = shopCapture();
    const probe = { url: SITE_HTTP, startedAt: '2026-12-02T20:00:00.000Z', outcome: 'connection-reset' as const, hops: [], httpsTarget: null, durationMs: 40 };
    const r = buildReport({ id: 'abcdefghijklmnopqrstuvwxyz', createdAt: '2026-12-02T20:00:00.000Z', siteUrl: SITE, mode: 'full', capture: { ...capture, httpProbe: probe }, rules: DEFAULT_RULES, scannerVersion: SCANNER_VERSION, rulesUpdated: RULES_FILE.updated }).report;
    expect(validateReport(r)).toEqual([]);
    const item = r.findings.find((f) => f.id === 'security:http-redirect');
    expect(item).toMatchObject({ kind: 'manual', textId: 'security-http-redirect-reset', params: { reason: 'connection-reset', status: null } });
    expect(r.priorities).not.toContain('security:http-redirect');
  });
});
