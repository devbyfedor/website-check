// Session C10a: `npm run smoke:browser`, the check of the deployed site in a real browser, right after `npm run smoke`
// (runbook docs/deploy.md, step 8). In C10 the live home page ran none of its scripts (two CSPs on Cloudflare), and no
// check of the project ran a browser against a Cloudflare deployment; this one does.
//   - every page of the site (SMOKE_PAGES) and an unknown address (the 404 page), each in a fresh context of Chrome stable,
//     the browser most visitors use: 0 CSP violations, 0 errors of the page (uncaught exceptions and errors in the
//     console; only the status 404 of the 404 page itself is expected), 0 Permissions-Policy warnings, 0 requests to
//     other hosts (they are refused and counted);
//   - on the home page React has started: the form carries React's handler of its submit, and the second layer button
//     switches the layer (aria-pressed), as a visitor sees it.
// It never presses "Website prüfen" and sends no form: it starts no check of a site, so it uses no minute of the browser
// of Cloudflare, and it writes nothing. Only GET requests of the pages and their files.
//
//   npm run smoke:browser                                  the public address, Chrome stable
//   npm run smoke:browser -- --base <origin>               another one (a lab, `npm run dev:local`)
//   npm run smoke:browser -- --chromium                    the Chromium of Playwright instead (Chrome not installed)
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium, type Browser, type BrowserContext, type CDPSession, type Page } from 'playwright';
import { PUBLIC_ORIGIN } from './deploy-config.ts';
import { SMOKE_PAGES, SMOKE_UNKNOWN } from './smoke.ts';

/** What a message of the browser means for the check. */
export type Kind = 'csp' | 'permissions-policy' | 'error' | 'expected' | 'other';

export interface BrowserMessage {
  /** `console` (the page's own calls), `log` (the browser's own messages), `exception`, `issue` (DevTools issues). */
  source: 'console' | 'log' | 'exception' | 'issue';
  level: string;
  text: string;
  url?: string;
}

const CSP_TEXT = /content[- ]security[- ]policy|ContentSecurityPolicy/i;
const PERMISSIONS_TEXT = /permissions[- ]policy|feature[- ]policy|unrecognized feature/i;

/**
 * Sorts one message. A CSP violation and a Permissions-Policy warning count at any level; an error counts unless it is the
 * status 404 of the 404 page's own document (Chrome logs "Failed to load resource" for the main document of a 404 too).
 */
export function classify(message: BrowserMessage, page: { url: string; status: number }): Kind {
  if (CSP_TEXT.test(message.text)) return 'csp';
  if (PERMISSIONS_TEXT.test(message.text)) return 'permissions-policy';
  if (message.source === 'exception') return 'error';
  if (message.level === 'error') {
    const own404 = page.status === 404 && message.url === page.url && /status of 404/.test(message.text);
    return own404 ? 'expected' : 'error';
  }
  return 'other';
}

export interface PageResult {
  path: string;
  status: number | null;
  /** `securitypolicyviolation` events of the page. */
  violations: string[];
  messages: (BrowserMessage & { kind: Kind })[];
  foreign: string[];
  /** Only the home page: React handles the form's submit, and the second layer button switched the layer. */
  react?: { started: boolean; layerSwitch: boolean };
}

/** The problems of one page, in words. */
export function pageProblems(r: PageResult, expectedStatus: number): string[] {
  const problems: string[] = [];
  const count = (kind: Kind) => r.messages.filter((m) => m.kind === kind).length;
  if (r.status !== expectedStatus) problems.push(`HTTP ${r.status ?? 'none'}, expected ${expectedStatus}`);
  // One violation shows as an event of the page, a DevTools issue and a line of the console: the largest of the three.
  const cspIssues = r.messages.filter((m) => m.kind === 'csp' && m.source === 'issue').length;
  const csp = Math.max(r.violations.length, cspIssues, count('csp') - cspIssues);
  if (csp > 0) problems.push(`${csp} CSP violations`);
  if (count('error') > 0) problems.push(`${count('error')} errors of the page`);
  if (count('permissions-policy') > 0) problems.push(`${count('permissions-policy')} Permissions-Policy warnings`);
  if (r.foreign.length > 0) problems.push(`${r.foreign.length} requests to other hosts`);
  if (r.react !== undefined && !r.react.started) problems.push('React did not start (the form has no submit handler of React)');
  if (r.react !== undefined && !r.react.layerSwitch) problems.push('the second layer button did not switch the layer');
  return problems;
}

