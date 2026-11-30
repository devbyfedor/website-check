// Session C3: how long the browser needs for the ALTCHA challenge of a start (brief of stage C, C3: 0.3 to 1.5 s on the
// laptop with the CPU throttled 4× in Chrome, a slow phone; the median of 10 runs). The production build of web/ with
// its headers (the CSP of production), the real form of the home page and its web workers; the API is answered here:
// `GET /api/challenge` with a challenge of the production settings (altcha-lib 2.8.0, as the queue object makes it, with
// a random key of this run), `POST /api/scans` checks the solution with the library and answers 429, so the page stays.
// The time of a run is from the answer of the challenge to the start that carries the solution: the workers' start and
// the search, as the visitor waits for it.
//
// Chrome's CPU throttling (`Emulation.setCPUThrottlingRate`) slows the page, not its web workers: Chromium 159 answers a
// worker "Operation is only supported for pages, not workers" (checked in C3), and the search runs in workers. So the
// slow phone is the page throttled 4× plus 4× the work of the workers: the measured challenge has 4 times the PBKDF2
// iterations per counter of production (a CPU-bound search takes 4 times as long on a CPU 4 times as slow). The runs
// with the production work and only the page throttled are printed too (the brief's words taken literally).
//
//   node web/scripts/altcha-timing.ts [--no-build] [--runs 10] [--rate 4] [--work 4] [--compare]
//   --compare also runs the production work without any throttling
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Browser } from 'playwright';
import { verifySolution } from 'altcha-lib';
import { deriveKey } from 'altcha-lib/algorithms/web/pbkdf2';
import { encodeAltchaPayload, parseAltchaPayload } from '../../worker/src/api/altcha-payload.ts';
import { ALTCHA_SETTINGS, newAltchaChallenge } from '../../worker/src/queue/altcha.ts';
import { CONSOLE_LOG, printConsoleLog, ROOT, routeHosts, settle, startCheckServer } from './browser-setup.ts';

const args = process.argv.slice(2);
const value = (name: string, fallback: number): number => {
  const i = args.indexOf(name);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};
const RUNS = value('--runs', 10);
const RATE = value('--rate', 4);
const WORK = value('--work', 4);
const KEY = randomBytes(32).toString('hex');

if (!args.includes('--no-build')) {
  // Session C4: the draft build (the production build that only lists the placeholders of the owner file).
  const build = spawnSync('npm run build:web:draft', { cwd: ROOT, stdio: 'inherit', shell: true });
  if (build.status !== 0) process.exit(1);
}

interface Run {
  rate: number;
  /** The PBKDF2 iterations per counter as a multiple of production. */
  work: number;
  ms: number;
  counter: number;
  verified: boolean;
  pending: string;
}

async function once(browser: Browser, origin: string, rate: number, work: number): Promise<Run> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', timezoneId: 'Europe/Berlin' });
  await routeHosts(context, origin, 'none');
  let answeredAt = 0;
  let counter = -1;
  let verified = false;
  let ms = -1;
  let done: () => void = () => undefined;
  const started = new Promise<void>((resolve) => {
    done = resolve;
  });
  await context.route(/\/api\/challenge$/, async (route) => {
    const challenge = await newAltchaChallenge(KEY, Date.now(), { ...ALTCHA_SETTINGS, cost: ALTCHA_SETTINGS.cost * work });
    answeredAt = performance.now();
    await route.fulfill({ status: 200, contentType: 'application/json; charset=utf-8', body: JSON.stringify(challenge) });
  });
  await context.route(/\/api\/scans$/, async (route) => {
    ms = performance.now() - answeredAt;
    const body = route.request().postDataJSON() as { altcha?: string };
    const payload = parseAltchaPayload(body.altcha);
    if (payload !== null) {
      counter = payload.solution.counter;
      const result = await verifySolution({ challenge: payload.challenge, solution: payload.solution, deriveKey, hmacSignatureSecret: `altcha-challenge|${KEY}`, hmacKeySignatureSecret: `altcha-key|${KEY}` });
      verified = result.verified && encodeAltchaPayload(payload.challenge, payload.solution) === body.altcha;
    }
    await route.fulfill({ status: 429, contentType: 'application/json; charset=utf-8', headers: { 'retry-after': '600' }, body: '{"error":"rate-limited","limit":"starts","retryAfterSeconds":600}' });
    done();
  });
  const page = await context.newPage();
  await page.goto(`${origin}/`);
  await settle(page);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await page.fill('#objekt', 'kaffee-beispiel.de');
  await page.click('button[type="submit"]');
  const pending = await page.locator('#objekt-status').textContent({ timeout: 5_000 });
  await Promise.race([started, new Promise((_, fail) => setTimeout(() => fail(new Error('no start within 60 s')), 60_000))]);
  await context.close();
  return { rate, work, ms: Math.round(ms), counter, verified, pending: pending ?? '' };
}

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? (s[m] ?? 0) : Math.round(((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2);
};

const server = await startCheckServer();
const browser = await chromium.launch({ channel: 'chromium', headless: true });
const runs: Run[] = [];
try {
  const cores = await (async () => {
    const page = await browser.newPage();
    const n = await page.evaluate(() => navigator.hardwareConcurrency);
    await page.close();
    return n;
  })();
  console.log(`ALTCHA: ${ALTCHA_SETTINGS.algorithm}, ${ALTCHA_SETTINGS.cost} iterations, counter ${ALTCHA_SETTINGS.counterMin} to ${ALTCHA_SETTINGS.counterMax}; the browser reports ${cores} cores (the page uses at most 4 workers).`);
  const modes = [{ rate: RATE, work: WORK }, ...(WORK !== 1 ? [{ rate: RATE, work: 1 }] : []), ...(args.includes('--compare') ? [{ rate: 1, work: 1 }] : [])];
  for (const { rate, work } of modes) {
    const name = `page ${rate}×, work ${work}× (${ALTCHA_SETTINGS.cost * work} iterations)`;
    for (let i = 1; i <= RUNS; i += 1) {
      const run = await once(browser, server.origin, rate, work);
      runs.push(run);
      console.log(`  ${name}, run ${i}: ${run.ms} ms, counter ${run.counter}, solution ${run.verified ? 'valid' : 'NOT VALID'}, status "${run.pending}"`);
    }
    const these = runs.filter((r) => r.rate === rate && r.work === work).map((r) => r.ms);
    console.log(`${name}: median ${median(these)} ms, min ${Math.min(...these)}, max ${Math.max(...these)} (${these.length} runs)`);
  }
} finally {
  await browser.close();
  await server.close();
}
const csp = printConsoleLog();
const dir = join(ROOT, 'local', 'altcha-timing');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'runs.json'), `${JSON.stringify({ settings: ALTCHA_SETTINGS, runs, consoleErrors: CONSOLE_LOG.errors, csp: CONSOLE_LOG.csp }, null, 2)}\n`);
const bad = runs.filter((r) => !r.verified || r.pending !== 'Prüfung wird gestartet.').length;
if (bad > 0 || csp > 0) {
  console.log(`${bad} runs without a valid solution or the pending line, ${csp} CSP violations`);
  process.exit(1);
}
