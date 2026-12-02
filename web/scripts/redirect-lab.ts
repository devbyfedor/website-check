// Session C9a: the checks of the redirect from http:// to https:// (docs/measurements/c9a.md), against the lab Worker of our
// site on workers.dev (`worker/wrangler.lab-site.jsonc`) or against local `wrangler dev`. Only our own site; GET and HEAD,
// and with the lab token one POST that the API refuses (an empty start); no check of a site is started.
//
//   node web/scripts/redirect-lab.ts snapshot --base <origin> --out local/c9a/<name>.json
//       every page address, the 404 page, the files of the build and the icons, and the API's reads, over the base: status,
//       every header, the SHA-256 of the body (of the challenge only the form of its JSON, it changes on every request)
//   node web/scripts/redirect-lab.ts compare <a.json> <b.json>
//       the same status, body and headers, but the headers that change from request to request (VARYING)
//   node web/scripts/redirect-lab.ts http --base <https origin> [--out <file>]
//       every page address and the 404 page over http://: GET and HEAD 301 to the same path and query over https://;
//       the API over http:// refused (GET, HEAD, POST)
//   node web/scripts/redirect-lab.ts cpu --base <https origin> --run <name> [--pre-wait-s 15] [--post-wait-s 35]
//       one round of page requests for the CPU of the Worker, each tagged `?label=<run>-<nn>-<kind>` for the tail filter
//       (scanner/src/local/tail-filter.ts); saved in local/c9a/<run>/calls.json
//   node web/scripts/redirect-lab.ts cpu-summary [--dir local/c9a]
//       every request of the rounds `cpu-r*` with the event of its own tail (`<round>/tail.jsonl`)
//   node web/scripts/redirect-lab.ts view --base <origin> [--out <file>]
//       one view of each page in Chromium (a fresh context each): every request to our host, and which of them run the
//       Worker by the rules of `worker/wrangler.jsonc`
//   node web/scripts/redirect-lab.ts flow --base <https origin> --target <address> [--out <file>]
//       session C10a: the home page in Chrome stable as a visitor uses it (React, the layer buttons, "Website prüfen" with
//       the address, the scan screen up to "Bericht öffnen", the report), with the lab token on every request; starts
//       one check of the address (only our own fixtures and our own site)
//   node web/scripts/redirect-lab.ts limits --base <https origin> [--out <file>]
//       session C10a: Browser Run's sessions of the lab account with their seconds (`/lab/limits`, behind the token)
//   (session C10a: `cpu` and `cpu-summary` write and read the folder `--dir`, default local/c9a)
//
// The lab token is read from worker/.dev.vars when it is there and never printed or saved.
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { parseDevVars, parseJsonc } from './deploy-config.ts';

const ROOT = resolve(import.meta.dirname, '..', '..');

/** Every address our site answers with a page, some of them by the redirects of the assets (`.html`, a slash at the end). */
export const PAGE_PATHS: readonly string[] = [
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
  '/bfsg.html',
  '/methode/',
  '/pruefung?id=aaaaaaaaaaaaaaaaaaaaaaaaaa',
  '/404',
  '/404.html',
];

/** Addresses no page has: the 404 page answers them. */
export const UNKNOWN_PATHS: readonly string[] = ['/c9a-unbekannt', '/c9a/unbekannt/tiefer?x=1'];

/** The API's reads (no D1 write, no browser): a challenge, a status of an unknown scan, an unknown route. */
export const API_READS: readonly string[] = ['/api/challenge', '/api/scans/aaaaaaaaaaaaaaaaaaaaaaaaaa', '/api/scans/aaaaaaaaaaaaaaaaaaaaaaaaaa/report', '/api/unbekannt'];

/** Headers that change from request to request (or name the lab's isolate); every other header must be equal. */
export const VARYING: readonly string[] = ['date', 'cf-ray', 'report-to', 'nel', 'server-timing', 'x-lab-isolate', 'x-lab-served'];

export interface Answer {
  key: string;
  status: number;
  headers: Record<string, string>;
  body: string;
  bytes: number;
}

async function labToken(): Promise<string | null> {
  try {
    return parseDevVars(await readFile(resolve(ROOT, 'worker/.dev.vars'), 'utf8')).get('LAB_TOKEN') ?? null;
  } catch {
    return null;
  }
}

const ask = (url: string, init: RequestInit, key: string): Promise<Answer> => askOnce(url, init, key);

