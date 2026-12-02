// The security headers of our own site (session B5 part 2, Fedor): the pages (Workers Static Assets, the file `_headers`
// that web/scripts/security-headers.ts writes at build time) and the answers of the API (router.ts) send the same
// values, so that our scanner counts all five headers of the brief and no other site can frame ours. Worker code: no
// Node built-ins (the build script and the local static server import this file too). Session C10a: a page's own CSP and
// Referrer-Policy come only from its own rule, never from `/*` (`PAGE_OWN_HEADERS`).

/** Two years; the site and the API only speak HTTPS on Cloudflare. A browser ignores the header on http://127.0.0.1. */
export const HSTS = 'max-age=63072000; includeSubDomains';

/**
 * Every feature the site does not use is off; the copy buttons of the report write to the clipboard of our own page.
 * Only features that Chromium 159 knows: an unknown one logs a warning in the console ("Unrecognized feature"), so the
 * Privacy Sandbox features (attribution-reporting, join-ad-interest-group, private-aggregation, run-ad-auction,
 * shared-storage, shared-storage-select-url), ambient-light-sensor and smart-card are left out; a browser that does not
 * know a feature does not offer it either. Session C10a (Fedor's answer 3): browsing-topics, interest-cohort and the five
 * features of Chrome's built-in AI (language-detector, language-model, on-device-speech-recognition, summarizer,
 * translator) are off too, all known to Chrome stable 158 (C10, `docs/measurements/c10.md`); the Client Hints (`ch-*`)
 * and the other features Chrome knows stay at their default.
 */
export const PERMISSIONS_FEATURES_OFF = [
  'accelerometer',
  'autoplay',
  'bluetooth',
  'browsing-topics',
  'camera',
  'captured-surface-control',
  'clipboard-read',
  'compute-pressure',
  'cross-origin-isolated',
  'deferred-fetch',
  'digital-credentials-get',
  'display-capture',
  'encrypted-media',
  'fullscreen',
  'gamepad',
  'geolocation',
  'gyroscope',
  'hid',
  'identity-credentials-get',
  'idle-detection',
  'interest-cohort',
  'keyboard-map',
  'language-detector',
  'language-model',
  'local-fonts',
  'magnetometer',
  'microphone',
  'midi',
  'on-device-speech-recognition',
  'otp-credentials',
  'payment',
  'picture-in-picture',
  'private-state-token-issuance',
  'private-state-token-redemption',
  'publickey-credentials-create',
  'publickey-credentials-get',
  'screen-wake-lock',
  'serial',
  'speaker-selection',
  'storage-access',
  'summarizer',
  'sync-xhr',
  'translator',
  'unload',
  'usb',
  'web-share',
  'window-management',
  'xr-spatial-tracking',
] as const;
export const PERMISSIONS_POLICY = [...PERMISSIONS_FEATURES_OFF.map((f) => `${f}=()`), 'clipboard-write=(self)'].sort().join(', ');

/** The headers every page and every answer of the API sends (the CSP and the Referrer-Policy of a page may differ). */
export const SITE_HEADERS = {
  'Strict-Transport-Security': HSTS,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': PERMISSIONS_POLICY,
  'X-Frame-Options': 'DENY',
} as const;

/**
 * Session C10a: the headers a page sets for itself in `_headers` (web/scripts/security-headers.ts), never the rule `/*`.
 * On Cloudflare a header of `/*` that the rule of `/` removed with `! Content-Security-Policy` was still sent (two CSPs on
 * the home page, docs/measurements/c10.md), so no rule removes anything any more: a header comes from `/*` or from the rule
 * of the path, never from both.
 */
export const PAGE_OWN_HEADERS = ['Content-Security-Policy', 'Referrer-Policy'] as const;

/** Session C10a: the headers of the rule `/*`, the same on every answer of the assets: SITE_HEADERS without the page's own. */
export const SHARED_HEADERS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(SITE_HEADERS).filter(([name]) => !(PAGE_OWN_HEADERS as readonly string[]).includes(name)),
);

/** Session C10a: the address whose CSP and Referrer-Policy an answer without its own gets: the 404 page (rule `/404`). */
export const FALLBACK_PAGE = '/404';

/**
 * Session C10a: whether an answer of the assets gets the CSP and the Referrer-Policy of the 404 page, as the rule `/*` gave
 * them before. Only an answer without a CSP of its own, and only 2xx (the data files `*.txt` of the pages, which no rule
 * names), a redirect of the assets (`/methode/` to `/methode`; its Referrer-Policy applies to the request that follows it)
 * or 404 (the 404 page of an unknown address); never a 304, whose headers a browser merges into the page it keeps in its
 * cache, and no other error.
 */
export function needsFallbackHeaders(status: number, headers: Headers): boolean {
  const redirect = status >= 300 && status < 400 && status !== 304;
  return !headers.has('content-security-policy') && ((status >= 200 && status < 300) || redirect || status === 404);
}

/** Session C10a: copies the CSP and the Referrer-Policy of `fallback` (the answer of `/404`) onto `headers` where missing. */
export function fillPageHeaders(headers: Headers, fallback: Headers): void {
  for (const name of PAGE_OWN_HEADERS) {
    const value = fallback.get(name);
    if (value !== null && !headers.has(name)) headers.set(name, value);
  }
}

/** The CSP of an answer of the API (JSON): nothing may load, nobody may frame it. */
export const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

/**
 * The CSP of a page: scripts and styles only from our own host, the inline scripts of Next.js and the inline styles of
 * the prerendered HTML only by their SHA-256 (`'unsafe-hashes'` for style attributes, which CSP Level 3 allows by hash);
 * no `unsafe-inline`, no `unsafe-eval`. Styles that React sets after the load go through the CSSOM, which CSP does not
 * restrict. Images, fonts and requests (the API, the data of the next page) only from our own host. Session C3: web workers
 * (the ALTCHA solver of the start, web/lib/altcha-worker.ts) only from our own host, never `blob:`.
 */
export function pageCsp(hashes: { scripts: readonly string[]; styles: readonly string[]; attributes: readonly string[] }): string {
  const q = (h: string) => `'${h}'`;
  const script = ["'self'", ...hashes.scripts.map(q)];
  const style = ["'self'", ...(hashes.attributes.length > 0 ? ["'unsafe-hashes'"] : []), ...[...hashes.styles, ...hashes.attributes].map(q)];
  return [
    "default-src 'none'",
    `script-src ${script.join(' ')}`,
    `style-src ${style.join(' ')}`,
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
