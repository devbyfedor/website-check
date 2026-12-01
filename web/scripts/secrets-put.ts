// Session C9: `npm run secrets:put` sets the secrets of both Workers before the first deploy (the runbook docs/deploy.md;
// the list in deploy-config.ts):
//   - RATE_LIMIT_SECRET and ALTCHA_HMAC_KEY on the scan Worker: made here, random (32 bytes as 64 hexadecimal
//     characters each), different from each other; never printed and never written to a file;
//   - TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID on the API Worker: taken from worker/.dev.vars; when one of them is not
//     there, both are skipped with one line (a lead is then stored without a notification).
// Each Worker gets its secrets in one `wrangler secret bulk`, with the values as JSON on the standard input of wrangler
// (never in its arguments). A Worker that does not exist yet is created by wrangler as an empty draft that `npm run
// deploy` replaces, so the keys are there before the site is: the runbook runs this command first, then the deploy, and
// the deploy refuses while the scan Worker lacks its keys.
//
// Running it again makes new keys: challenges of the last minutes are refused, and the visitor limits of the day start
// again (the rate state of the old key no longer decrypts, which counts as a fresh day).
//
// wrangler writes a debug log of every command (WRANGLER_LOG_PATH, by default in the user's profile): this command
// gives it a folder of its own run with the sanitising of wrangler on, searches it for the values afterwards, says how
// many files hold one (expected: 0) and deletes it.
//
//   npm run secrets:put -- --lab          the lab of a session (only with Fedor's permission): the two keys on the lab
//                                         scan Worker, LAB_TOKEN of worker/.dev.vars on the lab API Worker (made there,
//                                         not shown, when it is missing); no Telegram in the lab
//   npm run secrets:put -- --lab-forget   removes LAB_TOKEN from worker/.dev.vars at the end of the lab
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEPLOY_ORDER, LAB, LAB_TOKEN, parseDevVars, PRODUCTION, SECRET_MIN_LENGTH, SECRETS, type WorkerTarget } from './deploy-config.ts';
import { realRunner, type Runner } from './deploy.ts';

export const DEV_VARS = 'worker/.dev.vars';

/** A random secret: 32 bytes as 64 hexadecimal characters. */
export function makeSecret(bytes: (n: number) => Buffer = randomBytes): string {
  return bytes(32).toString('hex');
}

export interface Batch {
  target: WorkerTarget;
  values: Record<string, string>;
}

export interface Plan {
  batches: Batch[];
  /** One line each, printed (never a value). */
  notes: string[];
}

/** What goes where: the random keys, the secrets of worker/.dev.vars, and the lines about the ones skipped. */
export function planSecrets(mode: 'production' | 'lab', devVars: ReadonlyMap<string, string>, make: () => string = () => makeSecret()): Plan {
  const targets = mode === 'lab' ? LAB : PRODUCTION;
  const values: Record<string, Record<string, string>> = { scanner: {}, api: {} };
  const notes: string[] = [];
  const made = new Set<string>();
  for (const spec of SECRETS.filter((s) => s.source === 'random')) {
    let value = make();
    // Different from each other (a collision of 256 random bits does not happen; the check keeps the rule visible).
    while (made.has(value)) value = make();
    if (value.length < SECRET_MIN_LENGTH) throw new Error(`a made secret is shorter than ${SECRET_MIN_LENGTH} characters`);
    made.add(value);
    (values[spec.worker] as Record<string, string>)[spec.name] = value;
  }
  if (mode === 'lab') {
    const token = devVars.get(LAB_TOKEN);
    if (token === undefined || token.length < SECRET_MIN_LENGTH) throw new Error(`${LAB_TOKEN} is not in ${DEV_VARS}`);
    (values['api'] as Record<string, string>)[LAB_TOKEN] = token;
    notes.push('Telegram: not set in the lab.');
  } else {
    const fromFile = SECRETS.filter((s) => s.source === 'dev-vars');
    const missing = fromFile.filter((s) => (devVars.get(s.name) ?? '') === '');
    if (missing.length > 0) {
      notes.push(`${fromFile.map((s) => s.name).join(' and ')}: skipped, ${missing.map((s) => s.name).join(' and ')} not in ${DEV_VARS} (${missing[0]?.without}).`);
    } else {
      for (const spec of fromFile) (values[spec.worker] as Record<string, string>)[spec.name] = devVars.get(spec.name) as string;
    }
  }
  const batches = DEPLOY_ORDER.map((key) => ({ target: targets[key], values: values[key] as Record<string, string> })).filter((b) => Object.keys(b.values).length > 0);
  return { batches, notes };
}

