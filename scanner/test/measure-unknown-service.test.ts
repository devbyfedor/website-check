import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES, RULES_FILE } from '../src/data.ts';
import { SCANNER_VERSION } from '../src/index.ts';
import { buildReport } from '../src/report/build.ts';
import type { Report } from '../src/report/types.ts';
import { validateReport } from '../src/report/validate.ts';
import type { RequestInput } from './helpers.ts';
import { SHOP, SHOP_URL, shopCapture } from './report-helpers.ts';

/**
 * Session C10b (Fedor's decision 1 of 03.12.2026): the Prüfmaß "Fremde Dienste vor der Einwilligung". An unknown service
 * that starts before consent and reaches its server ("unbekannter Dienst", "Graubereich" in the Stückliste) makes the
 * row "bitte manuell prüfen" without a count, never "erfüllt" (product rule 3: unsure means a manual check). A known
 * service that needs consent still makes it "nicht erfüllt" with the count, and a page without any third-party service
 * stays "erfüllt" with 0. Public CDNs do not change the row. Invented sites on `.example` domains only.
 */

const DOCUMENT: RequestInput = { url: SHOP, resourceType: 'document', isNavigation: true, startMs: 0, endMs: 280 };
const OWN: RequestInput = { url: `${SHOP}wp-content/themes/kaffee/style.css`, resourceType: 'stylesheet', startMs: 300, endMs: 420 };
const UNKNOWN: RequestInput = { url: 'https://widgets.kaffeeklatsch.example/embed.js', resourceType: 'script', startMs: 900, endMs: 1100 };
const UNKNOWN_NO_ANSWER: RequestInput = { ...UNKNOWN, endMs: null, status: null, failure: 'net::ERR_NAME_NOT_RESOLVED' };
const ANALYTICS: RequestInput = { url: 'https://region1.google-analytics.com/g/collect?v=2&tid=G-TEST123', resourceType: 'fetch', startMs: 1250, endMs: 1300 };
const CDN: RequestInput = { url: 'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js', resourceType: 'script', startMs: 500, endMs: 640 };
const CONSENT_TOOL: RequestInput = { url: 'https://app.usercentrics.eu/browser-ui/latest/loader.js', resourceType: 'script', startMs: 1180, endMs: 1390 };

function reportOf(requests: RequestInput[]): Report {
  const capture = shopCapture();
  // shopCapture builds its own requests; replace them with these, numbered in order.
  const built = buildReport({
    id: 'abcdefghijklmnopqrstuvwxyz',
    createdAt: '2026-12-03T01:00:00.000Z',
    siteUrl: SHOP_URL,
    mode: 'full',
    capture: { ...capture, requests: requests.map((r, seq) => ({ seq, method: 'GET', resourceType: 'other', startMs: seq * 10, endMs: seq * 10 + 5, status: 200, failure: null, isMainFrame: true, frameUrls: [], isNavigation: false, initiator: null, redirectedFrom: null, ...r })) },
    rules: DEFAULT_RULES,
    scannerVersion: SCANNER_VERSION,
    rulesUpdated: RULES_FILE.updated,
    visit: { country: 'DE', colo: 'FRA' },
  });
  expect(validateReport(built.report)).toEqual([]);
  return built.report;
}

const row = (report: Report) => report.measures.find((m) => m.id === 'third-party-before-consent');
const service = (report: Report, key: string) => report.services.find((s) => s.key === key);

describe('Prüfmaß "Fremde Dienste vor der Einwilligung" (session C10b)', () => {
  it('an unknown service before consent ("unbekannter Dienst", "Graubereich"): "bitte manuell prüfen", no count', () => {
    const r = reportOf([DOCUMENT, OWN, UNKNOWN]);
    expect(service(r, 'unknown:kaffeeklatsch.example')).toMatchObject({ known: false, consent: 'grey-zone', starts: 'before-consent', severity: 'hint' });
    expect(row(r)).toEqual({ id: 'third-party-before-consent', result: 'manual', target: { type: 'count', count: 0 }, actual: null });
    // The rest of the report is what it was: the unknown service is a hint, not a finding, and no priority.
    expect(r.findings.find((f) => f.id === 'third-party:unknown:kaffeeklatsch.example')).toMatchObject({ kind: 'hint', risk: null, textId: 'third-party-unknown' });
    expect(r.priorities.some((p) => p.startsWith('third-party:'))).toBe(false);
  });

  it('the same with a public CDN and the consent tool beside it', () => {
    const r = reportOf([DOCUMENT, OWN, CDN, CONSENT_TOOL, UNKNOWN]);
    expect(row(r)).toMatchObject({ result: 'manual', actual: null });
  });

  it('a known service that needs consent before consent: "nicht erfüllt" with the count, as before, also beside an unknown one', () => {
    for (const requests of [
      [DOCUMENT, OWN, ANALYTICS],
      [DOCUMENT, OWN, ANALYTICS, UNKNOWN],
      [DOCUMENT, OWN, UNKNOWN, ANALYTICS, CDN],
    ]) {
      const r = reportOf(requests);
      expect(service(r, 'google-analytics')).toMatchObject({ known: true, consent: 'missing', severity: 'finding' });
      expect(row(r)).toEqual({ id: 'third-party-before-consent', result: 'fail', target: { type: 'count', count: 0 }, actual: { type: 'count', count: 1 } });
    }
  });

  it('no third-party service before consent: "erfüllt" with 0, as before', () => {
    const r = reportOf([DOCUMENT, OWN]);
    expect(r.services).toEqual([]);
    expect(row(r)).toEqual({ id: 'third-party-before-consent', result: 'pass', target: { type: 'count', count: 0 }, actual: { type: 'count', count: 0 } });
  });

  it('public CDNs and the consent tool alone do not change the row: "erfüllt" with 0', () => {
    const r = reportOf([DOCUMENT, OWN, CDN, CONSENT_TOOL]);
    expect(service(r, 'jsdelivr')).toMatchObject({ known: true, riskClass: 'grey-zone', consent: 'grey-zone' });
    expect(row(r)).toMatchObject({ result: 'pass', actual: { type: 'count', count: 0 } });
  });

  it('an unknown service whose requests got no answer ("keine Antwort") does not change the row, like a known one without an answer', () => {
    const r = reportOf([DOCUMENT, OWN, UNKNOWN_NO_ANSWER]);
    expect(service(r, 'unknown:kaffeeklatsch.example')).toMatchObject({ known: false, consent: 'not-reached' });
    expect(row(r)).toMatchObject({ result: 'pass', actual: { type: 'count', count: 0 } });
  });

  it('a quick check without a browser stays "nicht geprüft", also when the capture names an unknown service', () => {
    const capture = shopCapture();
    expect(capture.requests.some((r) => r.url === UNKNOWN.url)).toBe(true);
    const quick = buildReport({ id: 'abcdefghijklmnopqrstuvwxyz', createdAt: '2026-12-03T01:00:00.000Z', siteUrl: SHOP_URL, mode: 'quick', capture, rules: DEFAULT_RULES, scannerVersion: SCANNER_VERSION, rulesUpdated: RULES_FILE.updated }).report;
    expect(validateReport(quick)).toEqual([]);
    expect(row(quick)).toMatchObject({ result: 'not-checked', actual: null });
  });
});
