import type { Browser } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { analyzeCapture } from '../../src/analyzers/capture.ts';
import { analyzeThirdParty } from '../../src/analyzers/third-party.ts';
import { CAPTURE_SETTINGS } from '../../src/capture/settings.ts';
import type { Capture } from '../../src/capture/types.ts';
import { compileRules, parseRulesFile } from '../../src/rules/match.ts';
import { captureWithPlaywright, launchLocalBrowser } from '../../src/local/playwright-capture.ts';
import { fixtureGuard, startFixtureServer, type FixtureServer } from './fixture-server.ts';

const HOST_RULES = '--host-resolver-rules=MAP nx.test ~NOTFOUND, MAP *.test 127.0.0.1';

const fixtureRules = compileRules(
  parseRulesFile({
    version: 1,
    updated: '2026-11-20',
    services: [
      { id: 'test-fonts', name: 'Test Fonts', shortName: 'Test Fonts', provider: 'Test', category: 'fonts', riskClass: 'precedent', dataLocation: 'unknown', hosts: ['fonts.thirdparty.test', 'fontfiles.thirdparty.test'], sources: ['test'] },
      { id: 'test-tracker', name: 'Test Tracker', shortName: 'Test Tracker', provider: 'Test', category: 'analytics', riskClass: 'consent-required', dataLocation: 'unknown', hosts: ['tracker.thirdparty.test'], sources: ['test'] },
      { id: 'test-video', name: 'Test Video', shortName: 'Test Video', provider: 'Test', category: 'video', riskClass: 'usually-consent', dataLocation: 'unknown', hosts: ['video.thirdparty.test'], sources: ['test'] },
      { id: 'test-ads', name: 'Test Ads', shortName: 'Test Ads', provider: 'Test', category: 'advertising', riskClass: 'consent-required', dataLocation: 'unknown', hosts: ['ads.adnetwork.test'], sources: ['test'] },
    ],
  }),
);

let server: FixtureServer;
let browser: Browser;

beforeAll(async () => {
  server = await startFixtureServer();
  browser = await launchLocalBrowser([HOST_RULES]);
});

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