async function askOnce(url: string, init: RequestInit, key: string): Promise<Answer> {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20_000), ...init });
  const data = new Uint8Array(await response.arrayBuffer());
  const headers: Record<string, string> = {};
  response.headers.forEach((value, name) => (headers[name] = value));
  let body = createHash('sha256').update(data).digest('hex');
  if (key.endsWith(' /api/challenge') && init.method === 'GET') {
    // A new challenge each time: only the form (its keys and those of its parameters) can be equal.
    const json = JSON.parse(new TextDecoder().decode(data)) as Record<string, unknown>;
    const parameters = (json['parameters'] ?? {}) as Record<string, unknown>;
    body = `form:${Object.keys(json).sort().join(',')};parameters:${Object.keys(parameters).sort().join(',')}`;
  }
  return { key, status: response.status, headers, body, bytes: data.length };
}

/** The files of the build the home page names (a script, a style sheet, a font), to see that they still come directly. */
async function buildFiles(origin: string): Promise<string[]> {
  const html = await (await fetch(`${origin}/`, { signal: AbortSignal.timeout(20_000) })).text();
  const files = [...html.matchAll(/(?:src|href)="(\/_next\/[^"]+)"/g)].map((m) => m[1] ?? '');
  const pick = (re: RegExp) => files.find((f) => re.test(f));
  return [pick(/\.js$/), pick(/\.css$/), pick(/\.woff2$/)].filter((f): f is string => f !== undefined);
}

async function snapshot(origin: string): Promise<Answer[]> {
  const answers: Answer[] = [];
  const paths = [...PAGE_PATHS, ...UNKNOWN_PATHS, ...(await buildFiles(origin)), '/favicon.ico', '/icon.svg'];
  for (const path of paths) {
    for (const method of ['GET', 'HEAD']) answers.push(await ask(`${origin}${path}`, { method }, `${method} ${path}`));
  }
  // A page asked with another method: the assets answer 405, before and after.
  answers.push(await ask(`${origin}/methode`, { method: 'POST', body: 'x' }, 'POST /methode'));
  for (const path of API_READS) {
    for (const method of ['GET', 'HEAD']) answers.push(await ask(`${origin}${path}`, { method }, `${method} ${path}`));
  }
  // An empty start (behind the lab token in the lab): the API refuses it before anything is written.
  const lab = await labToken();
  answers.push(
    await ask(`${origin}/api/scans`, { method: 'POST', headers: { 'content-type': 'application/json', ...(lab !== null ? { authorization: `Bearer ${lab}` } : {}) }, body: '{}' }, 'POST /api/scans (empty)'),
  );
  return answers;
}

export interface Difference {
  key: string;
  what: string;
}

export function compareSnapshots(a: readonly Answer[], b: readonly Answer[]): { compared: number; differences: Difference[] } {
  const differences: Difference[] = [];
  const byKey = new Map(b.map((x) => [x.key, x]));
  for (const x of a) {
    const y = byKey.get(x.key);
    if (y === undefined) {
      differences.push({ key: x.key, what: 'missing in b' });
      continue;
    }
    if (x.status !== y.status) differences.push({ key: x.key, what: `status ${x.status} → ${y.status}` });
    if (x.body !== y.body) differences.push({ key: x.key, what: `body ${x.bytes} bytes → ${y.bytes} bytes, other content` });
    const names = new Set([...Object.keys(x.headers), ...Object.keys(y.headers)].filter((n) => !VARYING.includes(n)));
    for (const name of [...names].sort()) {
      if (x.headers[name] !== y.headers[name]) differences.push({ key: x.key, what: `header ${name}: ${x.headers[name] ?? '(none)'} → ${y.headers[name] ?? '(none)'}`.slice(0, 300) });
    }
  }
  for (const y of b) if (!a.some((x) => x.key === y.key)) differences.push({ key: y.key, what: 'missing in a' });
  return { compared: a.length, differences };
}