/** Collects the messages of the browser for one page (also used by the lab driver of C10a, redirect-lab.ts `flow`). */
export async function listen(cdp: CDPSession, into: BrowserMessage[]): Promise<void> {
  cdp.on('Log.entryAdded', (e: { entry: { level: string; text: string; url?: string } }) => into.push({ source: 'log', level: e.entry.level, text: e.entry.text, ...(e.entry.url !== undefined ? { url: e.entry.url } : {}) }));
  cdp.on('Runtime.consoleAPICalled', (e: { type: string; args: { value?: unknown; description?: string }[] }) => {
    const level = e.type === 'error' || e.type === 'assert' ? 'error' : e.type === 'warning' ? 'warning' : 'info';
    into.push({ source: 'console', level, text: e.args.map((a) => (a.value !== undefined ? String(a.value) : (a.description ?? ''))).join(' ') });
  });
  cdp.on('Runtime.exceptionThrown', (e: { exceptionDetails: { text: string; exception?: { description?: string } } }) =>
    into.push({ source: 'exception', level: 'error', text: `${e.exceptionDetails.text} ${e.exceptionDetails.exception?.description ?? ''}`.trim() }),
  );
  cdp.on('Audits.issueAdded', (e: { issue: { code: string } }) => into.push({ source: 'issue', level: 'issue', text: e.issue.code }));
  await cdp.send('Log.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Audits.enable');
}

/** React's keys on the form (React 19 puts its props on every element it hydrated) and its submit handler. */
export async function reactOf(page: Page): Promise<{ started: boolean; layerSwitch: boolean }> {
  const started = await page.evaluate(() => {
    const form = document.querySelector('form') as (HTMLFormElement & Record<string, unknown>) | null;
    if (form === null) return false;
    const key = Object.keys(form).find((k) => k.startsWith('__reactProps$'));
    const props = key === undefined ? undefined : (form[key] as { onSubmit?: unknown } | undefined);
    return typeof props?.onSubmit === 'function';
  });
  const buttons = page.locator('button[aria-pressed]');
  let layerSwitch = false;
  if ((await buttons.count()) >= 2 && (await buttons.nth(1).getAttribute('aria-pressed')) === 'false') {
    await buttons.nth(1).click({ timeout: 5_000 }).catch(() => undefined);
    for (let i = 0; i < 20 && !layerSwitch; i += 1) {
      layerSwitch = (await buttons.nth(1).getAttribute('aria-pressed')) === 'true' && (await buttons.nth(0).getAttribute('aria-pressed')) === 'false';
      if (!layerSwitch) await page.waitForTimeout(100);
    }
  }
  return { started, layerSwitch };
}

export interface BrowserSmokeOptions {
  /** The pages that answer 200; default SMOKE_PAGES. */
  pages?: readonly string[];
  /** An address no page has (404); default SMOKE_UNKNOWN. */
  unknown?: string;
  /** The page whose React and layer buttons are checked; default `/`. */
  home?: string;
  /** Chrome stable (default) or the Chromium of Playwright. */
  channel?: 'chrome' | 'chromium';
  /** Milliseconds to wait after the network is quiet, for late messages; default 2,000. */
  settleMs?: number;
}

export interface BrowserSmokeResult {
  version: string;
  results: PageResult[];
  lines: string[];
  problems: string[];
}