describe('captureWithPlaywright on a fixture shop page', () => {
  let capture: Capture;
  let html: string | null;
  let screenshot: Buffer | null;

  beforeAll(async () => {
    ({ capture, html, screenshot } = await captureWithPlaywright(browser, server.url('www.shop.test', '/start'), { guard: fixtureGuard, artifacts: true }));
  });

  it('captures the page after following the redirect', () => {
    expect(capture.ok).toBe(true);
    expect(capture.failure).toBeNull();
    expect(capture.finalUrl).toBe(server.url('www.shop.test', '/'));
    expect(capture.mainDocument?.status).toBe(200);
    expect(capture.mainDocument?.redirectChain).toEqual([{ url: server.url('www.shop.test', '/start'), status: 301 }]);
    expect(capture.mainDocument?.headers['x-fixture']).toBe('shop-home');
    expect(capture.mainDocument?.headers['strict-transport-security']).toBe('max-age=1');
  });

  it('uses the configured environment and a normal Chrome user agent', () => {
    expect(capture.environment).toMatchObject({ locale: 'de-DE', timezoneId: 'Europe/Berlin', viewport: { width: 1440, height: 900 } });
    expect(capture.environment.userAgent).toMatch(/^Mozilla\/5\.0 \(Windows NT 10\.0; Win64; x64\).* Chrome\/\d+\.0\.0\.0 Safari\/537\.36$/);
    expect(capture.environment.userAgent).not.toMatch(/Headless/i);
  });

  it('records every request with time, status, frame and initiator', () => {
    const byUrl = (part: string) => capture.requests.find((r) => r.url.includes(part));
    const font = byUrl('fontfiles.thirdparty.test');
    const css = byUrl(server.url('fonts.thirdparty.test', '/css'));
    const pixel = byUrl('ads.adnetwork.test');
    const beacon = byUrl('tracker.thirdparty.test:' + server.port + '/collect');
    expect(capture.requests.length).toBeGreaterThanOrEqual(10);
    expect(capture.requests.map((r) => r.seq)).toEqual(capture.requests.map((_, i) => i));
    expect(css).toMatchObject({ status: 200, resourceType: 'stylesheet', isMainFrame: true, frameUrls: [] });
    expect(font?.initiator?.url).toBe(css?.url);
    expect(pixel?.isMainFrame).toBe(false);
    expect(pixel?.frameUrls).toEqual([server.url('video.thirdparty.test', '/embed/1')]);
    expect(beacon?.status).toBe(204);
    expect(beacon?.startMs ?? 0).toBeGreaterThan(css?.startMs ?? Infinity);
    for (const request of capture.requests) {
      expect(request.startMs).toBeGreaterThanOrEqual(0);
      expect(request.startMs).toBeLessThan(15_000);
    }
  });

  it('detects the consent banner and when it became visible', () => {
    expect(capture.consentBanner).toMatchObject({ detected: true, toolId: 'cookiebot', method: 'selector', selector: '#CybotCookiebotDialog' });
    expect(capture.consentBanner.visibleAtMs ?? 0).toBeGreaterThanOrEqual(800);
    expect(capture.consentBanner.visibleAtMs ?? Infinity).toBeLessThan(5_000);
  });

  it('stops when the network is quiet', () => {
    expect(capture.timings.stopReason).toBe('network-quiet');
    expect(capture.timings.loadMs).not.toBeNull();
    expect(capture.timings.endMs).toBeLessThan(10_000);
  });

  it('collects page text, links, language, HTML and a screenshot', () => {
    expect(capture.page?.lang).toBe('de');
    expect(capture.page?.text).toContain('Willkommen');
    expect(capture.page?.links).toContainEqual({ href: server.url('www.shop.test', '/impressum'), text: 'Impressum', footer: false });
    expect(html).toContain('CybotCookiebotDialog');
    expect(screenshot?.subarray(1, 4).toString()).toBe('PNG');
  });

  it('feeds the analyzer: fonts and tracker are findings, the iframe owns the ad pixel', () => {
    const analysis = analyzeThirdParty(capture, fixtureRules);
    expect(analysis.firstPartySites).toEqual(['shop.test']);
    const keys = analysis.services.map((s) => s.key).sort();
    expect(keys).toEqual(['test-fonts', 'test-tracker', 'test-video']);
    expect(analysis.services.find((s) => s.key === 'test-fonts')).toMatchObject({ severity: 'finding', requestCount: 2, startsBeforeBanner: true });
    expect(analysis.services.find((s) => s.key === 'test-video')?.includes).toEqual([{ serviceId: 'test-ads', requestCount: 1 }]);
  });
});

describe('consent banner probe on fixture pages', () => {
  const banner = async (path: string) => (await captureWithPlaywright(browser, server.url('www.banner.test', path), { guard: fixtureGuard, maxWaitMs: 5_000 })).capture.consentBanner;

  it('sees a dialog inside the open shadow root of a zero-size element', async () => {
    expect(await banner('/shadow-dialog')).toMatchObject({ detected: true, toolId: 'generic', method: 'heuristic', selector: 'dialog' });
  });

  it('sees a fixed bar inside the open shadow root of an empty wrapper', async () => {
    expect(await banner('/shadow-top')).toMatchObject({ detected: true, toolId: 'generic', method: 'heuristic' });
  });

  it('sees a 40 px bar at the very bottom of the window', async () => {
    expect(await banner('/bottom-bar')).toMatchObject({ detected: true, toolId: 'generic', selector: 'div.notice' });
  });

  it('recognises the Cookie Notice bar by its id, whatever its position classes', async () => {
    expect(await banner('/cookie-notice')).toMatchObject({ detected: true, toolId: 'cookie-notice', method: 'selector', selector: '#cookie-notice' });
  });

  it('takes no settings box, reopener, header or footer bar with a cookie link, newsletter popup or hidden bar for a banner', async () => {
    expect(await banner('/look-alikes')).toMatchObject({ detected: false, toolId: null, toolsInDom: ['cookie-notice'] });
  });
});

