import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { SITE_ORIGIN } from '../../scanner/src/local/leads.ts';
import { cleanDatabaseId, LAB_FIXTURES, LAB_SCANNER_VARS, setDatabaseId, withDatabaseId } from '../scripts/d1-set-id.ts';
import { databaseIdOf, isDatabaseId, LAB, LAB_SOURCES, MIGRATIONS, parseJsonc, PLACEHOLDER_D1_ID, PRODUCTION, PUBLIC_ORIGIN, readConfig, SECRETS } from '../scripts/deploy-config.ts';
import { LOCAL_ONLY_MARKERS, runDeploy, type RunResult, type Step } from '../scripts/deploy.ts';
import { LEGAL_SOURCES, OWNER_FILE } from '../scripts/placeholder-gate.ts';

/**
 * Session C9, steps 3 and 4 of the session message: the production configuration of the two Workers, `npm run d1:set-id`
 * and `npm run deploy` (the strict build, the scan Worker, the API Worker, stopping at the first error). The deploy runs
 * here with a runner that records each command instead of running it; the placeholders are checked by the real gate.
 */

const ROOT = resolve(import.meta.dirname, '..', '..');
const ID = '3f2a9c4e-1b7d-4e8a-9c61-0d5e7f8a9b2c';
const temps: string[] = [];

afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function tempRoot(): string {
  const dir = mkdtempSync(join(tmpdir(), 'wc-deploy-test-'));
  temps.push(dir);
  return dir;
}

/** A copy of what the deploy reads before it runs anything: the owner file, the sources of the legal pages, the configs. */
function repoCopy(owner: unknown): string {
  const root = tempRoot();
  for (const source of [...LEGAL_SOURCES, ...Object.values(LAB_SOURCES), PRODUCTION.api.config, PRODUCTION.scanner.config, ...LAB_FIXTURES.map((f) => f.source)]) {
    const from = resolve(ROOT, source);
    if (!existsSync(from)) continue;
    mkdirSync(dirname(resolve(root, source)), { recursive: true });
    cpSync(from, resolve(root, source), { recursive: true });
  }
  writeFileSync(resolve(root, OWNER_FILE), `${JSON.stringify(owner, null, 2)}\n`);
  return root;
}

/** Invented values of the right form (no person's data). */
const FILLED_OWNER = {
  name: 'Erika Beispiel',
  street: 'Beispielweg 1',
  postalCode: '12345',
  city: 'Beispielstadt',
  email: 'kontakt@beispiel.example',
  phone: '',
  vatId: '',
  emailProvider: 'Beispiel Mail GmbH, Beispielstadt',
  supervisoryAuthority: { name: 'Beispielbehörde für Datenschutz', address: 'Behördenweg 2, 12345 Beispielstadt', website: 'https://behoerde.example' },
};

const SCANNER_SECRETS = JSON.stringify([{ name: 'ALTCHA_HMAC_KEY', type: 'secret_text' }, { name: 'RATE_LIMIT_SECRET', type: 'secret_text' }]);
const API_SECRETS = JSON.stringify([{ name: 'TELEGRAM_BOT_TOKEN', type: 'secret_text' }, { name: 'TELEGRAM_CHAT_ID', type: 'secret_text' }]);

/** Records every command; answers 0, and the secrets of each Worker to `secret list`, unless `answer` says otherwise. */
function recorder(answer: (step: Step) => RunResult | undefined = () => undefined) {
  const steps: Step[] = [];
  const lines: string[] = [];
  const run = async (step: Step): Promise<RunResult> => {
    steps.push(step);
    const given = answer(step);
    if (given !== undefined) return given;
    if (step.args[0] === 'secret' && step.args[1] === 'list') {
      const config = step.args[step.args.indexOf('-c') + 1];
      return { code: 0, stdout: config === PRODUCTION.scanner.config || config === LAB.scanner.config ? SCANNER_SECRETS : config === LAB.api.config ? JSON.stringify([{ name: 'LAB_TOKEN' }]) : API_SECRETS, stderr: '' };
    }
    return { code: 0, stdout: '', stderr: '' };
  };
  const commands = () => steps.map((s) => `${s.command} ${s.args.join(' ')}`);
  const deploys = () => steps.filter((s) => s.command === 'wrangler' && s.args[0] === 'deploy');
  return { steps, lines, run, log: (line: string) => lines.push(line), commands, deploys };
}

