// The site with its API on this computer (session B2 part 2): the production build of web/ served by the API Worker
// (Workers Static Assets), the scan Worker with the queue object, both on plain `wrangler dev` (local workerd, a fresh
// local D1, the local Chrome of wrangler's Browser Run emulation; no Cloudflare account, no browser minutes), and
// three fixture sites of an invented business to check. Only these fixture origins pass the address rules (the dev
// switch, which the API refuses on any host but 127.0.0.1 and localhost).
//
//   npm run dev:local                      builds web/, then http://127.0.0.1:8787/
//   node web/scripts/dev-local.ts --no-build [--port 8787]
//
// Fixture sites (enter them in the form of the home page):
//   http://localhost:8791/   an ordinary homepage with an Impressum (a few findings)
//   http://localhost:8792/   the same, but one image answers only after 8 s: the scan runs about 10 s
//   http://localhost:8793/   the same as the first; start it while the second runs to see the queue and cancel it
// The queue runs one scan at a time here, so the third waits behind the second.
//
// Session C5: the lead form (/anfrage) sends its notification to a fake of the Telegram Bot API on this computer
// (http://127.0.0.1:8794, the dev switch only), never to Telegram, also when worker/.dev.vars holds Fedor's real bot: the
// fake's token and chat id are random for each start. The command line prints each message the fake receives.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { holdBadPorts } from '@website-check/scanner/ports';

const ROOT = resolve(import.meta.dirname, '../..');
const WRANGLER = resolve(ROOT, 'node_modules/wrangler/bin/wrangler.js');
const API_CONFIG = 'worker/wrangler.jsonc';
const SCANNER_CONFIG = 'worker/wrangler.scanner.jsonc';

export type FixtureKind = 'plain' | 'slow' | 'queued';

export interface FixtureSite {
  kind: FixtureKind;
  origin: string;
  /** Requests per path, counted by this server. */
  hits: Map<string, number>;
}

/** Session C5: what the fake of the Telegram Bot API received (the lead notifications of local `wrangler dev`). */
export interface FakeTelegram {
  origin: string;
  /** The token and chat id the API Worker got (random for each start; never Fedor's). */
  token: string;
  chatId: string;
  messages: { path: string; body: unknown }[];
}

export interface DevSite {
  origin: string;
  fixtures: Record<FixtureKind, FixtureSite>;
  /** Session C5: the fake Bot API of the lead notifications. */
  telegram: FakeTelegram;
  /** Session C5: the folder of the local D1 (`--persist-to`), for `npm run leads -- --local <folder>` while the site runs. */
  persist: string;
  stop(): Promise<void>;
}

export interface DevOptions {
  port?: number;
  fixturePorts?: [number, number, number];
  /** Scans at the same time (default 1, so a second scan waits in the queue). */
  parallel?: number;
  build?: boolean;
  /** Print wrangler's output (the command line does, the test does not). */
  echo?: boolean;
  /**
   * Session B5 part 2: the site's own origin passes the address rules too (`http://localhost:<port>`), so that our
   * scanner can check our own site (web/scripts/self-scan.ts). Local only, like the fixture origins.
   */
  self?: boolean;
  /** Session C3: the lower bound of the observation of the queue object (3 s); the integration tests set 0. */
  minObserveMs?: number;
  /** Session C3: "easy" gives the ALTCHA challenges of the integration tests (one iteration, a few counters); default production. */
  altcha?: 'easy';
  /** Session C5: the port of the fake Telegram Bot API (default 8794; 0 for any free one). */
  telegramPort?: number;
  /** Session C5: the fake Bot API answers every message with this HTTP status (default 200), to try a failed notification. */
  telegramStatus?: number;
}

/** Session C5: a fake of the Telegram Bot API that records every request and answers as the real one does. */
async function startFakeTelegram(port: number, status: number, echo: boolean): Promise<{ telegram: FakeTelegram; server: Server }> {
  const telegram: FakeTelegram = {
    origin: '',
    token: `${100_000_000 + (randomBytes(4).readUInt32BE(0) % 900_000_000)}:${randomBytes(27).toString('base64url')}`,
    chatId: String(1_000_000 + (randomBytes(4).readUInt32BE(0) % 9_000_000)),
    messages: [],
  };
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      let body: unknown = null;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        body = null;
      }
      telegram.messages.push({ path: req.url ?? '', body });
      if (echo) console.log(`Telegram (fake, nothing leaves this computer): ${JSON.stringify((body as { text?: unknown } | null)?.text ?? null)}`);
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(status === 200 ? { ok: true, result: { message_id: telegram.messages.length } } : { ok: false, error_code: status, description: 'fake' }));
    });
  });
  await new Promise<void>((done, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', () => done());
  });
  telegram.origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return { telegram, server };
}

const page = (title: string, body: string): string =>
  `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head><body>${body}</body></html>`;