export interface PutOptions {
  root: string;
  mode: 'production' | 'lab';
  run: Runner;
  log?: (line: string) => void;
  make?: () => string;
}

/** Sets the secrets; the exit code. Prints the names, never a value. */
export async function putSecrets(options: PutOptions): Promise<number> {
  const { root, mode, run } = options;
  const log = options.log ?? ((line: string) => console.log(line));
  const devVarsPath = resolve(root, DEV_VARS);
  const devVars = existsSync(devVarsPath) ? parseDevVars(readFileSync(devVarsPath, 'utf8')) : new Map<string, string>();
  let plan: Plan;
  try {
    plan = planSecrets(mode, devVars, options.make);
  } catch (error) {
    log(`Nothing set: ${(error as Error).message}.`);
    return 1;
  }
  const secretValues = plan.batches.flatMap((b) => Object.values(b.values));
  const hide = (text: string): string => (secretValues.some((v) => text.includes(v)) ? '(the output of wrangler held a secret value and is not shown)' : text.trim());
  const logDir = mkdtempSync(join(tmpdir(), 'wc-secrets-'));
  let code = 0;
  try {
    for (const batch of plan.batches) {
      log(`${batch.target.name}: ${Object.keys(batch.values).join(', ')}`);
      const result = await run({
        command: 'wrangler',
        args: ['secret', 'bulk', '-c', batch.target.config],
        capture: true,
        input: JSON.stringify(batch.values),
        env: { WRANGLER_LOG_PATH: logDir, WRANGLER_LOG_SANITIZE: 'true' },
      });
      const output = hide(`${result.stdout}\n${result.stderr}`);
      if (output !== '') log(output.split(/\r?\n/).map((line) => `  ${line}`).join('\n'));
      if (result.code !== 0) {
        log(`wrangler secret bulk for ${batch.target.name} failed (exit ${result.code}); the Workers after it got nothing.`);
        code = 1;
        break;
      }
    }
    for (const note of plan.notes) log(note);
  } finally {
    const logs = readdirSync(logDir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile());
    const holding = logs.filter((e) => {
      const text = readFileSync(join(e.parentPath, e.name), 'utf8');
      return secretValues.some((v) => text.includes(v));
    });
    rmSync(logDir, { recursive: true, force: true });
    log(`wrangler's log of this run: ${logs.length} files, ${holding.length} hold a secret value; deleted.`);
    if (holding.length > 0) code = 1;
  }
  if (code === 0) log(mode === 'production' ? 'Secrets set. Next: npm run deploy' : 'Lab secrets set.');
  return code;
}

/** The text of worker/.dev.vars with a LAB_TOKEN (made when missing), and whether it changed. */
export function withLabToken(text: string, make: () => string = () => makeSecret()): { text: string; added: boolean } {
  if ((parseDevVars(text).get(LAB_TOKEN) ?? '').length >= SECRET_MIN_LENGTH) return { text, added: false };
  const kept = text.split(/\r?\n/).filter((line) => !line.trimStart().startsWith(`${LAB_TOKEN}=`)).join('\n').replace(/\n*$/, '');
  return { text: `${kept === '' ? '' : `${kept}\n`}${LAB_TOKEN}=${make()}\n`, added: true };
}

/** The text of worker/.dev.vars without its LAB_TOKEN line. */
export function withoutLabToken(text: string): string {
  return text
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith(`${LAB_TOKEN}=`))
    .join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const root = resolve(import.meta.dirname, '..', '..');
  const devVarsPath = resolve(root, DEV_VARS);
  if (args.length === 1 && args[0] === '--lab-forget') {
    const before = existsSync(devVarsPath) ? readFileSync(devVarsPath, 'utf8') : '';
    const after = withoutLabToken(before);
    if (after !== before) writeFileSync(devVarsPath, after);
    console.log(after !== before ? `${LAB_TOKEN} removed from ${DEV_VARS}.` : `${DEV_VARS} holds no ${LAB_TOKEN}.`);
    process.exit(0);
  }
  if (args.length > 1 || (args.length === 1 && args[0] !== '--lab')) {
    console.error('Usage: npm run secrets:put [-- --lab | -- --lab-forget]');
    process.exit(2);
  }
  const mode = args[0] === '--lab' ? 'lab' : 'production';
  if (mode === 'lab') {
    const before = existsSync(devVarsPath) ? readFileSync(devVarsPath, 'utf8') : '';
    const { text, added } = withLabToken(before);
    if (added) {
      writeFileSync(devVarsPath, text);
      console.log(`${LAB_TOKEN} made and added to ${DEV_VARS} (not shown).`);
    }
  }
  process.exit(await putSecrets({ root, mode, run: realRunner(root) }));
}