describe('captureWithPlaywright limits and failures', () => {
  it('stops a page that never gets quiet at maxWaitMs', async () => {
    const { capture } = await captureWithPlaywright(browser, server.url('www.busy.test'), { guard: fixtureGuard, maxWaitMs: 3_000 });
    expect(capture.ok).toBe(true);
    expect(capture.timings.stopReason).toBe('max-wait');
    expect(capture.timings.endMs).toBeGreaterThanOrEqual(3_000);
    expect(capture.timings.endMs).toBeLessThan(8_000);
  });

  it('a page cut off by the hard limit is a timeout, never a captured page (fix-a1, finding 2)', async () => {
    const { capture } = await captureWithPlaywright(browser, server.url('www.busy.test', '/forever'), { guard: fixtureGuard, maxWaitMs: 2_000, hardLimitMs: 3_500, impressum: false, httpProbe: false });
    expect(capture.ok).toBe(false);
    expect(capture.failure).toMatchObject({ reason: 'timeout' });
    expect(analyzeCapture(capture, fixtureRules)).toMatchObject({ state: 'failed', thirdParty: null });
  });

  it('records for every request that its document is known (fix-a1)', async () => {
    const { capture } = await captureWithPlaywright(browser, server.url('www.shop.test', '/'), { guard: fixtureGuard, impressum: false, httpProbe: false, accessibility: false });
    expect(capture.requests.length).toBeGreaterThan(5);
    expect(capture.requests.filter((r) => r.resourceType !== 'websocket' && r.frameKnown !== true)).toEqual([]);
  });

  it('reports a host that does not exist as an invalid address', async () => {
    const { capture } = await captureWithPlaywright(browser, 'http://nx.test/', { guard: fixtureGuard });
    expect(capture.ok).toBe(false);
    expect(capture.failure?.reason).toBe('invalid-address');
    expect(capture.finalUrl).toBeNull();
  });

  it('reports a challenge page as blocked and a server error as http-error', async () => {
    const blocked = await captureWithPlaywright(browser, server.url('www.blocked.test'), { guard: fixtureGuard });
    expect(blocked.capture.failure).toMatchObject({ reason: 'blocked', status: 403 });
    const broken = await captureWithPlaywright(browser, server.url('www.broken.test'), { guard: fixtureGuard });
    expect(broken.capture.failure).toMatchObject({ reason: 'http-error', status: 500 });
  });
});

describe("session C2: a quiet page that loads a tracker 2.8 s after its script (Fedor's answer 3 after C1)", () => {
  const tracker = (capture: Capture) => capture.requests.filter((r) => r.url.includes('//tracker.thirdparty.test'));

  it('the waiting lasts at least 3 s after the start, so the tracker is seen', async () => {
    // Session C3: the other tests run with the bound at 0 (WC_MIN_OBSERVE_MS); this one sets the production value.
    const { capture } = await captureWithPlaywright(browser, server.url('www.late.test'), { guard: fixtureGuard, accessibility: false, minObserveMs: CAPTURE_SETTINGS.minObserveMs });
    expect(capture).toMatchObject({ ok: true, failure: null, timings: { stopReason: 'network-quiet' } });
    expect(tracker(capture).length).toBeGreaterThanOrEqual(1);
    expect(tracker(capture)[0]?.startMs).toBeGreaterThanOrEqual(2_800);
  });

  it('control: without the lower bound the waiting ends on the quiet network before 2.8 s and misses it', async () => {
    const { capture } = await captureWithPlaywright(browser, server.url('www.late.test'), { guard: fixtureGuard, accessibility: false, minObserveMs: 0 });
    expect(capture).toMatchObject({ ok: true, timings: { stopReason: 'network-quiet' } });
    expect(tracker(capture)).toEqual([]);
  });
});
