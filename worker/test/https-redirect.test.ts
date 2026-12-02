import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import worker, { handleFetch, isApiPath, type Env } from '../src/app.ts';
import { API_HEADERS } from '../src/api/router.ts';
import { API_CSP, SITE_HEADERS } from '../src/api/site-headers.ts';

/**
 * Session C9a: workers.dev answers http:// itself (lab of C9), so the API Worker runs first for every page: over http:// a
 * page gets 301 to the same path and query over https://, the API 403; over https:// a page goes to the static assets
 * unchanged and the API to `handleRequest` as before. Without a browser and without D1: the assets are a fake binding that
 * records what it was asked, and no request below reaches the database.
 */

const HOST = 'website-check.devbyfedor-dev.workers.dev';

/** A page of the assets: since C10a every page has its own CSP from its rule in `_headers`. */
const PAGE_CSP = "default-src 'none'; script-src 'self' 'sha256-page'";

function fakeAssets(answerOf?: (request: Request) => Response): { binding: Fetcher; asked: Request[]; answer: Response } {
  const asked: Request[] = [];
  const answer = new Response('<!doctype html><html lang="de"></html>', { status: 200, headers: { 'content-type': 'text/html', 'content-security-policy': PAGE_CSP } });
  const binding = {
    fetch: async (input: RequestInfo | URL) => {
      asked.push(input as Request);
      return answerOf?.(input as Request) ?? answer;
    },
    connect: () => {
      throw new Error('not used');
    },
  } as unknown as Fetcher;
  return { binding, asked, answer };
}

/** A D1 binding no request of these tests may use. */
const NO_DB = new Proxy({}, {
  get() {
    throw new Error('the database was used');
  },
}) as unknown as D1Database;

function env(assets: Fetcher): Env {
  return { DB: NO_DB, ASSETS: assets };
}

/** Every address our site answers with a page today, and an unknown one (the 404 page). */
const PAGE_PATHS = [
  '/',
  '/bfsg',
  '/methode',
  '/agenturen',
  '/impressum',
  '/datenschutz',
  '/barrierefreiheit',
  '/anfrage',
  '/pruefung',
  '/bericht',
  '/index.html',
  '/methode.html',
  '/methode/',
  '/404',
  '/404.html',
  '/c9-smoke-unbekannt',
  '/unbekannt/tiefer',
  '/index.txt',
];

describe('C9a: pages over http:// go to https://', () => {
  for (const method of ['GET', 'HEAD']) {
    it(`${method}: 301 to the same path and query over https://, without the assets`, async () => {
      const { binding, asked } = fakeAssets();
      for (const path of PAGE_PATHS) {
        for (const query of ['', '?id=abc&x=1']) {
          const response = await handleFetch(new Request(`http://${HOST}${path}${query}`, { method }), env(binding));
          expect(response.status, path).toBe(301);
          expect(response.headers.get('location'), path).toBe(`https://${HOST}${path}${query}`);
          expect(await response.text()).toBe('');
        }
      }
      expect(asked).toHaveLength(0);
    });
  }

  it('drops a port of the http:// request and keeps the encoded path as it came', async () => {
    const { binding } = fakeAssets();
    const response = await handleFetch(new Request(`http://${HOST}:8080/pr%C3%BCfung?q=%20a`), env(binding));
    expect(response.headers.get('location')).toBe(`https://${HOST}/pr%C3%BCfung?q=%20a`);
  });

  it('the redirect carries the security headers of the site and nothing to load', async () => {
    const { binding } = fakeAssets();
    const response = await handleFetch(new Request(`http://${HOST}/`), env(binding));
    expect(response.headers.get('strict-transport-security')).toBe(SITE_HEADERS['Strict-Transport-Security']);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('referrer-policy')).toBe(SITE_HEADERS['Referrer-Policy']);
    expect(response.headers.get('permissions-policy')).toBe(SITE_HEADERS['Permissions-Policy']);
    expect(response.headers.get('x-frame-options')).toBe('DENY');
    expect(response.headers.get('content-security-policy')).toBe(API_CSP);
  });

  it('any other method on a page over http:// is redirected too (the https:// page answers it as before)', async () => {
    const { binding, asked } = fakeAssets();
    const response = await handleFetch(new Request(`http://${HOST}/methode`, { method: 'POST', body: 'x' }), env(binding));
    expect(response.status).toBe(301);
    expect(asked).toHaveLength(0);
  });
});