describe('the production configuration (C9, step 3)', () => {
  const api = readConfig(ROOT, PRODUCTION.api.config) as Record<string, any>;
  const scanner = readConfig(ROOT, PRODUCTION.scanner.config) as Record<string, any>;

  it('the scan Worker has no public address: workers_dev and preview_urls are off', () => {
    expect(scanner['name']).toBe(PRODUCTION.scanner.name);
    expect(scanner['workers_dev']).toBe(false);
    expect(scanner['preview_urls']).toBe(false);
    expect(scanner['routes'] ?? scanner['route']).toBeUndefined();
  });

  it('the API Worker has no preview addresses and serves the site on its workers.dev address, the address of Fedor’s decision', () => {
    expect(api['name']).toBe(PRODUCTION.api.name);
    expect(api['preview_urls']).toBe(false);
    expect(api['workers_dev']).toBe(true);
    expect(api['routes'] ?? api['route']).toBeUndefined();
    expect(PUBLIC_ORIGIN).toBe(`https://${api['name']}.devbyfedor-dev.workers.dev`);
    expect(SITE_ORIGIN).toBe(PUBLIC_ORIGIN);
  });

  it('both name the same D1 database through the binding DB, with the migrations of worker/migrations', () => {
    for (const config of [api, scanner]) {
      expect(config['d1_databases']).toHaveLength(1);
      expect(config['d1_databases'][0]).toMatchObject({ binding: 'DB', database_name: 'website-check', migrations_dir: 'migrations' });
    }
    const id = databaseIdOf(api);
    expect(databaseIdOf(scanner)).toBe(id);
    expect(id === PLACEHOLDER_D1_ID || isDatabaseId(id ?? '')).toBe(true);
  });

  it('the migrations are 0001 to 0006, numbered without a gap, in the order wrangler applies them', () => {
    const files = readdirSync(resolve(ROOT, 'worker/migrations')).filter((f) => f.endsWith('.sql')).sort();
    expect(files).toEqual([...MIGRATIONS]);
    expect(MIGRATIONS.map((m) => m.slice(0, 4))).toEqual(['0001', '0002', '0003', '0004', '0005', '0006']);
  });

  it('the crons are on the API Worker only: hourly and daily at 02:30 UTC', () => {
    expect(api['triggers']).toEqual({ crons: ['0 * * * *', '30 2 * * *'] });
    expect(scanner['triggers']).toBeUndefined();
  });

  it('the list of secrets is the secrets the code reads, each on the Worker whose code reads it', () => {
    const fields = (file: string, name: string): string[] => {
      const text = readFileSync(resolve(ROOT, file), 'utf8');
      const block = new RegExp(`export interface ${name} \\{([\\s\\S]*?)\\n\\}`).exec(text)?.[1] ?? '';
      return [...block.matchAll(/^\s*([A-Z][A-Z0-9_]*)\??:\s*string;/gm)].map((m) => m[1] ?? '').filter((n) => /(SECRET|KEY|TOKEN|CHAT_ID)$/.test(n));
    };
    expect(fields('worker/src/queue/object.ts', 'QueueEnv').sort()).toEqual(SECRETS.filter((s) => s.worker === 'scanner').map((s) => s.name).sort());
    expect(fields('worker/src/app.ts', 'Env').sort()).toEqual(SECRETS.filter((s) => s.worker === 'api').map((s) => s.name).sort());
    expect(SECRETS.filter((s) => s.required).map((s) => s.name)).toEqual(['RATE_LIMIT_SECRET', 'ALTCHA_HMAC_KEY']);
  });
});