async function httpCheck(origin: string): Promise<{ lines: string[]; problems: string[] }> {
  const https = new URL(origin);
  if (https.protocol !== 'https:') throw new Error('http: needs the https:// origin of the site');
  const http = `http://${https.host}`;
  const lines: string[] = [];
  const problems: string[] = [];
  // A request without an answer (a reset connection) is a problem of its own, named, and the check goes on.
  const ask = async (url: string, init: RequestInit, key: string): Promise<Answer> => {
    try {
      return await askOnce(url, init, key);
    } catch (error) {
      const cause = (error as { cause?: { code?: string } }).cause?.code ?? (error as Error).message;
      problems.push(`http:// ${key}: no answer (${cause})`);
      return { key, status: 0, headers: { location: '(no answer)' }, body: '', bytes: 0 };
    }
  };
  for (const path of [...PAGE_PATHS, ...UNKNOWN_PATHS]) {
    for (const method of ['GET', 'HEAD']) {
      const answer = await ask(`${http}${path}`, { method }, `${method} ${path}`);
      if (answer.status === 0) continue;
      const location = answer.headers['location'] ?? '';
      const expected = `${https.origin}${path}`;
      if (answer.status === 301 && location === expected) lines.push(`http:// ${method} ${path}: 301 to ${location}`);
      else problems.push(`http:// ${method} ${path}: HTTP ${answer.status}${location !== '' ? ` to ${location}` : ''}, expected 301 to ${expected}`);
    }
  }
  for (const path of API_READS) {
    for (const method of ['GET', 'HEAD', 'POST']) {
      const answer = await ask(`${http}${path}`, { method, ...(method === 'POST' ? { body: '{}', headers: { 'content-type': 'application/json' } } : {}) }, `${method} ${path}`);
      if (answer.status === 0) continue;
      if (answer.status === 403 && answer.headers['location'] === undefined) lines.push(`http:// ${method} ${path}: 403, no redirect`);
      else problems.push(`http:// ${method} ${path}: HTTP ${answer.status}, expected 403 without a redirect`);
    }
  }
  return { lines, problems };
}

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** One CPU round: pages over https:// and http://, each request with its label. The first is the first of the instance. */
async function cpuRound(origin: string, run: string, preWaitS: number, postWaitS: number, gapMs: number, dir = 'local/c9a'): Promise<void> {
  const https = new URL(origin);
  const http = `http://${https.host}`;
  const plan: { base: string; method: string; path: string; kind: string }[] = [];
  // Rounds 1 and 2 sent the HEAD and the `.html` address last over https://, and the tail showed no event of either; since
  // round 3 they come second and third, so the pages after them show whether the tail drops these kinds or the last events.
  const early = Number(run.replace(/^cpu-r/, '')) >= 3;
  const special = [
    { base: https.origin, method: 'HEAD', path: '/', kind: 'https-head' },
    { base: https.origin, method: 'GET', path: '/methode.html', kind: 'https-html-redirect' },
  ];
  for (const path of ['/', '/bfsg', '/methode', '/agenturen', '/impressum', '/datenschutz', '/barrierefreiheit', '/anfrage', '/pruefung', '/bericht', '/c9a-unbekannt']) {
    plan.push({ base: https.origin, method: 'GET', path, kind: path === '/c9a-unbekannt' ? 'https-404' : 'https-page' });
    if (early && path === '/') plan.push(...special);
  }
  if (!early) plan.push(...special);
  // Rounds 1 to 4: the tail lost the last one to three events of the https:// instance each time (the Worker had run: its lab
  // headers). Round 4 had one more https:// request (kind `flush`, not measured) after the https:// block; since round 5 it
  // ends the whole round, and the driver waits longer after it (`--post-wait-s`).
  const flush = Number(run.replace(/^cpu-r/, ''));
  if (flush === 4) plan.push({ base: https.origin, method: 'GET', path: '/', kind: 'flush' });
  for (const path of ['/', '/bfsg', '/methode', '/impressum', '/c9a-unbekannt']) plan.push({ base: http, method: 'GET', path, kind: 'http-redirect' });
  plan.push({ base: http, method: 'HEAD', path: '/', kind: 'http-redirect' }, { base: http, method: 'GET', path: '/api/challenge', kind: 'http-api-refusal' });
  if (flush >= 5) plan.push({ base: https.origin, method: 'GET', path: '/', kind: 'flush' });
  await sleep(preWaitS * 1000);
  const calls: { label: string; status: number; isolate: string | null; served: number | null; at: number; ms: number }[] = [];
  for (const [i, step] of plan.entries()) {
    const label = `${run}-${String(i + 1).padStart(2, '0')}-${step.kind}`;
    const sep = step.path.includes('?') ? '&' : '?';
    const at = Date.now();
    const response = await fetch(`${step.base}${step.path}${sep}label=${encodeURIComponent(label)}`, { method: step.method, redirect: 'manual', signal: AbortSignal.timeout(20_000) });
    await response.arrayBuffer();
    const served = Number(response.headers.get('x-lab-served'));
    calls.push({ label, status: response.status, isolate: response.headers.get('x-lab-isolate'), served: Number.isInteger(served) && served > 0 ? served : null, at, ms: Date.now() - at });
    console.log(`${label}: HTTP ${response.status} isolate ${calls.at(-1)?.isolate ?? '-'} #${calls.at(-1)?.served ?? '-'} ${Date.now() - at} ms`);
    await sleep(gapMs);
  }
  const out = resolve(ROOT, dir, run);
  await mkdir(out, { recursive: true });
  await writeFile(resolve(out, 'calls.json'), `${JSON.stringify(calls, null, 2)}\n`);
  console.log(`saved ${dir}/${run}/calls.json (${calls.length} requests); waiting ${postWaitS} s for the tail`);
  await sleep(postWaitS * 1000);
}

