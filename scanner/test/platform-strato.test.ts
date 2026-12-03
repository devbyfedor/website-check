import { describe, expect, it } from 'vitest';
import { analyzePlatform } from '../src/analyzers/platform.ts';
import type { PageSnapshot, PlatformHints } from '../src/capture/types.ts';
import { DEFAULT_RULES, RULES_FILE } from '../src/data.ts';
import { SCANNER_VERSION } from '../src/index.ts';
import { FINGERPRINTS, PLATFORM_GLOBALS } from '../src/platform/fingerprints.ts';
import { buildReport } from '../src/report/build.ts';
import type { Report } from '../src/report/types.ts';
import { validateReport } from '../src/report/validate.ts';
import { makeCapture, SITE, type RequestInput } from './helpers.ts';
import { SHOP, SHOP_URL, shopCapture } from './report-helpers.ts';

/**
 * Session P2 (Fedor's decision of 03.12.2026): the STRATO Homepage-Baukasten is detected and named (`strato`), but it is
 * no sixth system with steps of its own. Its signals (docs/cms-fingerprints.md, "STRATO Homepage-Baukasten"): the scripts
 * of the builder from strato-editor.com (strong; two different files name the system, review finding 75) and the global
 * `Strftime.configuration` (weak). No page of STRATO or CM4all names the hosts of the builder, so by the rule of C10c they
 * stay unknown services. Every site, subdomain and path below is invented.
 */

const EDITOR = 'https://muster-baukasten.strato-editor.com';
const script = (url: string, extra: Partial<RequestInput> = {}): RequestInput => ({ url, resourceType: 'script', ...extra });

function capture(input: { requests?: RequestInput[]; hints?: Partial<PlatformHints>; headers?: Record<string, string> }) {
  const page: PageSnapshot = { title: 'Bäckerei Muster', lang: 'de', text: '', textTruncated: false, links: [], linksTruncated: false, platform: { generators: [], globals: [], selectors: [], ...input.hints } };
  return makeCapture({ requests: input.requests ?? [], page, mainDocument: { status: 200, headers: input.headers ?? {}, redirectChain: [] } });
}

describe('the STRATO Homepage-Baukasten (session P2)', () => {
  it('two different scripts of the builder name the system', () => {
    const result = analyzePlatform(capture({ requests: [script(`${EDITOR}/muster/runtime.js`), script(`${EDITOR}/muster/widgets.js?v=3`)] }));
    expect(result).toMatchObject({ system: 'strato', woocommerce: false, shopwareVersion: null, conflict: false });
    expect(result.signals.map((s) => `${s.id} ${s.strength}`)).toEqual(['strato-editor-script strong']);
  });

  it('one script, or the same script twice, is not enough', () => {
    expect(analyzePlatform(capture({ requests: [script(`${EDITOR}/muster/runtime.js`)] })).system).toBe('unknown');
    // The same file with another query is one piece of evidence.
    expect(analyzePlatform(capture({ requests: [script(`${EDITOR}/muster/runtime.js?v=1`), script(`${EDITOR}/muster/runtime.js?v=2`)] })).system).toBe('unknown');
  });

  it('only scripts count: images and styles of the host do not name the system (a hotlinked image)', () => {
    const result = analyzePlatform(capture({ requests: [{ url: `${EDITOR}/muster/bild-1.jpg`, resourceType: 'image' }, { url: `${EDITOR}/muster/bild-2.jpg`, resourceType: 'image' }, { url: `${EDITOR}/muster/site.css`, resourceType: 'stylesheet' }] }));
    expect(result.system).toBe('unknown');
    expect(result.signals).toEqual([]);
  });

  it('does not count scripts that got no answer, scripts inside an iframe, or look-alike hosts', () => {
    const result = analyzePlatform(
      capture({
        requests: [
          script(`${EDITOR}/muster/a.js`, { status: 404 }),
          script(`${EDITOR}/muster/b.js`, { status: null, failure: 'net::ERR_CONNECTION_REFUSED' }),
          script(`${EDITOR}/muster/c.js`, { isMainFrame: false, frameUrls: ['https://widget.anbieter.example/'] }),
          script('https://strato-editor.com.example/muster/d.js'),
          script('https://notstrato-editor.com/muster/e.js'),
        ],
      }),
    );
    expect(result.system).toBe('unknown');
    expect(result.signals).toEqual([]);
  });

  it('the hosts of CM4all are no signal: CM4all supplies other hosting providers too', () => {
    const result = analyzePlatform(capture({ requests: [script('https://muster.cm4all.net/res/a.js'), script('https://muster.cm4all.net/res/b.js'), { url: 'https://fonts.cm4all.net/muster/schrift.woff2', resourceType: 'font' }] }));
    expect(result).toMatchObject({ system: 'unknown', signals: [] });
  });

  it('the global of the dataset is weak: listed, never deciding alone', () => {
    expect(PLATFORM_GLOBALS).toContain('Strftime.configuration');
    const result = analyzePlatform(capture({ hints: { globals: ['Strftime.configuration'] } }));
    expect(result.system).toBe('unknown');
    expect(result.signals).toEqual([{ id: 'strato-strftime-global', system: 'strato', strength: 'weak', evidence: 'window.Strftime.configuration' }]);
  });

  it('against a decisive signal of another system: the one with more evidence wins, a tie gives "unbekannt"', () => {
    const two = [script(`${EDITOR}/muster/runtime.js`), script(`${EDITOR}/muster/widgets.js`)];
    expect(analyzePlatform(capture({ requests: two, hints: { generators: ['WordPress 6.9'] } }))).toMatchObject({ system: 'strato', conflict: true });
    expect(analyzePlatform(capture({ requests: two, hints: { generators: ['WordPress 6.9'] }, headers: { link: `<${SITE}wp-json/>; rel="https://api.w.org/"` } }))).toMatchObject({ system: 'unknown', conflict: true });
  });

  it('has exactly the two signals of the source, both of the system strato', () => {
    expect(FINGERPRINTS.filter((f) => f.system === 'strato').map((f) => `${f.id} ${f.strength}`)).toEqual(['strato-editor-script strong', 'strato-strftime-global weak']);
  });
});

