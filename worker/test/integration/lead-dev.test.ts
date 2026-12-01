import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chromium, type Browser } from 'playwright';
import { minObserveMsOf } from '@website-check/scanner';
import { fetchAltchaPayload } from '@website-check/scanner/altcha-client';
import { startDevSite, type DevSite } from '../../../web/scripts/dev-local.ts';

/**
 * Session C5, the merge condition of the brief of stage C: end to end on local `wrangler dev` (no Cloudflare account), the
 * lead form → a row in D1 → the notification call, to the fake Bot API of web/scripts/dev-local.ts (nothing leaves this
 * computer). A real scan of a fixture site first, so the form opens from its report (`/anfrage?bericht=<id>`, the website
 * filled in from it), as a visitor gets there; then `npm run leads -- --local` reads the lead back; and a replayed ALTCHA
 * solution of a lead is refused.
 */

const ROOT = resolve(import.meta.dirname, '..', '..', '..');
let site: DevSite;
let browser: Browser;

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const port = (server.address() as { port: number }).port;
  await new Promise<void>((done) => server.close(() => done()));
  return port;
}

async function json(path: string, body?: unknown): Promise<{ status: number; body: Record<string, unknown> }> {
  const response = await fetch(`${site.origin}${path}`, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

beforeAll(async () => {
  site = await startDevSite({ port: await freePort(), fixturePorts: [0, 0, 0], parallel: 1, build: true, minObserveMs: minObserveMsOf(process.env['WC_MIN_OBSERVE_MS']), altcha: 'easy', telegramPort: 0 });
  browser = await chromium.launch();
}, 240_000);

afterAll(async () => {
  await browser?.close();
  await site?.stop();
});

describe('the lead form end to end on local wrangler dev (session C5)', () => {
  it('report → form → row in D1 → one notification with only the number and the time → npm run leads', async () => {
    // A report of a fixture site, as the visitor has it.
    const started = await json('/api/scans', { url: `${site.fixtures.plain.origin}/`, altcha: await fetchAltchaPayload(site.origin) });
    expect(started.status).toBe(202);
    const id = String(started.body.id);
    const until = Date.now() + 60_000;
    let status = '';
    while (Date.now() < until && status !== 'done') {
      status = String((await json(`/api/scans/${id}`)).body.status);
      if (status !== 'done') await new Promise((r) => setTimeout(r, 500));
    }
    expect(status).toBe('done');
    const displayHost = String((await json(`/api/scans/${id}`)).body.displayHost);

    const page = await browser.newPage();
    const requests: string[] = [];
    page.on('request', (r) => requests.push(r.url()));
    const consoleErrors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    await page.goto(`${site.origin}/anfrage?bericht=${id}`);
    // The website comes from the report; the row of the report is there.
    await page.waitForFunction((want) => (globalThis as unknown as { document: { querySelector(s: string): { value: string } | null } }).document.querySelector('#anfrage-website')?.value === want, displayHost, { timeout: 15_000 });
    await expect(page.getByText('Der Link zu Ihrem Bericht wird mitgeschickt.').count()).resolves.toBe(1);

    // An empty form is refused in the browser, nothing is sent.
    await page.getByRole('button', { name: 'Anfrage senden' }).click();
    await page.getByText('Bitte geben Sie Ihren Namen an.', { exact: false }).waitFor({ timeout: 5_000 });
    expect(site.telegram.messages).toHaveLength(0);

    await page.getByLabel('Name').fill('Erika Beispiel');
    await page.getByLabel('E-Mail').fill('erika@beispiel.example');
    await page.getByLabel('Nachricht').fill('Bitte binden Sie die Schriften lokal ein.\nDanke!');
    await page.getByRole('button', { name: 'Anfrage senden' }).click();
    await page.getByRole('heading', { name: 'Danke, Ihre Anfrage ist angekommen.' }).waitFor({ timeout: 30_000 });
    await expect(page.getByRole('link', { name: 'Zurück zum Bericht' }).getAttribute('href')).resolves.toBe(`/bericht?id=${id}`);

    // The notification: one message, to the chat of the secret, only "Neue Anfrage #1" and the time.
    expect(site.telegram.messages).toHaveLength(1);
    const message = site.telegram.messages[0]!;
    expect(message.path).toBe(`/bot${site.telegram.token}/sendMessage`);
    expect(Object.keys(message.body as object).sort()).toEqual(['chat_id', 'text']);
    expect((message.body as { chat_id: string }).chat_id).toBe(site.telegram.chatId);
    expect((message.body as { text: string }).text).toMatch(/^Neue Anfrage #1\n\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2}$/);
    for (const value of ['Erika', 'erika@', 'Schriften', displayHost, id]) expect(JSON.stringify(message.body)).not.toContain(value);

    // The page made no request to another host, and the console stayed free of errors (CSP included).
    expect(requests.filter((u) => new URL(u).origin !== site.origin)).toEqual([]);
    expect(consoleErrors).toEqual([]);
    await page.close();

    // The row in D1, read back as Fedor reads it; wrangler's own debug log of that command must not keep the lead
    // (review of C5: it holds the JSON of the rows; npm run leads gives it a folder of its own run and deletes it).
    const since = Date.now() - 1000;
    const leads = spawnSync(process.execPath, [resolve(ROOT, 'scanner/src/local/leads.ts'), '--local', site.persist], { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
    expect(leads.status, leads.stderr).toBe(0);
    expect(leads.stdout).toContain('Lead #1, ');
    expect(leads.stdout).toContain('  Name:     Erika Beispiel\n  E-mail:   erika@beispiel.example\n');
    expect(leads.stdout).toContain(`  Website:  ${displayHost}\n`);
    expect(leads.stdout).toContain(`  Report:   https://website-check.devbyfedor-dev.workers.dev/bericht?id=${id}\n`);
    expect(leads.stdout).toContain('  Message:\n    Bitte binden Sie die Schriften lokal ein.\n    Danke!\n');
    expect(leads.stdout).toContain('1 new lead (read only, nothing changed).');
    const logDirs = [process.env['WRANGLER_LOG_PATH'], process.env['APPDATA'] && join(process.env['APPDATA'], 'xdg.config', '.wrangler', 'logs'), process.env['XDG_CONFIG_HOME'] && join(process.env['XDG_CONFIG_HOME'], '.wrangler', 'logs'), join(homedir(), '.wrangler', 'logs')].filter((d): d is string => typeof d === 'string' && existsSync(d));
    const newLogs = logDirs.flatMap((d) => readdirSync(d).map((f) => join(d, f))).filter((f) => f.endsWith('.log') && statSync(f).mtimeMs >= since);
    expect(newLogs.filter((f) => readFileSync(f, 'utf8').includes('Erika Beispiel'))).toEqual([]);
  });

  it('a replayed ALTCHA solution of a lead is refused (403) and stores nothing', async () => {
    const altcha = await fetchAltchaPayload(site.origin);
    const lead = { name: 'Max Muster', email: 'max@beispiel.example', website: '', message: 'Hallo', report: null, altcha };
    expect(await json('/api/leads', lead)).toEqual({ status: 201, body: { ok: true } });
    expect(await json('/api/leads', lead)).toEqual({ status: 403, body: { error: 'verification-failed' } });
    expect(site.telegram.messages.map((m) => (m.body as { text: string }).text.split('\n')[0])).toEqual(['Neue Anfrage #1', 'Neue Anfrage #2']);
  });
});