async function visit(browser: Browser, origin: string, path: string, home: boolean, settleMs: number): Promise<PageResult> {
  const context: BrowserContext = await browser.newContext({ locale: 'de-DE', timezoneId: 'Europe/Berlin', viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const foreign: string[] = [];
  await context.route('**/*', async (route) => {
    const url = route.request().url();
    if (new URL(url).origin === origin) await route.continue();
    else {
      foreign.push(url.slice(0, 200));
      await route.abort('blockedbyclient');
    }
  });
  await context.addInitScript(() => {
    const w = window as unknown as { __wcCsp: string[] };
    w.__wcCsp = [];
    document.addEventListener('securitypolicyviolation', (e) => w.__wcCsp.push(`${e.effectiveDirective} ${e.blockedURI || 'inline'}`));
  });
  const page = await context.newPage();
  const messages: BrowserMessage[] = [];
  await listen(await context.newCDPSession(page), messages);
  const url = `${origin}${path}`;
  let status: number | null = null;
  try {
    const response = await page.goto(url, { waitUntil: 'load', timeout: 30_000 });
    status = response?.status() ?? null;
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
    await page.waitForTimeout(settleMs);
  } catch (error) {
    messages.push({ source: 'exception', level: 'error', text: `the page did not load: ${(error as Error).message.split('\n')[0]}` });
  }
  const react = home ? await reactOf(page).catch(() => ({ started: false, layerSwitch: false })) : undefined;
  if (home) await page.waitForTimeout(500);
  const violations = await page.evaluate(() => (window as unknown as { __wcCsp?: string[] }).__wcCsp ?? []).catch(() => []);
  await context.close();
  const pageUrl = new URL(url).href;
  return {
    path,
    status,
    violations,
    messages: messages.map((m) => ({ ...m, kind: classify(m, { url: pageUrl, status: status ?? 0 }) })),
    foreign,
    ...(react !== undefined ? { react } : {}),
  };
}

export async function browserSmoke(base: string, options: BrowserSmokeOptions = {}): Promise<BrowserSmokeResult> {
  const origin = new URL(base).origin;
  const pages = options.pages ?? SMOKE_PAGES;
  const unknown = options.unknown ?? SMOKE_UNKNOWN;
  const home = options.home ?? '/';
  const settleMs = options.settleMs ?? 2_000;
  const browser = await chromium.launch({ channel: options.channel ?? 'chrome', headless: true });
  const results: PageResult[] = [];
  const lines: string[] = [];
  const problems: string[] = [];
  try {
    for (const [path, expected] of [...pages.map((p) => [p, 200] as const), [unknown, 404] as const]) {
      const r = await visit(browser, origin, path, path === home, settleMs);
      results.push(r);
      const own = pageProblems(r, expected);
      if (own.length > 0) problems.push(`${path}: ${own.join('; ')}`);
      else {
        const extra = r.react !== undefined ? ', React started, the layer buttons switch' : '';
        const other = r.messages.filter((m) => m.kind === 'other').length;
        lines.push(`${path}: HTTP ${r.status}, 0 CSP violations, 0 errors, 0 Permissions-Policy warnings, 0 other hosts${extra}${other > 0 ? ` (${other} other messages)` : ''}`);
      }
    }
    return { version: browser.version(), results, lines, problems };
  } finally {
    await browser.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { values } = parseArgs({ options: { base: { type: 'string', default: PUBLIC_ORIGIN }, chromium: { type: 'boolean', default: false } }, strict: true });
  const base = values.base;
  if (!/^https?:\/\//.test(base)) {
    console.error('Usage: npm run smoke:browser [-- --base <origin>] [-- --chromium]');
    process.exit(2);
  }
  const channel = values.chromium ? 'chromium' : 'chrome';
  console.log(`Browser check of ${base} with ${channel === 'chrome' ? 'Chrome stable' : 'the Chromium of Playwright'} (no check of a site is started)`);
  const result = await browserSmoke(base, { channel });
  console.log(`Browser: ${result.version}`);
  for (const line of result.lines) console.log(`  ok  ${line}`);
  for (const problem of result.problems) console.log(`  !!  ${problem}`);
  for (const r of result.results) {
    const shown = r.messages.filter((m) => m.kind !== 'other' && m.kind !== 'expected');
    for (const m of shown.slice(0, 5)) console.log(`      ${r.path} ${m.kind}: ${m.text.slice(0, 200)}`);
    for (const v of r.violations.slice(0, 3)) console.log(`      ${r.path} violation: ${v}`);
  }
  console.log(result.problems.length === 0 ? `Passed: ${result.lines.length} pages.` : `Problems: ${result.problems.length} (passed ${result.lines.length}).`);
  process.exit(result.problems.length === 0 ? 0 : 1);
}
