// Session C9: `npm run smoke`, the check right after `npm run deploy` (the runbook docs/deploy.md). It starts no check of
// a site, so it uses no minute of the browser, and it sends no lead: only GET requests.
//   - every page answers 200 with HTML in German, and an unknown address the German 404 page with status 404;
//   - each of them carries the five security headers (Strict-Transport-Security, Content-Security-Policy,
//     X-Content-Type-Options, Referrer-Policy, Permissions-Policy);
//   - session C10a: each of them has exactly one CSP policy, and it names every inline script and style of the page by
//     its hash (on Cloudflare the home page had two in C10, and its scripts did not run); a browser sees the rest
//     (`npm run smoke:browser`, web/scripts/smoke-browser.ts);
//   - http:// is redirected to https:// (not checked for a local http:// address);
//   - GET /api/challenge answers 200 with an ALTCHA challenge (the scan Worker has its key) and is not cached.
//
//   npm run smoke                                  the public address
//   npm run smoke -- --base http://127.0.0.1:8787  another one (`npm run dev:local`)
import { pathToFileURL } from 'node:url';
import { PUBLIC_ORIGIN } from './deploy-config.ts';
import { inlineHashes } from './security-headers.ts';

/** The pages of the site (web/app), by their addresses. */
export const SMOKE_PAGES: readonly string[] = ['/', '/bfsg', '/methode', '/agenturen', '/impressum', '/datenschutz', '/barrierefreiheit', '/anfrage', '/pruefung', '/bericht'];

/** An address no page has (our own site; the 404 page answers it). */
export const SMOKE_UNKNOWN = '/c9-smoke-unbekannt';

export const FIVE_HEADERS: readonly string[] = ['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'referrer-policy', 'permissions-policy'];

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/**
 * Session C10a: the policies of a CSP header. Two headers (or two rules of `_headers`) arrive joined by a comma, and a
 * browser enforces each policy: an inline script runs only if every one allows it. A policy itself holds no comma.
 */
export function cspPolicies(value: string | null): string[] {
  return (value ?? '').split(',').map((p) => p.trim()).filter((p) => p !== '');
}

/**
 * Session C10a: what `npm run smoke` says about the CSP of a page: exactly one policy, and every inline script, style
 * element and style attribute of the HTML (`inlineHashes`, the same reading as the build) is named in it by its hash.
 */
export function cspCheck(value: string | null, html: string): { problems: string[]; inline: number } {
  const policies = cspPolicies(value);
  const hashes = inlineHashes(html);
  const wanted = [...hashes.scripts, ...hashes.styles, ...hashes.attributes];
  const problems: string[] = [];
  if (policies.length !== 1) problems.push(`${policies.length} CSP policies, expected exactly 1`);
  for (const [i, policy] of policies.entries()) {
    const outside = wanted.filter((h) => !policy.includes(`'${h}'`));
    if (outside.length > 0) problems.push(`${outside.length} of ${wanted.length} inline hashes outside CSP policy ${i + 1}`);
  }
  return { problems, inline: wanted.length };
}

export interface SmokeResult {
  lines: string[];
  problems: string[];
}

export async function smoke(base: string, fetchFn: Fetch = fetch): Promise<SmokeResult> {
  const origin = new URL(base).origin;
  const lines: string[] = [];
  const problems: string[] = [];
  const get = (path: string): Promise<Response> => fetchFn(`${origin}${path}`, { redirect: 'manual', signal: AbortSignal.timeout(15_000) });

  const page = async (path: string, status: number): Promise<void> => {
    let response: Response;
    try {
      response = await get(path);
    } catch (error) {
      problems.push(`${path}: no answer (${(error as Error).message})`);
      return;
    }
    const text = await response.text();
    const type = response.headers.get('content-type') ?? '';
    const missing = FIVE_HEADERS.filter((h) => !response.headers.has(h));
    const german = /<html[^>]*\blang="de"/.test(text);
    const own: string[] = [];
    if (response.status !== status) own.push(`HTTP ${response.status}, expected ${status}`);
    if (!type.startsWith('text/html')) own.push(`content-type ${type || 'none'}`);
    if (!german) own.push('no <html lang="de">');
    if (missing.length > 0) own.push(`without ${missing.join(', ')}`);
    // Session C10a: exactly one CSP, and it allows every inline script and style of the page (C10: two on the home page).
    const csp = cspCheck(response.headers.get('content-security-policy'), text);
    if (response.headers.has('content-security-policy')) own.push(...csp.problems);
    if (own.length > 0) problems.push(`${path}: ${own.join('; ')}`);
    else lines.push(`${path}: HTTP ${response.status}, German HTML, 5 of 5 headers, 1 CSP with all ${csp.inline} inline hashes`);
  };

  for (const path of SMOKE_PAGES) await page(path, 200);
  await page(SMOKE_UNKNOWN, 404);

  if (origin.startsWith('https://')) {
    const http = origin.replace(/^https:/, 'http:');
    try {
      const response = await fetchFn(`${http}/`, { redirect: 'manual', signal: AbortSignal.timeout(15_000) });
      const location = response.headers.get('location') ?? '';
      if (response.status >= 300 && response.status < 400 && location.startsWith(`${origin}/`)) lines.push(`http:// → https://: HTTP ${response.status} to ${location}`);
      else problems.push(`http://: HTTP ${response.status}${location !== '' ? ` to ${location}` : ''}, expected a redirect to ${origin}/`);
    } catch (error) {
      problems.push(`http://: no answer (${(error as Error).message})`);
    }
  } else {
    lines.push('http:// → https://: not checked (a local http:// address)');
  }

  try {
    const response = await get('/api/challenge');
    const text = await response.text();
    let challenge: Record<string, unknown> | null = null;
    try {
      challenge = JSON.parse(text) as Record<string, unknown>;
    } catch {
      challenge = null;
    }
    const cache = response.headers.get('cache-control') ?? '';
    if (response.status !== 200 || challenge === null || typeof challenge['parameters'] !== 'object' || typeof challenge['signature'] !== 'string') {
      problems.push(`/api/challenge: HTTP ${response.status}, ${challenge === null ? 'no JSON' : 'not a challenge'}${response.status === 503 ? ' (the scan Worker lacks ALTCHA_HMAC_KEY? npm run secrets:put)' : ''}`);
    } else if (!cache.includes('no-store')) {
      problems.push(`/api/challenge: cache-control "${cache}", expected no-store`);
    } else {
      lines.push('/api/challenge: HTTP 200, a challenge, not cached');
    }
  } catch (error) {
    problems.push(`/api/challenge: no answer (${(error as Error).message})`);
  }
  return { lines, problems };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--base');
  const base = i >= 0 ? (args[i + 1] ?? '') : PUBLIC_ORIGIN;
  if ((i >= 0 && args.length !== 2) || (i < 0 && args.length !== 0) || !/^https?:\/\//.test(base)) {
    console.error('Usage: npm run smoke [-- --base <origin>]');
    process.exit(2);
  }
  console.log(`Smoke check of ${base} (no check of a site is started)`);
  const { lines, problems } = await smoke(base);
  for (const line of lines) console.log(`  ok  ${line}`);
  for (const problem of problems) console.log(`  !!  ${problem}`);
  console.log(problems.length === 0 ? `Passed: ${lines.length} checks.` : `Problems: ${problems.length} (passed ${lines.length}).`);
  process.exit(problems.length === 0 ? 0 : 1);
}