/** The pages of the invented business; `slow` keeps one image open for 8 s, so the scan takes about 10 s. */
function handle(kind: FixtureKind, port: number, hits: Map<string, number>, req: IncomingMessage, res: ServerResponse): void {
  const path = (req.url ?? '/').split('?')[0] ?? '/';
  hits.set(path, (hits.get(path) ?? 0) + 1);
  const html = (body: string, title = 'Muster Werkstatt'): void => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(page(title, body));
  };
  if (path === '/') {
    const slow = kind === 'slow' ? '<img src="/langsam.svg" alt="Werkstattfoto" width="40" height="40">' : '';
    html(
      `<header><h1>Muster Werkstatt</h1><p>Reparaturen aller Art in Musterhausen.</p></header>
<main><p style="color:#9a9a9a;background:#ffffff">Termine nach Vereinbarung.</p>
<img src="/werkstatt.svg" width="40" height="40">
<img src="http://127.0.0.1:${port}/zaehler.svg" alt="" width="1" height="1">${slow}
<a href="/angebot"></a></main>
<footer><a href="/impressum">Impressum</a> <a href="/datenschutz">Datenschutz</a></footer>`,
    );
  } else if (path === '/impressum') {
    html('<main><h1>Impressum</h1><p>Muster Werkstatt GmbH<br>Musterweg 12<br>87654 Musterhausen</p><p>E-Mail: kontakt [at] muster-werkstatt.example</p><p>Handelsregister: HRB 12345, Amtsgericht Beispielburg</p><p>USt-IdNr.: DE123456789</p></main>', 'Impressum');
  } else if (path === '/datenschutz') {
    html('<main><h1>Datenschutzerklärung</h1><p>Beispieltext.</p></main>', 'Datenschutz');
  } else if (path === '/trace') {
    // Stand-in for Cloudflare's trace page (DEV_TRACE_URL), read once per browser.
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('fl=dev\nloc=XX\ncolo=DEV\n');
  } else if (path.endsWith('.svg')) {
    const send = (): void => {
      res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' });
      res.end('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#cccccc"/></svg>');
    };
    if (path === '/langsam.svg') setTimeout(send, 8_000);
    else send();
  } else {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('nicht gefunden');
  }
}

async function startFixture(kind: FixtureKind, port: number): Promise<{ site: FixtureSite; server: Server }> {
  const hits = new Map<string, number>();
  let actual = port;
  const server = createServer((req, res) => handle(kind, actual, hits, req, res));
  await new Promise<void>((done, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', () => {
      actual = (server.address() as { port: number }).port;
      done();
    });
  });
  return { site: { kind, origin: `http://localhost:${actual}`, hits }, server };
}

function run(args: string[]): void {
  const result = spawnSync(process.execPath, [WRANGLER, ...args], { cwd: ROOT, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, encoding: 'utf8', input: '', timeout: 180_000 });
  if (result.status !== 0) throw new Error(`wrangler ${args.slice(0, 3).join(' ')} failed:\n${result.stdout}${result.stderr}`);
}