interface TailRow {
  label: string | null;
  cpuTime: number | null;
  wallTime: number | null;
  outcome: string | null;
  path: string | null;
}

async function cpuSummary(dir: string): Promise<void> {
  const base = resolve(ROOT, dir);
  const rounds = (await readdir(base)).filter((d) => /^cpu-r\d+$/.test(d)).sort();
  const rows: { round: string; label: string; kind: string; status: number; served: number | null; cpu: number | null; wall: number | null; outcome: string | null }[] = [];
  for (const round of rounds) {
    // Since round 6 two tails ran at once (`tail.jsonl`, `tail-b.jsonl`); an event of either counts.
    const files = (await readdir(resolve(base, round))).filter((f) => /^tail(-[a-z])?\.jsonl$/.test(f));
    const text = (await Promise.all(files.map((f) => readFile(resolve(base, round, f), 'utf8')))).join('\n');
    const tail = text.split('\n').filter((l) => l.trim() !== '').map((l) => JSON.parse(l) as TailRow);
    const byLabel = new Map(tail.filter((t) => t.label !== null).map((t) => [t.label as string, t]));
    const calls = JSON.parse(await readFile(resolve(base, round, 'calls.json'), 'utf8')) as { label: string; status: number; served: number | null }[];
    for (const c of calls) {
      if (c.label.endsWith('-flush')) continue;
      const t = byLabel.get(c.label);
      rows.push({ round, label: c.label, kind: c.label.replace(/^cpu-r\d+-\d+-/, ''), status: c.status, served: c.served, cpu: t?.cpuTime ?? null, wall: t?.wallTime ?? null, outcome: t?.outcome ?? null });
    }
  }
  const kinds: Record<string, unknown> = {};
  for (const kind of [...new Set(rows.map((r) => r.kind))]) {
    const list = rows.filter((r) => r.kind === kind);
    const cpus = list.map((r) => r.cpu).filter((c): c is number => c !== null);
    kinds[kind] = { requests: list.length, matched: cpus.length, max: cpus.length > 0 ? Math.max(...cpus) : null, over8: cpus.filter((c) => c > 8).length, values: [...cpus].sort((x, y) => x - y), statuses: [...new Set(list.map((r) => r.status))] };
  }
  const all = rows.map((r) => r.cpu).filter((c): c is number => c !== null);
  const summary = {
    rounds,
    requests: rows.length,
    matched: all.length,
    max: all.length > 0 ? Math.max(...all) : null,
    over8: all.filter((c) => c > 8).length,
    kinds,
    firstOfFreshInstance: rows.filter((r) => r.served === 1).map((r) => ({ round: r.round, kind: r.kind, cpu: r.cpu })),
    outcomes: [...new Set(rows.map((r) => r.outcome))],
    unmatched: rows.filter((r) => r.cpu === null).map((r) => r.label),
  };
  console.log(JSON.stringify(summary, null, 1));
  await writeFile(resolve(base, 'cpu-summary.json'), `${JSON.stringify({ ...summary, rows }, null, 2)}\n`);
}

