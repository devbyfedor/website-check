// Session C9: what the deploy of the two Workers needs, in one place for `npm run deploy`, `npm run secrets:put`,
// `npm run d1:set-id`, `npm run smoke`, their tests and the runbook (docs/deploy.md). Nothing here talks to Cloudflare.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** The public address of the site (Fedor's decision of 30.11.2026): the API Worker's workers.dev address. */
export const PUBLIC_ORIGIN = 'https://website-check.devbyfedor-dev.workers.dev';

export type WorkerKey = 'scanner' | 'api';

export interface WorkerTarget {
  key: WorkerKey;
  /** The wrangler config, relative to the repository root. */
  config: string;
  /** The Worker's name (the `name` of its config). */
  name: string;
}

/**
 * The deploy order: the scan Worker first (it defines the Durable Object class the API Worker binds with
 * `script_name`), then the API Worker with the site.
 */
export const DEPLOY_ORDER: readonly WorkerKey[] = ['scanner', 'api'];

export const PRODUCTION: Readonly<Record<WorkerKey, WorkerTarget>> = {
  scanner: { key: 'scanner', config: 'worker/wrangler.scanner.jsonc', name: 'website-check-scanner' },
  api: { key: 'api', config: 'worker/wrangler.jsonc', name: 'website-check' },
};

/**
 * The lab of C9 (only with Fedor's permission in a session message): the lab scan Worker (the production entry) and the
 * lab API Worker (the real API behind the lab token). The deploy uses git-ignored copies `*.local.jsonc` with the id of
 * the lab database (`npm run d1:set-id -- <id> --lab`), so no id of a lab resource is committed.
 */
export const LAB: Readonly<Record<WorkerKey, WorkerTarget>> = {
  scanner: { key: 'scanner', config: 'worker/wrangler.lab-e2e-scanner.local.jsonc', name: 'website-check-lab-scanner' },
  api: { key: 'api', config: 'worker/wrangler.lab-e2e.local.jsonc', name: 'website-check-lab' },
};

/** The committed lab configs the copies are made from. */
export const LAB_SOURCES: Readonly<Record<WorkerKey, string>> = {
  scanner: 'worker/wrangler.lab-e2e-scanner.jsonc',
  api: 'worker/wrangler.lab-e2e.jsonc',
};

export interface SecretSpec {
  name: string;
  worker: WorkerKey;
  /** `random`: made by `npm run secrets:put` each time; `dev-vars`: read from worker/.dev.vars. */
  source: 'random' | 'dev-vars';
  /** Without a required secret no visitor can start a check, so `npm run deploy` refuses to deploy. */
  required: boolean;
  /** What the Worker does without it. */
  without: string;
}

/** Every secret of production, each on its Worker (`docs/backlog.md`, Deploy and configuration). */
export const SECRETS: readonly SecretSpec[] = [
  { name: 'RATE_LIMIT_SECRET', worker: 'scanner', source: 'random', required: true, without: 'no check starts (503)' },
  { name: 'ALTCHA_HMAC_KEY', worker: 'scanner', source: 'random', required: true, without: 'no challenge and no start (503)' },
  { name: 'TELEGRAM_BOT_TOKEN', worker: 'api', source: 'dev-vars', required: false, without: 'a lead is stored without a notification' },
  { name: 'TELEGRAM_CHAT_ID', worker: 'api', source: 'dev-vars', required: false, without: 'a lead is stored without a notification' },
];

/** The lab API Worker's token (from worker/.dev.vars, as in every lab since A2); the lab has no Telegram secrets. */
export const LAB_TOKEN = 'LAB_TOKEN';

/** At least this many characters for a made secret (the queue object refuses shorter ones). */
export const SECRET_MIN_LENGTH = 32;

/** The id of the D1 database until Fedor creates the real one (works only locally). */
export const PLACEHOLDER_D1_ID = '00000000-0000-0000-0000-000000000000';

/** The migrations of the D1 database, in the order `wrangler d1 migrations apply` runs them. */
export const MIGRATIONS: readonly string[] = [
  '0001_initial.sql',
  '0002_scan_mode.sql',
  '0003_rate_daily.sql',
  '0004_rate_state.sql',
  '0005_scans_in_progress.sql',
  '0006_leads_form.sql',
];

/** The form of a D1 database id as wrangler prints it: a UUID (8-4-4-4-12 hexadecimal digits). */
export function isDatabaseId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value) && value !== PLACEHOLDER_D1_ID;
}

/** Removes `//` and block comments outside strings (the wrangler configs are JSONC) and parses the rest. */
export function parseJsonc(text: string): Record<string, unknown> {
  let out = '';
  let inString = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (inString) {
      out += c;
      if (c === '\\') out += text[++i] ?? '';
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i += 1;
      out += '\n';
      continue;
    }
    if (c === '/' && text[i + 1] === '*') {
      i = text.indexOf('*/', i + 2) + 1;
      continue;
    }
    out += c;
  }
  return JSON.parse(out) as Record<string, unknown>;
}

export function readConfig(root: string, config: string): Record<string, unknown> {
  return parseJsonc(readFileSync(resolve(root, config), 'utf8'));
}

/** The `database_id` of the one D1 binding of a config (`undefined` when the config has none). */
export function databaseIdOf(config: Record<string, unknown>): string | undefined {
  const list = config['d1_databases'];
  if (!Array.isArray(list) || list.length !== 1) return undefined;
  const id = (list[0] as Record<string, unknown>)['database_id'];
  return typeof id === 'string' ? id : undefined;
}

/** Problems of the D1 ids of a pair of configs before a deploy: both the same, of the right form, not the placeholder. */
export function databaseIdProblems(root: string, targets: Readonly<Record<WorkerKey, WorkerTarget>>): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const key of DEPLOY_ORDER) {
    const { config } = targets[key];
    let id: string | undefined;
    try {
      id = databaseIdOf(readConfig(root, config));
    } catch (error) {
      problems.push(`${config}: ${(error as Error).message}`);
      continue;
    }
    if (id === undefined) problems.push(`${config}: no D1 binding with a database_id`);
    else if (id === PLACEHOLDER_D1_ID) problems.push(`${config}: the database_id is still the placeholder (npm run d1:set-id -- <id>)`);
    else if (!isDatabaseId(id)) problems.push(`${config}: the database_id has not the form of a D1 id`);
    else ids.add(id);
  }
  if (problems.length === 0 && ids.size !== 1) problems.push('the two configs name different D1 databases');
  return problems;
}

/** Reads `KEY=value` lines (an optional pair of quotes around the value; `#` lines are comments). */
export function parseDevVars(text: string): Map<string, string> {
  const vars = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (m === null || line.trimStart().startsWith('#')) continue;
    const raw = m[2] ?? '';
    const value = /^"(.*)"$/.exec(raw)?.[1] ?? /^'(.*)'$/.exec(raw)?.[1] ?? raw;
    if (value !== '') vars.set(m[1] ?? '', value);
  }
  return vars;
}

/** The path of wrangler's command line, run with this Node (no npx, no shell). */
export function wranglerBin(root: string): string {
  return resolve(root, 'node_modules/wrangler/bin/wrangler.js');
}
