// Session C5 (Fedor's decision of 30.11.2026): `npm run leads` reads the new leads of the lead form from the D1 database on
// Cloudflare through wrangler and prints them as plain text. It only reads (one SELECT): nothing is changed, marked or
// deleted. The notification in Telegram says only "Neue Anfrage #<number>" and the time; this command shows the lead.
//
//   npm run leads                              the leads with the status "new" in the remote database (needs Fedor's
//                                              `npx wrangler login` and the real database id in worker/wrangler.jsonc)
//   npm run leads -- --from 12                 only the leads from number 12 on
//   npm run leads -- --local <folder>          a local database instead (the --persist-to folder of wrangler dev)
//
// wrangler writes a debug log of every command, with the JSON of the rows, to its own folder (WRANGLER_LOG_PATH, by default
// in the user's profile, kept there): this command gives it a folder of its own run and deletes it at the end, so no lead
// stays on this computer beyond what the terminal shows (review of C5).
//
// What a visitor wrote is printed as text only: control characters, the marks that turn the direction of text and
// broken UTF-16 are taken out first (the API refuses them already), so a lead cannot change what the terminal shows.
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { FORBIDDEN_IN_LEAD } from '../lead.ts';

const ROOT = resolve(import.meta.dirname, '..', '..', '..');
const WRANGLER = resolve(ROOT, 'node_modules/wrangler/bin/wrangler.js');
/** The public address of the site (Fedor's decision of 30.11.2026), for the link of a report. */
export const SITE_ORIGIN = 'https://website-check.devbyfedor-dev.workers.dev';

export interface LeadRow {
  id: number;
  created_at: number;
  scan_id: string | null;
  /** Null when the notification went out; else its fixed code ("refused", "network", "timeout", "not-configured"). */
  notice_error?: string | null;
  name: string;
  email: string;
  website: string;
  message: string;
}

/** The SELECT of the command: the new leads (from a number on), oldest first. Read only. */
export function leadsQuery(from: number): string {
  return `SELECT id, created_at, scan_id, notice_error, name, email, website, message FROM leads WHERE status = 'new' AND id >= ${Math.max(1, Math.floor(from))} ORDER BY id`;
}

const BROKEN = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;
const forbidden = new RegExp(FORBIDDEN_IN_LEAD.source, 'gu');

/** A value as it may reach a terminal: no control characters (a message keeps its line breaks), nothing broken. */
export function terminalText(value: unknown, multiline = false): string {
  const text = typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value);
  const clean = text.replace(BROKEN, '\ufffd').replace(/\r\n?/g, '\n').replace(forbidden, '');
  return multiline ? clean.replace(/\t/g, '  ') : clean.replace(/[\t\n]+/g, ' ');
}

const TIME = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** The leads as plain text, the newest last. */
export function formatLeads(rows: readonly LeadRow[]): string {
  if (rows.length === 0) return 'No new leads.';
  const blocks = rows.map((r) => {
    const lines = [
      `Lead #${Number(r.id)}, ${TIME.format(Number(r.created_at))} (Berlin)`,
      `  Name:     ${terminalText(r.name)}`,
      `  E-mail:   ${terminalText(r.email)}`,
      `  Website:  ${terminalText(r.website) || '(empty)'}`,
      ...(typeof r.scan_id === 'string' && /^[a-z2-7]{26}$/.test(r.scan_id) ? [`  Report:   ${SITE_ORIGIN}/bericht?id=${r.scan_id}`] : []),
      ...(typeof r.notice_error === 'string' && r.notice_error !== '' ? [`  Telegram: not sent (${terminalText(r.notice_error)})`] : []),
      '  Message:',
      ...terminalText(r.message, true)
        .split('\n')
        .map((line) => `    ${line}`),
    ];
    return lines.join('\n');
  });
  return `${blocks.join('\n\n')}\n\n${rows.length === 1 ? '1 new lead' : `${rows.length} new leads`} (read only, nothing changed).`;
}

/** The rows of the JSON wrangler prints for `d1 execute --json` (an array of results, the rows in `results`). */
export function rowsOf(stdout: string): LeadRow[] {
  const start = stdout.indexOf('[');
  if (start < 0) throw new Error('wrangler printed no JSON');
  const parsed = JSON.parse(stdout.slice(start)) as { results?: unknown }[];
  const rows = parsed.flatMap((r) => (Array.isArray(r.results) ? r.results : []));
  return rows.filter((r): r is LeadRow => typeof r === 'object' && r !== null && typeof (r as LeadRow).id === 'number');
}

/** The arguments of `wrangler d1 execute` for the database (`--remote`, or `--local --persist-to <folder>`). */
export function executeArgs(query: string, local: string | null): string[] {
  return ['d1', 'execute', 'website-check', '-c', 'worker/wrangler.jsonc', ...(local === null ? ['--remote'] : ['--local', '--persist-to', local]), '--json', '--command', query];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = (name: string): string | null => {
    const i = process.argv.indexOf(name);
    return i >= 0 ? (process.argv[i + 1] ?? null) : null;
  };
  const from = Number(arg('--from') ?? '1');
  const local = arg('--local');
  const logs = mkdtempSync(join(tmpdir(), 'wc-leads-'));
  let result: SpawnSyncReturns<string>;
  try {
    result = spawnSync(process.execPath, [WRANGLER, ...executeArgs(leadsQuery(Number.isFinite(from) ? from : 1), local === null ? null : resolve(local))], {
      cwd: ROOT,
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: logs },
      encoding: 'utf8',
      input: '',
      timeout: 120_000,
    });
  } finally {
    rmSync(logs, { recursive: true, force: true });
  }
  if (result.status !== 0) {
    // wrangler's own message, as text only (stderr: the rows would be on stdout).
    console.error(`wrangler d1 execute failed (exit ${result.status}).`);
    console.error(terminalText((result.stderr ?? '').slice(-1500), true));
    if (local === null) console.error('For the remote database: npx wrangler login, and the real database id in worker/wrangler.jsonc (runbook of C9).');
    process.exit(1);
  }
  console.log(formatLeads(rowsOf(result.stdout)));
}