/** The rules of `run_worker_first` in worker/wrangler.jsonc, matched as Cloudflare's router does (negative rules first). */
export function workerRoute(rules: readonly string[]): (path: string) => boolean {
  const glob = (rule: string) => new RegExp(`^${rule.split('*').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`);
  const negative = rules.filter((r) => r.startsWith('!')).map((r) => glob(r.slice(1)));
  const positive = rules.filter((r) => !r.startsWith('!')).map((r) => glob(r));
  return (path) => !negative.some((re) => re.test(path)) && positive.some((re) => re.test(path));
}

async function view(origin: string): Promise<Record<string, unknown>> {
  const config = parseJsonc(await readFile(resolve(ROOT, 'worker/wrangler.jsonc'), 'utf8')) as { assets: { run_worker_first: string[] } };
  const runsWorker = workerRoute(config.assets.run_worker_first);
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ channel: 'chromium', headless: true });
  const host = new URL(origin).host;
  const pages: Record<string, unknown>[] = [];
  try {
    for (const path of ['/', '/bfsg', '/methode', '/agenturen', '/impressum', '/datenschutz', '/barrierefreiheit', '/anfrage', '/pruefung', '/bericht']) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();
      const requests: string[] = [];
      page.on('request', (r) => {
        const url = new URL(r.url());
        if (url.host === host) requests.push(`${r.method()} ${url.pathname}${url.search}`);
      });
      await page.goto(`${origin}${path}`, { waitUntil: 'networkidle', timeout: 30_000 });
      await page.waitForTimeout(1_000);
      await context.close();
      const worker = requests.filter((r) => runsWorker(new URL(r.split(' ')[1] ?? '/', origin).pathname));
      pages.push({ path, requests: requests.length, workerRequests: worker.length, worker, direct: requests.length - worker.length });
    }
  } finally {
    await browser.close();
  }
  return { origin: new URL(origin).protocol, rules: config.assets.run_worker_first, pages };
}

/**
 * Session C10a: the home page of the lab in Chrome stable as a visitor uses it. React has started (the form's submit
 * handler), the four layer buttons switch in turn, "Website prüfen" with `target` starts a check (the ALTCHA challenge
 * solved in the page), the scan screen reaches "Bericht öffnen", and the report opens with its last sentence. The lab
 * keeps a start behind its token, so the token goes with every request (it is read from worker/.dev.vars and never
 * printed); every request to another host is refused and counted. CSP violations, errors of the page and
 * Permissions-Policy warnings are collected on every page of the way.
 */