describe('npm run d1:set-id (C9, step 3)', () => {
  it('takes an id of the form wrangler prints, lower case and trimmed; refuses the placeholder and anything else', () => {
    expect(cleanDatabaseId(` ${ID.toUpperCase()}\n`)).toBe(ID);
    for (const bad of [PLACEHOLDER_D1_ID, '', 'website-check', ID.slice(1), `${ID}0`, ID.replace(/-/g, ''), ID.replace('3', 'g')]) expect(cleanDatabaseId(bad), bad).toBeNull();
  });

  it('writes the id into both production configs and changes nothing else', () => {
    const root = repoCopy(FILLED_OWNER);
    const before = [PRODUCTION.api.config, PRODUCTION.scanner.config].map((c) => readFileSync(resolve(root, c), 'utf8'));
    expect(setDatabaseId(root, ID).written).toEqual([PRODUCTION.scanner.config, PRODUCTION.api.config]);
    for (const [i, config] of [PRODUCTION.api.config, PRODUCTION.scanner.config].entries()) {
      const text = readFileSync(resolve(root, config), 'utf8');
      expect(databaseIdOf(parseJsonc(text))).toBe(ID);
      // Only the value of database_id differs, comments included.
      expect(text.replace(ID, 'X')).toBe((before[i] ?? '').replace(/("database_id": )"[^"]*"/, '$1"X"'));
    }
  });

  it('writes nothing when the id is wrong, or when one config is not as expected (two ids)', () => {
    const root = repoCopy(FILLED_OWNER);
    const read = () => [PRODUCTION.api.config, PRODUCTION.scanner.config].map((c) => readFileSync(resolve(root, c), 'utf8'));
    const before = read();
    expect(() => setDatabaseId(root, 'abc')).toThrow(/form of a D1 database id/);
    expect(() => setDatabaseId(root, PLACEHOLDER_D1_ID)).toThrow(/placeholder/);
    const api = resolve(root, PRODUCTION.api.config);
    writeFileSync(api, `${before[0]}\n// "database_id": "x"\n`);
    expect(() => setDatabaseId(root, ID)).toThrow(/expected one "database_id", found 2/);
    // The scan Worker's config comes first and must not have been written either.
    expect(readFileSync(resolve(root, PRODUCTION.scanner.config), 'utf8')).toBe(before[1]);
    expect(() => withDatabaseId('{}', ID)).toThrow(/found 0/);
  });

  it('with --lab: git-ignored copies of the four lab configs with the id, the lab scan Worker with three tabs; the committed lab configs unchanged', () => {
    const root = repoCopy(FILLED_OWNER);
    const sources = [...Object.values(LAB_SOURCES), ...LAB_FIXTURES.map((f) => f.source)].map((s) => readFileSync(resolve(root, s), 'utf8'));
    const { written } = setDatabaseId(root, ID, true);
    expect(written).toEqual([LAB.scanner.config, LAB.api.config, ...LAB_FIXTURES.map((f) => f.copy)]);
    for (const copy of written) {
      expect(copy).toMatch(/^worker\/wrangler\.lab-[a-z0-9-]+\.local\.jsonc$/);
      expect(databaseIdOf(readConfig(root, copy))).toBe(ID);
    }
    expect(readConfig(root, LAB.scanner.config)['vars']).toEqual(LAB_SCANNER_VARS);
    expect([...Object.values(LAB_SOURCES), ...LAB_FIXTURES.map((f) => f.source)].map((s) => readFileSync(resolve(root, s), 'utf8'))).toEqual(sources);
    expect(readFileSync(resolve(ROOT, '.gitignore'), 'utf8')).toContain('/worker/*.local.jsonc');
  });
});

describe('npm run deploy (C9, step 4)', () => {
  it('with a placeholder in owner.json it stops before any command: no build and no wrangler at all', async () => {
    const root = repoCopy({ ...FILLED_OWNER, name: '[PLATZHALTER: Vor- und Nachname]' });
    setDatabaseId(root, ID);
    const r = recorder();
    expect(await runDeploy({ root, mode: 'production', run: r.run, log: r.log })).toBe(1);
    expect(r.steps).toEqual([]);
    expect(r.lines.join('\n')).toMatch(/web\/content\/owner\.json: name: placeholder[\s\S]*Stopped; nothing was deployed\./);
  });

  it('the repository as it is (the owner file not filled in yet, or the D1 id a placeholder) never reaches wrangler', async () => {
    const r = recorder();
    // Runs the real gate on the real files; the runner only records, so a filled-in repository is safe here too.
    const code = await runDeploy({ root: ROOT, mode: 'production', run: r.run, log: r.log });
    const ownerOpen = readFileSync(resolve(ROOT, OWNER_FILE), 'utf8').includes('[PLATZHALTER');
    const idOpen = databaseIdOf(readConfig(ROOT, PRODUCTION.api.config)) === PLACEHOLDER_D1_ID;
    if (ownerOpen || idOpen) {
      expect(code).toBe(1);
      expect(r.steps.filter((s) => s.command === 'wrangler')).toEqual([]);
    } else {
      expect(r.commands()[0]).toBe('npm run build:web');
    }
  });

  it('with the placeholder D1 id it stops before the build', async () => {
    const root = repoCopy(FILLED_OWNER);
    // Session C10a: the real configs hold the id of Fedor's database since 02.12.2026; the copy gets the placeholder back.
    for (const config of [PRODUCTION.api.config, PRODUCTION.scanner.config]) {
      const file = resolve(root, config);
      writeFileSync(file, readFileSync(file, 'utf8').replace(/"database_id":\s*"[^"]*"/, `"database_id": "${PLACEHOLDER_D1_ID}"`));
    }
    const r = recorder();
    expect(await runDeploy({ root, mode: 'production', run: r.run, log: r.log })).toBe(1);
    expect(r.steps).toEqual([]);
    expect(r.lines.join('\n')).toContain('the database_id is still the placeholder (npm run d1:set-id -- <id>)');
  });

  it('a failed strict build stops it before any wrangler command', async () => {
    const root = repoCopy(FILLED_OWNER);
    setDatabaseId(root, ID);
    const r = recorder((step) => (step.command === 'npm' ? { code: 1, stdout: '', stderr: '' } : undefined));
    expect(await runDeploy({ root, mode: 'production', run: r.run, log: r.log })).toBe(1);
    expect(r.commands()).toEqual(['npm run build:web']);
  });

  it('control: everything in place, the order is the strict build, the secrets of both Workers, the scan Worker, the API Worker', async () => {
    const root = repoCopy(FILLED_OWNER);
    setDatabaseId(root, ID);
    const r = recorder();
    expect(await runDeploy({ root, mode: 'production', run: r.run, log: r.log })).toBe(0);
    expect(r.commands()).toEqual([
      'npm run build:web',
      'wrangler secret list -c worker/wrangler.scanner.jsonc --format json',
      'wrangler secret list -c worker/wrangler.jsonc --format json',
      'wrangler deploy -c worker/wrangler.scanner.jsonc',
      'wrangler deploy -c worker/wrangler.jsonc',
    ]);
    expect(r.lines.at(-1)).toBe('Deployed. Next: npm run smoke');
  });

  it('without the keys on the scan Worker (or without the Worker) nothing is deployed, so the site never runs without them', async () => {
    const root = repoCopy(FILLED_OWNER);
    setDatabaseId(root, ID);
    for (const answer of [
      { code: 0, stdout: JSON.stringify([{ name: 'RATE_LIMIT_SECRET' }]), stderr: '' },
      { code: 1, stdout: '', stderr: 'This Worker does not exist on your account. [code: 10007]' },
    ]) {
      const r = recorder((step) => (step.args[1] === 'list' && step.args.includes(PRODUCTION.scanner.config) ? answer : undefined));
      expect(await runDeploy({ root, mode: 'production', run: r.run, log: r.log })).toBe(1);
      expect(r.deploys()).toEqual([]);
      expect(r.lines.at(-1)).toMatch(/website-check-scanner lacks (ALTCHA_HMAC_KEY|RATE_LIMIT_SECRET and ALTCHA_HMAC_KEY).*Run npm run secrets:put first\. Stopped; nothing was deployed\./);
    }
  });

  it('without the Telegram secrets it deploys and says in one line that leads are stored without a notification', async () => {
    const root = repoCopy(FILLED_OWNER);
    setDatabaseId(root, ID);
    const r = recorder((step) => (step.args[1] === 'list' && step.args.includes(PRODUCTION.api.config) ? { code: 0, stdout: '[]', stderr: '' } : undefined));
    expect(await runDeploy({ root, mode: 'production', run: r.run, log: r.log })).toBe(0);
    expect(r.lines.filter((l) => l.includes('without TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID: a lead is stored without a notification'))).toHaveLength(1);
    expect(r.deploys()).toHaveLength(2);
  });

  it('a failed deploy of the scan Worker stops it: the API Worker is not deployed', async () => {
    const root = repoCopy(FILLED_OWNER);
    setDatabaseId(root, ID);
    const r = recorder((step) => (step.args[0] === 'deploy' ? { code: 1, stdout: '', stderr: '' } : undefined));
    expect(await runDeploy({ root, mode: 'production', run: r.run, log: r.log })).toBe(1);
    expect(r.deploys().map((s) => s.args.join(' '))).toEqual(['deploy -c worker/wrangler.scanner.jsonc']);
  });

  it('--dry-run: the draft build and both bundles in a temp folder, nothing uploaded; a bundle with HTML_CodeSniffer fails', async () => {
    const root = repoCopy(FILLED_OWNER);
    for (const leak of [false, true]) {
      const r = recorder((step) => {
        if (step.command !== 'wrangler') return undefined;
        const dir = step.args[step.args.indexOf('--outdir') + 1] ?? '';
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'index.js'), leak && step.args.includes(PRODUCTION.scanner.config) ? 'window.HTMLCS = {};' : 'export default {};');
        return { code: 0, stdout: '', stderr: '' };
      });
      expect(await runDeploy({ root, mode: 'dry-run', run: r.run, log: r.log })).toBe(leak ? 1 : 0);
      expect(r.commands()[0]).toBe('npm run build:web:draft');
      expect(r.steps.filter((s) => s.command === 'wrangler').every((s) => s.args[0] === 'deploy' && s.args[1] === '--dry-run')).toBe(true);
      expect(r.steps.filter((s) => s.command === 'wrangler')).toHaveLength(2);
    }
  });

  it('control: the markers of the dry run are in the package of HTML_CodeSniffer itself', () => {
    const dir = resolve(ROOT, 'node_modules/@pa11y/html_codesniffer');
    const text = readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.js'))
      .map((e) => readFileSync(join(e.parentPath, e.name), 'utf8'))
      .join('\n');
    expect(LOCAL_ONLY_MARKERS.filter((m) => text.includes(m)).length).toBeGreaterThan(0);
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')) as Record<string, Record<string, string>>;
    expect(pkg['devDependencies']?.['@pa11y/html_codesniffer']).toBe('2.6.0');
    for (const ws of ['scanner', 'worker', 'web']) {
      const own = JSON.parse(readFileSync(resolve(ROOT, ws, 'package.json'), 'utf8')) as Record<string, Record<string, string> | undefined>;
      expect(own['dependencies']?.['@pa11y/html_codesniffer'], ws).toBeUndefined();
    }
  });

  it('--lab: no build; the lab scan Worker, the lab API Worker, then the two Workers of our fixture pages', async () => {
    const root = repoCopy(FILLED_OWNER);
    setDatabaseId(root, ID, true);
    const r = recorder();
    expect(await runDeploy({ root, mode: 'lab', run: r.run, log: r.log })).toBe(0);
    expect(r.steps.some((s) => s.command === 'npm')).toBe(false);
    expect(r.deploys().map((s) => s.args[2])).toEqual([LAB.scanner.config, LAB.api.config, ...LAB_FIXTURES.map((f) => f.copy)]);
  });
});