describe('C9a: the API over http:// is refused', () => {
  for (const method of ['GET', 'HEAD', 'POST', 'OPTIONS']) {
    it(`${method} /api/*: 403 https-required with the API's headers, nothing passed on`, async () => {
      const { binding, asked } = fakeAssets();
      for (const path of ['/api/challenge', '/api/scans', '/api/scans/aaaaaaaaaaaaaaaaaaaaaaaaaa', '/api/leads', '/api/unbekannt']) {
        const init: RequestInit = method === 'POST' ? { method, body: '{"url":"https://example.com/"}', headers: { 'content-type': 'application/json' } } : { method };
        const response = await handleFetch(new Request(`http://${HOST}${path}`, init), env(binding));
        expect(response.status, path).toBe(403);
        expect(response.headers.get('location')).toBeNull();
        for (const [name, value] of Object.entries(API_HEADERS)) expect(response.headers.get(name), name).toBe(value);
        if (method !== 'HEAD') expect(await response.json()).toEqual({ error: 'https-required' });
      }
      expect(asked).toHaveLength(0);
    });
  }
});

describe('C9a: over https:// everything answers as before', () => {
  it('a page goes to the assets with the request itself, and their answer comes back untouched', async () => {
    const { binding, asked, answer } = fakeAssets();
    for (const method of ['GET', 'HEAD', 'POST']) {
      for (const path of PAGE_PATHS) {
        const request = new Request(`https://${HOST}${path}?x=1`, { method, ...(method === 'POST' ? { body: 'x' } : {}) });
        const response = await handleFetch(request, env(binding));
        expect(response).toBe(answer);
        expect(asked.at(-1)).toBe(request);
      }
    }
    expect(asked).toHaveLength(3 * PAGE_PATHS.length);
  });

  it('the API goes to handleRequest, never to the assets', async () => {
    const { binding, asked } = fakeAssets();
    const response = await handleFetch(new Request(`https://${HOST}/api/unbekannt`), env(binding));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'not-found' });
    expect(response.headers.get('content-security-policy')).toBe(API_CSP);
    expect(asked).toHaveLength(0);
  });

  it('the default export is handleFetch', async () => {
    const { binding } = fakeAssets();
    const response = await worker.fetch(new Request(`http://${HOST}/bfsg`), env(binding));
    expect(response.status).toBe(301);
  });

  it('without an assets binding (unit tests of the API) a page gets the API answer, never a redirect over https://', async () => {
    const response = await handleFetch(new Request(`https://${HOST}/bfsg`), { DB: NO_DB });
    expect(response.status).toBe(404);
  });
});

