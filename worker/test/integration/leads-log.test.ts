import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';

/**
 * Session C7 (Fedor): `npm run leads` leaves no data of a lead in the logs of wrangler. wrangler writes a debug log of
 * every command with the JSON of the rows, by default into the user's profile, where it stays; the command gives it a
 * folder of its own run and deletes it at the end (review of C5). The test puts an invented lead into a local D1, runs
 * the npm script against it and then reads every log file wrangler may have written since: none holds the lead. The
 * control runs the same SELECT with a log folder of the test's own: wrangler's log there does hold the lead, so the
 * check would see a log that keeps it.
 */

const ROOT = resolve(import.meta.dirname, '..', '..', '..');
const WRANGLER = resolve(ROOT, 'node_modules/wrangler/bin/wrangler.js');
const CONFIG = 'worker/wrangler.jsonc';
const OWN = 'wc-c7-leads-log-';

const made: string[] = [];
function folder(): string {
  const dir = mkdtempSync(join(tmpdir(), OWN));
  made.push(dir);
  return dir;
}

afterAll(() => {
  for (const dir of made) rmSync(dir, { recursive: true, force: true });
});

function wrangler(args: string[], logs: string): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [WRANGLER, ...args], { cwd: ROOT, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: logs }, encoding: 'utf8', input: '', timeout: 120_000 });
}

/** Every file below a folder (or the file itself), changed since a moment. */
function filesSince(path: string, since: number): string[] {
  if (!existsSync(path)) return [];
  const stat = statSync(path);
  if (stat.isFile()) return stat.mtimeMs >= since ? [path] : [];
  return readdirSync(path).flatMap((name) => filesSince(join(path, name), since));
}

/** The folders where wrangler writes its logs when nothing else is said (Windows, Linux and macOS), and the one of the environment. */
function defaultLogPlaces(): string[] {
  const env = process.env;
  return [
    env['WRANGLER_LOG_PATH'],
    env['APPDATA'] && join(env['APPDATA'], 'xdg.config', '.wrangler', 'logs'),
    env['XDG_CONFIG_HOME'] && join(env['XDG_CONFIG_HOME'], '.wrangler', 'logs'),
    join(homedir(), '.config', '.wrangler', 'logs'),
    join(homedir(), 'Library', 'Preferences', '.wrangler', 'logs'),
    join(homedir(), '.wrangler', 'logs'),
  ].filter((p): p is string => typeof p === 'string' && p !== '');
}

/** The folders of the runs of `npm run leads` that are still there. */
function runFolders(): string[] {
  return readdirSync(tmpdir()).filter((name) => name.startsWith('wc-leads-'));
}

describe('npm run leads and the logs of wrangler (session C7)', () => {
  it('reads the lead and leaves it in no log of wrangler; the same SELECT with a log folder keeps it there', () => {
    const script = (JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts['leads'];
    expect(script).toBe('node scanner/src/local/leads.ts');

    // An invented lead in a fresh local database; the setup logs to a folder of the test's own (its SQL holds the lead).
    const tag = randomBytes(6).toString('hex');
    const lead = { name: `Logprobe ${tag}`, email: `probe.${tag}@beispiel.example`, message: `Nachricht ${tag}` };
    const persist = folder();
    const setupLogs = folder();
    const migrated = wrangler(['d1', 'migrations', 'apply', 'website-check', '--local', '-c', CONFIG, '--persist-to', persist], setupLogs);
    expect(migrated.status, migrated.stderr).toBe(0);
    const insert = `INSERT INTO leads (created_at, scan_id, name, email, website, message) VALUES (${Date.now()}, NULL, '${lead.name}', '${lead.email}', '', '${lead.message}')`;
    const inserted = wrangler(['d1', 'execute', 'website-check', '-c', CONFIG, '--local', '--persist-to', persist, '--json', '--command', insert], setupLogs);
    expect(inserted.status, inserted.stderr).toBe(0);

    // The npm script, as Fedor runs it (`npm run leads -- --local <folder>`).
    const before = runFolders();
    const since = Date.now() - 2000;
    const leads = spawnSync(process.execPath, [resolve(ROOT, 'scanner/src/local/leads.ts'), '--local', persist], { cwd: ROOT, encoding: 'utf8', input: '', timeout: 120_000 });
    expect(leads.status, leads.stderr).toBe(0);
    expect(leads.stdout).toContain(`  Name:     ${lead.name}\n  E-mail:   ${lead.email}\n`);
    expect(leads.stdout).toContain(`    ${lead.message}\n`);

    // No log wrangler may have written since holds anything of the lead, and the folder of the run is gone.
    const written = defaultLogPlaces().flatMap((place) => filesSince(place, since));
    const keeping = written.filter((file) => {
      const text = readFileSync(file, 'utf8');
      return [lead.name, lead.email, lead.message, tag].some((value) => text.includes(value));
    });
    expect(keeping).toEqual([]);
    expect(runFolders().filter((name) => !before.includes(name))).toEqual([]);

    // The control: the same SELECT through wrangler with a log folder of the test's own keeps the rows in its log.
    const controlLogs = folder();
    const control = wrangler(['d1', 'execute', 'website-check', '-c', CONFIG, '--local', '--persist-to', persist, '--json', '--command', 'SELECT id, name, email, message FROM leads'], controlLogs);
    expect(control.status, control.stderr).toBe(0);
    const controlFiles = filesSince(controlLogs, 0);
    expect(controlFiles.length).toBeGreaterThan(0);
    expect(controlFiles.some((file) => readFileSync(file, 'utf8').includes(lead.email))).toBe(true);
  });
});