async function flow(origin: string, target: string): Promise<Record<string, unknown>> {
  const token = await labToken();
  const local = new URL(origin).hostname === '127.0.0.1';
  if (token === null && !local) throw new Error('no LAB_TOKEN in worker/.dev.vars (npm run secrets:put -- --lab)');
  const { chromium } = await import('playwright');
  const { classify, listen, reactOf } = await import('./smoke-browser.ts');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const steps: { step: string; ok: boolean; at: number; detail?: string }[] = [];
  const started = Date.now();
  const step = (name: string, ok: boolean, detail?: string) => {
    steps.push({ step: name, ok, at: Date.now() - started, ...(detail !== undefined ? { detail } : {}) });
    console.log(`  ${ok ? 'ok' : '!!'}  ${name}${detail !== undefined ? `: ${detail}` : ''} (${((Date.now() - started) / 1000).toFixed(1)} s)`);
  };
  const foreign: string[] = [];
  const messages: Awaited<Parameters<typeof listen>[1]> = [];
  let scanId: string | null = null;
  try {
    const context = await browser.newContext({ locale: 'de-DE', timezoneId: 'Europe/Berlin', viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
    if (token !== null) await context.setExtraHTTPHeaders({ authorization: `Bearer ${token}` });
    await context.route('**/*', async (route) => {
      const url = route.request().url();
      if (new URL(url).origin === origin) await route.continue();
      else {
        foreign.push(url.slice(0, 200));
        await route.abort('blockedbyclient');
      }
    });
    await context.addInitScript(() => {
      const w = window as unknown as { __wcCsp?: string[] };
      w.__wcCsp ??= [];
      document.addEventListener('securitypolicyviolation', (e) => w.__wcCsp?.push(`${e.effectiveDirective} ${e.blockedURI || 'inline'}`));
    });
    const page = await context.newPage();
    await listen(await context.newCDPSession(page), messages);
    const violations: string[] = [];
    const collect = async () => violations.push(...(await page.evaluate(() => (window as unknown as { __wcCsp?: string[] }).__wcCsp ?? []).catch(() => [])));
    await page.goto(`${origin}/`, { waitUntil: 'networkidle', timeout: 30_000 });
    const react = await reactOf(page);
    step('home: React started (the submit handler of the form)', react.started);
    const pressed: string[] = [];
    for (const n of [2, 3, 4, 1]) {
      await page.locator('button[aria-pressed]').nth(n - 1).click();
      await page.waitForTimeout(400);
      pressed.push(await page.evaluate(() => Array.from(document.querySelectorAll('button[aria-pressed]'), (b) => (b.getAttribute('aria-pressed') === 'true' ? '1' : '0')).join('')));
    }
    step('home: the four layer buttons switch', pressed.join(' ') === '0100 0010 0001 1000', pressed.join(' '));
    await collect();
    await page.locator('input[name="url"]').fill(target);
    await page.getByRole('button', { name: 'Website prüfen' }).click();
    await page.waitForURL(/\/pruefung\?id=/, { timeout: 30_000 });
    scanId = new URL(page.url()).searchParams.get('id');
    step('"Website prüfen" started a check: the scan screen', scanId !== null, `id of ${scanId?.length ?? 0} characters`);
    const open = page.getByRole('link', { name: /Bericht öffnen/ });
    await open.waitFor({ state: 'visible', timeout: 120_000 });
    const status = ((await page.locator('[role="status"]').allInnerTexts().catch(() => [])) as string[]).join(' | ').replace(/\s+/g, ' ').slice(0, 300);
    step('the scan screen reached "Bericht öffnen"', true, status);
    await collect();
    await open.click();
    await page.waitForURL(/\/bericht\?id=/, { timeout: 30_000 });
    await page.getByText('Automatische Schnellprüfung. Keine Rechtsberatung und kein vollständiges Audit.').first().waitFor({ state: 'visible', timeout: 30_000 });
    step('the report opened with its last sentence', true, (await page.locator('h1').first().innerText().catch(() => '')).slice(0, 120));
    await page.waitForTimeout(1_000);
    await collect();
    await context.close();
    const sorted = messages.map((m) => ({ ...m, kind: classify(m, { url: '', status: 200 }) }));
    const count = (kind: string) => sorted.filter((m) => m.kind === kind).length;
    const cspIssues = sorted.filter((m) => m.kind === 'csp' && m.source === 'issue').length;
    const csp = Math.max(violations.length, cspIssues, count('csp') - cspIssues);
    step('0 CSP violations on the way', csp === 0, `${csp}`);
    step('0 errors of the page on the way', count('error') === 0, `${count('error')}${count('error') > 0 ? `: ${sorted.filter((m) => m.kind === 'error').map((m) => m.text.slice(0, 100)).join(' | ')}` : ''}`);
    step('0 Permissions-Policy warnings on the way', count('permissions-policy') === 0, `${count('permissions-policy')}`);
    step('0 requests to other hosts', foreign.length === 0, `${foreign.length}`);
  } catch (error) {
    step('the way broke off', false, (error as Error).message.split('\n')[0]);
  } finally {
    await browser.close();
  }
  let report: Record<string, unknown> | null = null;
  if (scanId !== null) {
    const answer = await fetch(`${origin}/api/scans/${scanId}/report`, { signal: AbortSignal.timeout(20_000) });
    const json = (await answer.json().catch(() => null)) as { report?: Record<string, unknown> } | Record<string, unknown> | null;
    const r = (json !== null && 'report' in json ? json.report : json) as Record<string, unknown> | null;
    const security = (r?.['security'] ?? null) as { https?: string; httpRedirect?: string; headersPresent?: number; headersTotal?: number } | null;
    report = r === null ? null : {
      state: r['state'] ?? null,
      mode: (r['scan'] as { mode?: string } | undefined)?.mode ?? null,
      counts: r['counts'] ?? null,
      https: security?.https ?? null,
      redirect: security?.httpRedirect ?? null,
      headers: security === null ? null : `${security.headersPresent} of ${security.headersTotal}`,
      findings: ((r['findings'] as { kind: string; textId: string }[] | undefined) ?? []).map((f) => `${f.kind} ${f.textId}`),
    };
    console.log(`report: ${JSON.stringify(report)}`);
  }
  return { origin, target, steps, foreign, report, passed: steps.every((s) => s.ok) };
}

/** Session C10a: Browser Run's history of the lab (the lab endpoint `/lab/limits` behind the token): every session with its seconds. */
async function limits(origin: string): Promise<Record<string, unknown>> {
  const token = await labToken();
  if (token === null) throw new Error('no LAB_TOKEN in worker/.dev.vars');
  const answer = await fetch(`${origin}/lab/limits`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20_000) });
  const json = (await answer.json()) as { history?: { startTime?: number; endTime?: number | null; closeReasonText?: string }[]; limits?: Record<string, unknown> };
  const history = (json.history ?? []).map((h) => ({ start: h.startTime === undefined ? null : new Date(h.startTime).toISOString(), seconds: h.endTime && h.startTime ? (h.endTime - h.startTime) / 1000 : null, close: h.closeReasonText ?? null }));
  const total = history.reduce((sum, h) => sum + (h.seconds ?? 0), 0);
  return { status: answer.status, sessions: history.length, totalSeconds: Math.round(total * 1000) / 1000, open: history.filter((h) => h.seconds === null).length, history, limits: json.limits ?? null };
}