describe('C10a: an answer of the assets without a CSP gets the CSP and the Referrer-Policy of the 404 page', () => {
  const NOT_FOUND_CSP = "default-src 'none'; script-src 'self' 'sha256-notfound'";
  /** The assets as `_headers` of C10a give them: `/404` its own CSP; a data file and an unknown address none. */
  const assets = (status: number, extra: Record<string, string> = {}) =>
    fakeAssets((request) => {
      const path = new URL(request.url).pathname;
      if (path === '/404') return new Response(request.method === 'HEAD' ? null : '<html lang="de">404</html>', { status: 200, headers: { 'content-security-policy': NOT_FOUND_CSP, 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'DENY' } });
      return new Response(status === 304 || request.method === 'HEAD' ? null : 'body', { status, headers: { 'x-frame-options': 'DENY', 'etag': '"e"', ...extra } });
    });

  for (const [status, path] of [[404, '/c10a-unbekannt'], [404, '/unbekannt/tiefer?x=1'], [200, '/index.txt'], [200, '/bfsg/__next.bfsg.__PAGE__.txt'], [307, '/methode/'], [301, '/alt']] as const) {
    for (const method of ['GET', 'HEAD']) {
      it(`${method} ${path} (${status}): the 404 page's CSP and Referrer-Policy, everything else of the answer kept`, async () => {
        const { binding, asked } = assets(status);
        const response = await handleFetch(new Request(`https://${HOST}${path}`, { method }), env(binding));
        expect(response.status).toBe(status);
        expect(response.headers.get('content-security-policy')).toBe(NOT_FOUND_CSP);
        expect(response.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
        expect(response.headers.get('etag')).toBe('"e"');
        expect(response.headers.get('x-frame-options')).toBe('DENY');
        if (method === 'GET' && status !== 304) expect(await response.text()).toBe('body');
        expect(asked.map((r) => `${r.method} ${r.url}`)).toEqual([`${method} https://${HOST}${path}`, `HEAD https://${HOST}/404`]);
      });
    }
  }

  it('a Referrer-Policy of the answer itself stays', async () => {
    const { binding } = assets(200, { 'referrer-policy': 'no-referrer' });
    const response = await handleFetch(new Request(`https://${HOST}/x.txt`), env(binding));
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    expect(response.headers.get('content-security-policy')).toBe(NOT_FOUND_CSP);
  });

  for (const status of [304, 405, 412, 500]) {
    it(`an answer ${status} without a CSP is passed on untouched (a browser merges a 304 into the page it keeps)`, async () => {
      const { binding, asked } = assets(status);
      const response = await handleFetch(new Request(`https://${HOST}/methode.html`), env(binding));
      expect(response.status).toBe(status);
      expect(response.headers.has('content-security-policy')).toBe(false);
      expect(asked).toHaveLength(1);
    });
  }

  it('a page with its own CSP is never touched and costs one request to the assets', async () => {
    const { binding, asked, answer } = fakeAssets();
    expect(await handleFetch(new Request(`https://${HOST}/`), env(binding))).toBe(answer);
    expect(asked).toHaveLength(1);
  });

  it('on the loopback of local wrangler dev the same, with /404 asked on the same origin', async () => {
    const { binding, asked } = assets(404);
    const response = await handleFetch(new Request('http://127.0.0.1:8787/gibt-es-nicht'), env(binding));
    expect(response.headers.get('content-security-policy')).toBe(NOT_FOUND_CSP);
    expect(asked.at(-1)?.url).toBe('http://127.0.0.1:8787/404');
  });
});

describe('C9a: local wrangler dev keeps http://', () => {
  for (const host of ['127.0.0.1:8787', 'localhost:8787', '[::1]:8787', '127.0.0.1']) {
    it(`http://${host}: pages from the assets, the API from handleRequest`, async () => {
      const { binding, asked, answer } = fakeAssets();
      expect(await handleFetch(new Request(`http://${host}/methode`), env(binding))).toBe(answer);
      expect(asked).toHaveLength(1);
      const api = await handleFetch(new Request(`http://${host}/api/unbekannt`), env(binding));
      expect(api.status).toBe(404);
      expect(asked).toHaveLength(1);
    });
  }

  it('a host that only looks like the loopback is redirected', async () => {
    const { binding } = fakeAssets();
    for (const host of ['127.0.0.1.nip.io', 'localhost.example', '127.0.0.2']) {
      const response = await handleFetch(new Request(`http://${host}/`), env(binding));
      expect(response.status, host).toBe(301);
    }
  });
});

describe('C9a: which requests run the Worker (run_worker_first of wrangler.jsonc)', () => {
  const config = readFileSync(resolve(import.meta.dirname, '../wrangler.jsonc'), 'utf8');
  const rules = JSON.parse(/"run_worker_first":\s*(\[[^\]]*\])/.exec(config)?.[1] ?? '[]') as string[];
  // Cloudflare's static routing (workers-shared, router worker): a rule is a glob where `*` matches anything, `/` too;
  // the negative rules (`!/…`) are checked first and send the request to the assets.
  const glob = (rule: string) => new RegExp(`^${rule.split('*').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`);
  const runsWorker = (path: string): boolean => {
    if (rules.filter((r) => r.startsWith('!')).some((r) => glob(r.slice(1)).test(path))) return false;
    return rules.filter((r) => !r.startsWith('!')).some((r) => glob(r).test(path));
  };

  it('every page address, the 404 page and the API run the Worker', () => {
    for (const path of [...PAGE_PATHS, '/api/challenge', '/api/scans/aaaaaaaaaaaaaaaaaaaaaaaaaa', '/api', '/_next', '/favicon.ico/x']) expect(runsWorker(path), path).toBe(true);
  });

  it('the files of the build and the icons go to the assets directly', () => {
    for (const path of ['/_next/static/chunks/main.js', '/_next/static/media/barlow_latin_400_normal.woff2', '/_next/static/media/altcha-worker.ts', '/favicon.ico', '/icon.svg']) {
      expect(runsWorker(path), path).toBe(false);
    }
  });

  it('isApiPath is the old rule /api/*', () => {
    expect(isApiPath('/api/challenge')).toBe(true);
    expect(isApiPath('/api/')).toBe(true);
    expect(isApiPath('/api')).toBe(false);
    expect(isApiPath('/apiary')).toBe(false);
  });
});
