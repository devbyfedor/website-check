import { createHash } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { holdBadPorts } from '@website-check/scanner/ports';
import { pageCsp } from '../../../worker/src/api/site-headers.ts';
import { browserSmoke, classify } from '../../scripts/smoke-browser.ts';

/**
 * Session C10a: `npm run smoke:browser` against a small site of the test on 127.0.0.1, in the Chromium of Playwright (the
 * command itself uses Chrome stable). The home page has a form and two layer buttons; its inline script stands in for
 * React (it puts a submit handler where React puts its props and switches the buttons). With one CSP that names the
 * script the check passes; with a second policy that does not (the home page on Cloudflare in C10) it names the
 * violation, React not started and the dead layer buttons. No request leaves the machine.
 */

const sha = (s: string) => `sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}`;

const HOME_SCRIPT =
  "var f=document.querySelector('form');f['__reactProps$fix']={onSubmit:function(){}};var b=document.querySelectorAll('button[aria-pressed]');b.forEach(function(x,i){x.addEventListener('click',function(){b.forEach(function(y,j){y.setAttribute('aria-pressed',String(i===j))})})});";
const HOME = `<!DOCTYPE html><html lang="de"><head><title>Start</title></head><body><form action="/"><input name="url" aria-label="Adresse"><button type="submit">Website prüfen</button></form><button type="button" aria-pressed="true">1</button><button type="button" aria-pressed="false">2</button><script>${HOME_SCRIPT}</script></body></html>`;
const THROW_SCRIPT = "throw new Error('kaputt')";
const PAGE = (body: string) => `<!DOCTYPE html><html lang="de"><head><title>Seite</title></head><body>${body}</body></html>`;
const NOT_FOUND = PAGE('<h1>Seite nicht gefunden</h1>');

const homeCsp = pageCsp({ scripts: [sha(HOME_SCRIPT)], styles: [], attributes: [] });
const otherCsp = pageCsp({ scripts: [sha('nf()')], styles: [], attributes: [] });
const plainCsp = pageCsp({ scripts: [sha(THROW_SCRIPT)], styles: [], attributes: [] });

/** The variant of the site the next requests get. */
let variant: 'good' | 'two-csps' | 'broken' = 'good';

function answer(path: string): { status: number; body: string; headers: Record<string, string> } {
  const html = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'permissions-policy': 'camera=()' };
  if (path === '/') return { status: 200, body: HOME, headers: { ...html, 'content-security-policy': variant === 'two-csps' ? `${homeCsp}, ${otherCsp}` : homeCsp } };
  if (path === '/seite') {
    if (variant !== 'broken') return { status: 200, body: PAGE('<p>Inhalt</p>'), headers: { ...html, 'content-security-policy': plainCsp } };
    // An error of the page, an unknown feature of the Permissions-Policy and an image of another host.
    return {
      status: 200,
      body: PAGE(`<img src="http://fremd.example/bild.png" alt=""><script>${THROW_SCRIPT}</script>`),
      headers: { ...html, 'content-security-policy': plainCsp.replace("img-src 'self'", "img-src 'self' http://fremd.example"), 'permissions-policy': 'camera=(), c10a-unbekannt=()' },
    };
  }
  return { status: 404, body: NOT_FOUND, headers: { ...html, 'content-security-policy': otherCsp } };
}

let server: Server;
let origin = '';
let release: () => Promise<void> = async () => undefined;

beforeAll(async () => {
  const hold = await holdBadPorts();
  release = hold.release;
  server = createServer((req, res) => {
    const a = answer(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
    res.writeHead(a.status, a.headers);
    res.end(a.body);
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('no port');
  origin = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((ok) => server.close(() => ok()));
  await release();
});

const run = () => browserSmoke(origin, { pages: ['/', '/seite'], unknown: '/gibt-es-nicht', channel: 'chromium', settleMs: 300 });

describe('npm run smoke:browser (C10a)', () => {
  it('passes on a site with one CSP per page: React started, the layer buttons switch, the 404 status of the 404 page expected', async () => {
    variant = 'good';
    const result = await run();
    expect(result.problems).toEqual([]);
    expect(result.lines).toHaveLength(3);
    expect(result.lines[0]).toContain('React started, the layer buttons switch');
    expect(result.results[2]?.messages.filter((m) => m.kind === 'expected')).toHaveLength(1);
  });

  it('names the mistake of C10: a second CSP blocks the inline script, React does not start, the buttons do nothing', async () => {
    variant = 'two-csps';
    const result = await run();
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]).toMatch(/^\/: 1 CSP violations; React did not start \(the form has no submit handler of React\); the second layer button did not switch the layer$/);
    expect(result.results[0]?.violations).toEqual(['script-src-elem inline']);
  });

  it('names an error of the page, a Permissions-Policy warning and a request to another host', async () => {
    variant = 'broken';
    const result = await run();
    // Two errors: the exception of the script, and Chrome's line about the refused image of the other host.
    expect(result.problems).toEqual(['/seite: 2 errors of the page; 1 Permissions-Policy warnings; 1 requests to other hosts']);
    expect(result.results[1]?.foreign).toEqual(['http://fremd.example/bild.png']);
    const errors = result.results[1]?.messages.filter((m) => m.kind === 'error').map((m) => m.text) ?? [];
    expect(errors.some((t) => /kaputt/.test(t))).toBe(true);
    expect(errors.some((t) => /ERR_BLOCKED_BY_CLIENT/.test(t))).toBe(true);
  });

  it('sorts the messages of the browser', () => {
    const page = { url: 'https://x.example/gibt-es-nicht', status: 404 };
    expect(classify({ source: 'log', level: 'error', text: "Executing inline script violates the following Content Security Policy directive 'script-src'" }, page)).toBe('csp');
    expect(classify({ source: 'issue', level: 'issue', text: 'ContentSecurityPolicyIssue' }, page)).toBe('csp');
    expect(classify({ source: 'log', level: 'warning', text: "Error with Permissions-Policy header: Unrecognized feature: 'x'." }, page)).toBe('permissions-policy');
    expect(classify({ source: 'log', level: 'error', text: 'Failed to load resource: the server responded with a status of 404 ()', url: page.url }, page)).toBe('expected');
    expect(classify({ source: 'log', level: 'error', text: 'Failed to load resource: the server responded with a status of 404 ()', url: 'https://x.example/a.js' }, page)).toBe('error');
    expect(classify({ source: 'exception', level: 'error', text: 'Uncaught Error: kaputt' }, page)).toBe('error');
    expect(classify({ source: 'console', level: 'info', text: 'hallo' }, page)).toBe('other');
  });
});