export async function startDevSite(options: DevOptions = {}): Promise<DevSite> {
  const port = options.port ?? 8787;
  if (options.build ?? true) {
    // Session C4: the draft build (the production build that only lists the placeholders of the owner file).
    const build = spawnSync('npm run build:web:draft', { cwd: ROOT, stdio: options.echo ? 'inherit' : 'pipe', shell: true, encoding: 'utf8' });
    if (build.status !== 0) throw new Error(`npm run build:web:draft failed:\n${build.stdout ?? ''}${build.stderr ?? ''}`);
  }
  // Session C0 part 2: while the site runs, the operating system gives no port that Chrome and the fetch of Node refuse
  // to the fixture sites, to wrangler and its local runtime (workerd, Miniflare) or to anything else that asks for port 0
  // (scanner/src/local/ports.ts).
  const hold = await holdBadPorts();
  const ports = options.fixturePorts ?? [8791, 8792, 8793];
  const started = await Promise.all((['plain', 'slow', 'queued'] as const).map((kind, i) => startFixture(kind, ports[i]!)));
  const fixtures = Object.fromEntries(started.map((s) => [s.site.kind, s.site])) as Record<FixtureKind, FixtureSite>;
  const fake = await startFakeTelegram(options.telegramPort ?? 8794, options.telegramStatus ?? 200, options.echo ?? false);
  const origins = [...started.map((s) => s.site.origin), ...(options.self ? [`http://localhost:${port}`] : [])].join(',');

  // A fresh local database each time: the cache, the rate limit and the queue start empty.
  const persist = mkdtempSync(join(tmpdir(), 'wc-dev-'));
  run(['d1', 'migrations', 'apply', 'website-check', '--local', '-c', API_CONFIG, '--persist-to', persist]);

  // With several `-c` configs `--var` reaches only the first Worker: the scan Worker gets its variables from a
  // git-ignored copy of its config. The secrets of the rate limit and of ALTCHA are random for each start and never printed.
  const copy = `worker/wrangler.scanner.dev-${process.pid}.local.jsonc`;
  const vars = {
    DEV_MODE: '1',
    DEV_ORIGINS: origins,
    DEV_TRACE_URL: `${fixtures.plain.origin}/trace`,
    RATE_LIMIT_SECRET: randomBytes(32).toString('hex'),
    // Session C3: the key of the ALTCHA challenges, random for each start and never printed (as the secret above).
    ALTCHA_HMAC_KEY: randomBytes(32).toString('hex'),
    ...(options.altcha === 'easy' ? { DEV_ALTCHA: 'easy' } : {}),
    QUEUE_MAX_PARALLEL: String(options.parallel ?? 1),
    ...(options.minObserveMs !== undefined ? { DEV_MIN_OBSERVE_MS: String(options.minObserveMs) } : {}),
  };
  const text = readFileSync(resolve(ROOT, SCANNER_CONFIG), 'utf8');
  writeFileSync(resolve(ROOT, copy), text.replace(/\}\s*$/, `,\n  "vars": ${JSON.stringify(vars)}\n}\n`));

  // Session C5: the API Worker notifies the fake Bot API with a random token and chat id (the values of worker/.dev.vars
  // never reach it here: DEV_TELEGRAM_URL sends every notification to the fake).
  const telegramVars = ['--var', `TELEGRAM_BOT_TOKEN:${fake.telegram.token}`, '--var', `TELEGRAM_CHAT_ID:${fake.telegram.chatId}`, '--var', `DEV_TELEGRAM_URL:${fake.telegram.origin}`];
  const args = [WRANGLER, 'dev', '-c', API_CONFIG, '-c', copy, '--ip', '127.0.0.1', '--port', String(port), '--local', '--persist-to', persist, '--var', 'DEV_MODE:1', '--var', `DEV_ORIGINS:${origins}`, ...telegramVars];
  const child: ChildProcess = spawn(process.execPath, args, { cwd: ROOT, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  const origin = `http://127.0.0.1:${port}`;

  const stop = async (): Promise<void> => {
    if (child.pid !== undefined && child.exitCode === null) {
      // wrangler starts workerd as a child process; end the whole tree.
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      else child.kill('SIGTERM');
    }
    await Promise.all([...started.map((s) => s.server), fake.server].map((server) => new Promise<void>((done) => server.close(() => done()))));
    await hold.release();
    rmSync(resolve(ROOT, copy), { force: true });
    // workerd may hold the database files a moment after it ended (Windows): try again, then leave the temp folder.
    for (let attempt = 0; attempt < 10; attempt += 1) {
      try {
        rmSync(persist, { recursive: true, force: true });
        break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  };

  try {
    await new Promise<void>((done, fail) => {
      const timer = setTimeout(() => fail(new Error(`wrangler dev did not start:\n${output.slice(-2000)}`)), 120_000);
      const onData = (chunk: Buffer): void => {
        const piece = chunk.toString();
        output += piece;
        if (options.echo) process.stdout.write(piece);
        if (output.includes(`Ready on ${origin}`)) {
          clearTimeout(timer);
          done();
        }
      };
      child.stdout?.on('data', onData);
      child.stderr?.on('data', onData);
      child.on('exit', (code) => {
        clearTimeout(timer);
        fail(new Error(`wrangler dev exited with ${code}:\n${output.slice(-2000)}`));
      });
    });
  } catch (error) {
    await stop();
    throw error;
  }
  return { origin, fixtures, telegram: fake.telegram, persist, stop };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const portArg = process.argv.indexOf('--port');
  const site = await startDevSite({ build: !process.argv.includes('--no-build'), echo: false, ...(portArg >= 0 ? { port: Number(process.argv[portArg + 1]) } : {}) });
  // Session C5: print what the fake Bot API receives (the notification of a lead sent through /anfrage).
  let shown = 0;
  setInterval(() => {
    for (; shown < site.telegram.messages.length; shown += 1) console.log(`Telegram (fake, nothing leaves this computer): ${JSON.stringify((site.telegram.messages[shown]?.body as { text?: unknown } | null)?.text ?? null)}`);
  }, 500).unref();
  console.log(`\nWebsite-Check DE on this computer: ${site.origin}/   (stop with Ctrl+C)`);
  console.log('Fixture sites to enter in the form:');
  console.log(`  ${site.fixtures.plain.origin}/   an ordinary homepage with an Impressum`);
  console.log(`  ${site.fixtures.slow.origin}/   the same, scan takes about 10 s`);
  console.log(`  ${site.fixtures.queued.origin}/   start it while the second runs: it waits in the queue and can be cancelled`);
  console.log(`The lead form: ${site.origin}/anfrage (from a report: its button "Hilfe bei der Umsetzung anfragen").`);
  console.log(`Its leads, while this runs: npm run leads -- --local "${site.persist}"`);
  const end = (): void => {
    void site.stop().then(() => process.exit(0));
  };
  process.on('SIGINT', end);
  process.on('SIGTERM', end);
}
