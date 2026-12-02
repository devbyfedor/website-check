import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { pageCsp } from '../../worker/src/api/site-headers.ts';
import { PUBLIC_ORIGIN } from '../scripts/deploy-config.ts';
import { cspCheck, cspPolicies, FIVE_HEADERS, smoke, SMOKE_PAGES, SMOKE_UNKNOWN, type Fetch } from '../scripts/smoke.ts';

/**
 * Session C9, step 6 of the session message: `npm run smoke` after the deploy. Pages, the five headers, the redirect to
 * https://, `/api/challenge`; it never starts a check (no browser minute) and sends only GET requests. The site is a fake
 * here; the real command ran against `npm run dev:local` in C9.
 */

const HEADERS = { 'content-type': 'text/html; charset=utf-8', ...Object.fromEntries(FIVE_HEADERS.map((h) => [h, 'x'])) };
const HTML = '<!DOCTYPE html><html lang="de"><head></head><body>Seite</body></html>';

interface Seen {
  url: string;
  method: string;
}

function fakeSite(change: (url: URL) => Response | undefined = () => undefined): { fetch: Fetch; seen: Seen[] } {
  const seen: Seen[] = [];
  const fetchFn: Fetch = async (url, init) => {
    seen.push({ url, method: init?.method ?? 'GET' });
    const u = new URL(url);
    const changed = change(u);
    if (changed !== undefined) return changed;
    if (u.protocol === 'http:' && u.hostname !== '127.0.0.1') return new Response(null, { status: 301, headers: { location: `https://${u.host}${u.pathname}` } });
    if (u.pathname === '/api/challenge') return new Response(JSON.stringify({ parameters: { algorithm: 'PBKDF2/SHA-256' }, signature: 'abc' }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    if (SMOKE_PAGES.includes(u.pathname)) return new Response(HTML, { headers: HEADERS });
    return new Response(HTML, { status: 404, headers: HEADERS });
  };
  return { fetch: fetchFn, seen };
}

describe('npm run smoke (C9, step 6)', () => {
  it('passes on a site that does everything right, with GET requests only and no start of a check', async () => {
    const site = fakeSite();
    const result = await smoke(PUBLIC_ORIGIN, site.fetch);
    expect(result.problems).toEqual([]);
    expect(result.lines).toHaveLength(SMOKE_PAGES.length + 3);
    expect(result.lines).toContain(`http:// → https://: HTTP 301 to ${PUBLIC_ORIGIN}/`);
    expect(result.lines).toContain('/api/challenge: HTTP 200, a challenge, not cached');
    expect(site.seen.every((s) => s.method === 'GET')).toBe(true);
    expect(site.seen.some((s) => /\/api\/(scans|leads)/.test(s.url))).toBe(false);
    expect(site.seen.map((s) => new URL(s.url).pathname)).toEqual([...SMOKE_PAGES, SMOKE_UNKNOWN, '/', '/api/challenge']);
  });

  it('names a missing header, a wrong status, an English page and a missing redirect', async () => {
    const site = fakeSite((u) => {
      if (u.protocol === 'http:') return new Response('plain', { status: 200 });
      if (u.pathname === '/impressum') return new Response(HTML, { headers: { ...HEADERS, 'permissions-policy': '' } });
      if (u.pathname === '/bfsg') return new Response(HTML, { status: 500, headers: HEADERS });
      if (u.pathname === SMOKE_UNKNOWN) return new Response('<html lang="en">Not found</html>', { status: 404, headers: HEADERS });
      return undefined;
    });
    const fixed = await smoke(PUBLIC_ORIGIN, site.fetch);
    // An empty header is still present; take it away for real.
    const without = fakeSite((u) => {
      if (u.pathname !== '/impressum' || u.protocol !== 'https:') return undefined;
      const headers = new Headers(HEADERS);
      headers.delete('permissions-policy');
      return new Response(HTML, { headers });
    });
    expect((await smoke(PUBLIC_ORIGIN, without.fetch)).problems).toEqual(['/impressum: without permissions-policy']);
    expect(fixed.problems).toEqual([`/bfsg: HTTP 500, expected 200`, `${SMOKE_UNKNOWN}: no <html lang="de">`, `http://: HTTP 200, expected a redirect to ${PUBLIC_ORIGIN}/`]);
  });

  it('names a challenge refused for a missing key and a cached challenge', async () => {
    const missingKey = fakeSite((u) => (u.pathname === '/api/challenge' ? new Response(JSON.stringify({ error: 'not-configured' }), { status: 503 }) : undefined));
    expect((await smoke(PUBLIC_ORIGIN, missingKey.fetch)).problems).toEqual(['/api/challenge: HTTP 503, not a challenge (the scan Worker lacks ALTCHA_HMAC_KEY? npm run secrets:put)']);
    const cached = fakeSite((u) => (u.pathname === '/api/challenge' ? new Response(JSON.stringify({ parameters: {}, signature: 's' }), { headers: { 'cache-control': 'max-age=60' } }) : undefined));
    expect((await smoke(PUBLIC_ORIGIN, cached.fetch)).problems).toEqual(['/api/challenge: cache-control "max-age=60", expected no-store']);
  });

  it('a local http:// address: the redirect is not checked, and it says so', async () => {
    const site = fakeSite();
    const result = await smoke('http://127.0.0.1:8787', site.fetch);
    expect(result.problems).toEqual([]);
    expect(result.lines).toContain('http:// → https://: not checked (a local http:// address)');
  });

  it('C10a: names a page with two CSP policies (the home page on Cloudflare in C10) and inline code outside its CSP', async () => {
    const sha = (s: string) => `sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}`;
    const page = '<!DOCTYPE html><html lang="de"><head><script>start()</script></head><body><p style="margin:0">Seite</p></body></html>';
    const own = pageCsp({ scripts: [sha('start()')], styles: [], attributes: [sha('margin:0')] });
    const other = pageCsp({ scripts: [sha('nf()')], styles: [], attributes: [] });
    const site = fakeSite((u) => {
      if (u.protocol !== 'https:') return undefined;
      if (u.pathname === '/') return new Response(page, { headers: { ...HEADERS, 'content-security-policy': `${own}, ${other}` } });
      if (u.pathname === '/bfsg') return new Response(page, { headers: { ...HEADERS, 'content-security-policy': other } });
      if (u.pathname === '/methode') return new Response(page, { headers: { ...HEADERS, 'content-security-policy': own } });
      return undefined;
    });
    const result = await smoke(PUBLIC_ORIGIN, site.fetch);
    expect(result.problems).toEqual(['/: 2 CSP policies, expected exactly 1; 2 of 2 inline hashes outside CSP policy 2', '/bfsg: 2 of 2 inline hashes outside CSP policy 1']);
    expect(result.lines).toContain('/methode: HTTP 200, German HTML, 5 of 5 headers, 1 CSP with all 2 inline hashes');
  });

  it('C10a: counts the policies of a CSP header', () => {
    expect(cspPolicies(null)).toEqual([]);
    expect(cspPolicies("default-src 'none'; script-src 'self'")).toHaveLength(1);
    expect(cspPolicies("default-src 'none', script-src 'self' 'sha256-a'")).toHaveLength(2);
    expect(cspCheck("script-src 'self'", '<p>keine Inline-Skripte</p>')).toEqual({ problems: [], inline: 0 });
  });

  it('every page of the site is in the list', async () => {
    const { readdirSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const app = resolve(import.meta.dirname, '..', 'app');
    const pages = readdirSync(app, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && e.name === 'page.tsx')
      .map((e) => `/${e.parentPath.slice(app.length + 1).replaceAll('\\', '/')}`.replace(/\/$/, '') || '/')
      .filter((p) => !p.includes('beispiel') && !p.includes('['));
    expect([...pages].sort()).toEqual([...SMOKE_PAGES].sort());
  });
});