/** A STRATO site with the hosts of the builder (invented paths) and Google Fonts from Google's servers. */
function stratoReport(withGoogleFonts: boolean): Report {
  const base = shopCapture();
  const requests: RequestInput[] = [
    { url: SHOP, resourceType: 'document', isNavigation: true, startMs: 0, endMs: 280 },
    script(`${EDITOR}/muster/runtime.js`, { startMs: 300, endMs: 420 }),
    script(`${EDITOR}/muster/widgets.js`, { startMs: 310, endMs: 460 }),
    { url: 'https://muster.cm4all.net/res/site.css', resourceType: 'stylesheet', startMs: 320, endMs: 470 },
    { url: 'https://fonts.cm4all.net/muster/schrift.woff2', resourceType: 'font', startMs: 480, endMs: 600 },
    ...(withGoogleFonts ? [{ url: 'https://fonts.googleapis.com/css2?family=Lato', resourceType: 'stylesheet', startMs: 500, endMs: 640 }] : []),
  ];
  const c = makeCapture({ ...base, requests, page: base.page === null ? null : { ...base.page, platform: { generators: [], globals: [], selectors: [] } } });
  const built = buildReport({ id: 'abcdefghijklmnopqrstuvwxyz', createdAt: '2026-12-03T18:00:00.000Z', siteUrl: SHOP_URL, mode: 'full', capture: c, rules: DEFAULT_RULES, scannerVersion: SCANNER_VERSION, rulesUpdated: RULES_FILE.updated, visit: { country: 'DE', colo: 'FRA' } });
  expect(validateReport(built.report)).toEqual([]);
  return built.report;
}

const row = (report: Report) => report.measures.find((m) => m.id === 'third-party-before-consent');

describe('a report of a STRATO site (session P2)', () => {
  it('names the system strato, no shop, and passes the schema', () => {
    const r = stratoReport(true);
    expect(r.platform).toEqual({ system: 'strato', woocommerce: false, shopwareVersion: null, shop: null });
    expect(r.sections.platform.status).toBe('checked');
  });

  it('the hosts of the builder stay unknown services: no page of the platform names them (rule of C10c)', () => {
    for (const url of [`${EDITOR}/muster/runtime.js`, 'https://muster.cm4all.net/res/site.css', 'https://fonts.cm4all.net/muster/schrift.woff2']) expect(DEFAULT_RULES.match(url), url).toBeNull();
    const r = stratoReport(false);
    expect(r.services.map((s) => `${s.key}=${s.known}/${s.consent}`).sort()).toEqual(['unknown:cm4all.net=false/grey-zone', 'unknown:strato-editor.com=false/grey-zone']);
    // An unknown service that answered before consent: the row "bitte manuell prüfen" (C10b), nothing else changes.
    expect(row(r)).toMatchObject({ result: 'manual', actual: null });
  });

  it('a known service with a finding still decides the row; its card keeps the fix text by system', () => {
    const r = stratoReport(true);
    expect(row(r)).toMatchObject({ result: 'fail', actual: { type: 'count', count: 1 } });
    expect(r.findings.find((f) => f.textId.startsWith('third-party') && f.fixTextId === 'fix-google-fonts')).toBeDefined();
  });
});
