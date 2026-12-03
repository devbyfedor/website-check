import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES, RULES_FILE } from '../src/data.ts';
import { SCANNER_VERSION } from '../src/index.ts';
import { buildReport } from '../src/report/build.ts';
import type { Report } from '../src/report/types.ts';
import { validateReport } from '../src/report/validate.ts';
import { REPO_ROOT, type RequestInput } from './helpers.ts';
import { SHOP, SHOP_URL, shopCapture } from './report-helpers.ts';

/**
 * Session C10c (Fedor's decision of 03.12.2026): hosts of the platforms themselves are no "unbekannter Dienst" and do
 * not make the Prüfmaß "Fremde Dienste vor der Einwilligung" "bitte manuell prüfen". The hosts of the platforms of our
 * list of systems that the saved captures showed among the unknown services are hosts of their platform in the rules data
 * (category `platform`), each only with a source of the platform itself (docs/rules-sources.md, "Hosts of the
 * platforms"); hosts without such a source stay unknown. The URLs have the paths of the captures with invented ids; the
 * site is an invented shop on a `.example` domain.
 */

const sourcesDoc = readFileSync(resolve(REPO_ROOT, 'docs/rules-sources.md'), 'utf8').replace(/\r\n/g, '\n');
/** The issuer of every source heading of docs/rules-sources.md. */
const ISSUERS = new Map([...sourcesDoc.matchAll(/^### ([a-z0-9]+(?:-[a-z0-9]+)*)\s*\n\n- Kind: [^\n]+\n- Issuer: ([^\n]+)$/gm)].map((m) => [m[1] as string, m[2] as string]));

/** The URL, the service it belongs to, and its class. */
const PLATFORM_HOSTS = [
  ['https://shop.app/pay/hop?locale=de', 'shopify-shop-pay', 'grey-zone'],
  ['https://shop.app/accounts/pre_auth', 'shopify-shop-pay', 'grey-zone'],
  ['https://forms.shopifyapps.com/api/v2/form_instances', 'shopify-forms', 'grey-zone'],
  ['https://kaffee-muster.myshopify.com/cdn/shop/files/banner-logo.png', 'shopify-cdn', 'not-flagged'],
  ['https://extensions.shopifycdn.com/shopifycloud/checkout-web/assets/c1/polyfills-entry.worker.js', 'shopify-cdn', 'not-flagged'],
  ['https://shopify-assets.shopifycdn.com/shopifycloud/arrive-server/pay/vite-pay/assets/index.css', 'shopify-cdn', 'not-flagged'],
  ['https://video.wixstatic.com/video/000000_0000/720p/mp4/file.mp4', 'wix-media', 'not-flagged'],
  ['https://duplexer.wix.com/', 'wix-platform-other', 'grey-zone'],
  ['https://panorama.wixapps.net/api/v1/bulklog', 'wix-platform-other', 'grey-zone'],
  ['https://engage.wixapps.net/chat-widget-server/renderChatWidget/index', 'wix-platform-other', 'grey-zone'],
  ['https://image.jimcdn.com/app/cms/image/transf/none/path/s0000/image/i0000/version/1/bild.jpg', 'jimdo-static-assets', 'grey-zone'],
  ['https://u.jimcdn.com/cms/o/s0000/layout/dm_0000/css/layout.css', 'jimdo-static-assets', 'grey-zone'],
  ['https://storage.e.jimdo.com/cdn-cgi/image/quality=85,fit=scale-down,format=auto,width=800/image/1/bild.png', 'jimdo-static-assets', 'grey-zone'],
  ['https://a.jimdo.com/app/web/loginstate', 'jimdo-static-assets', 'grey-zone'],
] as const;

/** Hosts of the captures that no page of their platform names, other paths of hosts covered for one path only, look-alikes. */
const LEFT_UNKNOWN = [
  'https://at.prod.jimdo.systems/anon',
  'https://api.dmp.jimdo-server.com/designs/352/versions/2.0/assets/js/headroom.js',
  'https://a0000000-0000-4000-8000-000000000000.wixappcloud.com/browser/assets/index.js',
  'https://abc000-0000aaaa-entwickler.wix-host.com/_wix_00000000-embedded-scripts/setupContext.js',
  'https://wix-engage-visitors-prod-6.firebaseio.com/.ws',
  'https://kaffee-muster.myshopify.com/cart.js',
  'https://extensions.shopifycdn.com/extensions/app-0000/assets/widget.js',
  'https://shop.app.example/pay/hop',
  'https://notjimcdn.com/bild.jpg',
  'https://wixapps.net.example/api/v1/bulklog',
];

const PROVIDER_OF = { 'shopify-shop-pay': 'Shopify', 'shopify-forms': 'Shopify', 'shopify-cdn': 'Shopify', 'wix-media': 'Wix', 'wix-platform-other': 'Wix', 'jimdo-static-assets': 'Jimdo' } as const;

function reportOf(requests: RequestInput[]): Report {
  const capture = shopCapture();
  const built = buildReport({
    id: 'abcdefghijklmnopqrstuvwxyz',
    createdAt: '2026-12-03T03:00:00.000Z',
    siteUrl: SHOP_URL,
    mode: 'full',
    capture: { ...capture, requests: requests.map((r, seq) => ({ seq, method: 'GET', resourceType: 'other', startMs: 100 + seq * 10, endMs: 105 + seq * 10, status: 200, failure: null, isMainFrame: true, frameUrls: [], isNavigation: false, initiator: null, redirectedFrom: null, ...r })) },
    rules: DEFAULT_RULES,
    scannerVersion: SCANNER_VERSION,
    rulesUpdated: RULES_FILE.updated,
    visit: { country: 'DE', colo: 'FRA' },
  });
  expect(validateReport(built.report)).toEqual([]);
  return built.report;
}

const row = (report: Report) => report.measures.find((m) => m.id === 'third-party-before-consent');
const DOCUMENT: RequestInput = { url: SHOP, resourceType: 'document', isNavigation: true, startMs: 0, endMs: 280 };
const SHOP_PAY_FRAME = 'https://shop.app/pay/hop?locale=de';

describe('hosts of the platforms (session C10c)', () => {
  it.each(PLATFORM_HOSTS)('%s is a host of its platform: %s, %s', (url, id, riskClass) => {
    const match = DEFAULT_RULES.match(url);
    expect(match?.rule.id).toBe(id);
    expect(match?.rule.riskClass).toBe(riskClass);
    expect(match?.rule.category).toBe('platform');
    expect(match?.rule.provider).toBe(PROVIDER_OF[id]);
  });

  it('hosts without a source of their platform, other paths and look-alike hosts stay unknown', () => {
    expect(LEFT_UNKNOWN.filter((url) => DEFAULT_RULES.match(url) !== null)).toEqual([]);
  });

  it('every service of the category platform cites a source that its platform published itself', () => {
    const platform = RULES_FILE.services.filter((s) => s.category === 'platform');
    expect(platform.map((s) => s.id).sort()).toEqual(['jimdo-static-assets', 'shopify-cdn', 'shopify-forms', 'shopify-platform-telemetry', 'shopify-shop-pay', 'wix-media', 'wix-platform-other']);
    for (const service of platform) {
      const own = service.sources.filter((id) => ISSUERS.get(id)?.startsWith(service.provider) === true);
      expect(own, service.id).not.toEqual([]);
    }
    // Every source of the new hosts has its issuer (the heading, the kind and the issuer in this order).
    for (const id of ['shopify-dev-shop-pay-csp', 'shopify-legal-cookies-shop', 'shopify-help-pos-network', 'shopify-app-store-forms', 'shopify-forms-login-page', 'shopify-help-myshopify-domain', 'shopify-dev-liquid-file-url', 'shopify-legal-privacy-processor-policy']) expect(ISSUERS.get(id), id).toBe('Shopify');
    for (const id of ['wix-support-media-file-url', 'wix-dev-social-media-post-media', 'wix-dev-realtime-duplexer', 'wix-blog-page-config', 'wix-homepage-panorama-beacon', 'wix-dev-online-programs-download-url']) expect(ISSUERS.get(id), id).toBe('Wix');
    for (const id of ['jimdo-legal-website-addresses', 'jimdo-press-storage-images']) expect(ISSUERS.get(id), id).toBe('Jimdo GmbH');
  });

  it('a Shopify store with Shop Pay, Shopify Forms and its own files: no unknown service, the row "erfüllt" with 0', () => {
    const r = reportOf([
      DOCUMENT,
      { url: 'https://kaffee-muster.myshopify.com/cdn/shop/files/banner-logo.png', resourceType: 'image' },
      { url: SHOP_PAY_FRAME, resourceType: 'document', isMainFrame: false, frameUrls: [SHOP_PAY_FRAME], isNavigation: true },
      { url: 'https://shop.app/pay/session', resourceType: 'fetch', isMainFrame: false, frameUrls: [SHOP_PAY_FRAME] },
      { url: 'https://monorail-edge.shopifysvc.com/v1/produce', resourceType: 'fetch', isMainFrame: false, frameUrls: [SHOP_PAY_FRAME] },
      { url: 'https://shopify-assets.shopifycdn.com/shopifycloud/arrive-server/pay/vite-pay/assets/index.css', resourceType: 'stylesheet', isMainFrame: false, frameUrls: [SHOP_PAY_FRAME] },
      { url: 'https://forms.shopifyapps.com/api/v2/form_instances', resourceType: 'fetch' },
      { url: 'https://extensions.shopifycdn.com/shopifycloud/checkout-web/assets/c1/polyfills-entry.worker.js', resourceType: 'script' },
    ]);
    expect(r.services.filter((s) => !s.known)).toEqual([]);
    expect(r.services.map((s) => `${s.name}=${s.consent}`).sort()).toEqual(['Shop Pay=grey-zone', 'Shopify Forms=grey-zone', 'Shopify=not-needed']);
    expect(row(r)).toEqual({ id: 'third-party-before-consent', result: 'pass', target: { type: 'count', count: 0 }, actual: { type: 'count', count: 0 } });
  });

  it('a Wix site with its videos, its real-time connection, Panorama and Wix Chat: the row "erfüllt" with 0', () => {
    const r = reportOf([
      DOCUMENT,
      { url: 'https://video.wixstatic.com/video/000000_0000/720p/mp4/file.mp4', resourceType: 'media' },
      { url: 'https://duplexer.wix.com/', resourceType: 'websocket' },
      { url: 'https://panorama.wixapps.net/api/v1/bulklog', resourceType: 'ping' },
      { url: 'https://engage.wixapps.net/chat-widget-server/renderChatWidget/index', resourceType: 'document', isMainFrame: false, frameUrls: ['https://engage.wixapps.net/chat-widget-server/renderChatWidget/index'], isNavigation: true },
    ]);
    expect(r.services.filter((s) => !s.known)).toEqual([]);
    expect(r.services.map((s) => `${s.name}=${s.consent}`).sort()).toEqual(['Wix (Skripte)=grey-zone', 'Wix=not-needed']);
    expect(row(r)).toMatchObject({ result: 'pass', actual: { type: 'count', count: 0 } });
  });

  it('a Jimdo site with its images, layout files and login check: the row "erfüllt" with 0', () => {
    const r = reportOf([
      DOCUMENT,
      { url: 'https://u.jimcdn.com/cms/o/s0000/layout/dm_0000/css/layout.css', resourceType: 'stylesheet' },
      { url: 'https://image.jimcdn.com/app/cms/image/transf/none/path/s0000/image/i0000/version/1/bild.jpg', resourceType: 'image' },
      { url: 'https://storage.e.jimdo.com/cdn-cgi/image/quality=85,fit=scale-down,format=auto,width=800/image/1/bild.png', resourceType: 'image' },
      { url: 'https://a.jimdo.com/app/web/loginstate', resourceType: 'script' },
    ]);
    expect(r.services.map((s) => `${s.key}=${s.consent}`)).toEqual(['jimdo-static-assets=grey-zone']);
    expect(row(r)).toMatchObject({ result: 'pass', actual: { type: 'count', count: 0 } });
  });

  it('a host left unknown still makes the row "bitte manuell prüfen", beside the hosts of the platform (rule of C10b)', () => {
    const r = reportOf([
      DOCUMENT,
      { url: 'https://u.jimcdn.com/cms/o/s0000/layout/dm_0000/css/layout.css', resourceType: 'stylesheet' },
      { url: 'https://at.prod.jimdo.systems/anon', resourceType: 'fetch' },
    ]);
    expect(r.services.find((s) => s.key === 'unknown:jimdo.systems')).toMatchObject({ known: false, consent: 'grey-zone' });
    expect(row(r)).toMatchObject({ result: 'manual', actual: null });
  });
});