async function save(file: string | undefined, data: unknown): Promise<void> {
  if (file === undefined) return;
  const path = resolve(ROOT, file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(data, null, 2)}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { base: { type: 'string' }, out: { type: 'string' }, run: { type: 'string' }, target: { type: 'string' }, dir: { type: 'string', default: 'local/c9a' }, 'pre-wait-s': { type: 'string', default: '15' }, 'post-wait-s': { type: 'string', default: '35' }, 'gap-ms': { type: 'string', default: '0' } },
  });
  const [mode, ...rest] = positionals;
  const base = (values.base ?? '').replace(/\/$/, '');
  if (base !== '') {
    const url = new URL(base);
    if (url.protocol !== 'https:' && url.hostname !== '127.0.0.1') throw new Error(`${base}: https or local wrangler dev only`);
  }
  if (mode === 'snapshot' && base !== '' && values.out !== undefined) {
    const answers = await snapshot(base);
    await save(values.out, { base: new URL(base).protocol, at: new Date().toISOString(), answers });
    console.log(`${answers.length} answers saved to ${values.out}: ${[...new Set(answers.map((a) => a.status))].sort().join(', ')}`);
  } else if (mode === 'compare' && rest.length === 2) {
    const [a, b] = await Promise.all(rest.map(async (f) => (JSON.parse(await readFile(resolve(ROOT, f), 'utf8')) as { answers: Answer[] }).answers));
    const { compared, differences } = compareSnapshots(a ?? [], b ?? []);
    for (const d of differences) console.log(`  !!  ${d.key}: ${d.what}`);
    console.log(`Compared ${compared} answers (status, body, every header but ${VARYING.join(', ')}): ${differences.length} differences.`);
    process.exit(differences.length === 0 ? 0 : 1);
  } else if (mode === 'http' && base !== '') {
    const { lines, problems } = await httpCheck(base);
    await save(values.out, { lines, problems });
    for (const p of problems) console.log(`  !!  ${p}`);
    console.log(`http://: ${lines.length} as expected, ${problems.length} problems.`);
    process.exit(problems.length === 0 ? 0 : 1);
  } else if (mode === 'cpu' && base !== '' && values.run !== undefined && /^cpu-r\d+$/.test(values.run)) {
    await cpuRound(base, values.run, Number(values['pre-wait-s']), Number(values['post-wait-s']), Number(values['gap-ms']), values.dir);
  } else if (mode === 'flow' && base !== '' && values.target !== undefined && /^https?:\/\//.test(values.target)) {
    const result = await flow(base, values.target);
    await save(values.out, result);
    console.log(result['passed'] === true ? 'Flow passed.' : 'Flow: problems (above).');
    process.exit(result['passed'] === true ? 0 : 1);
  } else if (mode === 'limits' && base !== '') {
    const result = await limits(base);
    await save(values.out, result);
    console.log(JSON.stringify(result, null, 1));
  } else if (mode === 'cpu-summary') {
    await cpuSummary(values.dir);
  } else if (mode === 'view' && base !== '') {
    const result = await view(base);
    await save(values.out, result);
    console.log(JSON.stringify(result, null, 1));
  } else {
    console.error('Usage: node web/scripts/redirect-lab.ts snapshot|compare|http|cpu|cpu-summary|view … (see the head of the file)');
    process.exit(2);
  }
}
