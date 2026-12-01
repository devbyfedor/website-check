// Session C9: `npm run d1:set-id -- <id>` writes the id of the D1 database into both production configs
// (`worker/wrangler.jsonc` and `worker/wrangler.scanner.jsonc`), after checking that it has the form of a D1 id (a UUID as
// `npx wrangler d1 create` prints it). Fedor runs it once after creating the real database and commits both files.
//
//   npm run d1:set-id -- <id>          the production configs
//   npm run d1:set-id -- <id> --lab    the lab (only in a session with Fedor's permission): git-ignored copies
//                                      `worker/*.local.jsonc` of the lab configs with the id of the lab database
//
// Only the value of `database_id` changes; the command reads both configs again afterwards and checks that they hold
// the id and are otherwise as before.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { databaseIdOf, isDatabaseId, LAB, LAB_SOURCES, parseJsonc, PLACEHOLDER_D1_ID, PRODUCTION } from './deploy-config.ts';

/** The lab Workers that serve our fixture pages (session C1), with the same lab database. */
export const LAB_FIXTURES: readonly { source: string; copy: string }[] = [
  { source: 'worker/wrangler.lab-pages.jsonc', copy: 'worker/wrangler.lab-pages.local.jsonc' },
  { source: 'worker/wrangler.lab-tracker.jsonc', copy: 'worker/wrangler.lab-tracker.local.jsonc' },
];

const ID_FIELD = /("database_id"\s*:\s*)"[^"]*"/g;

/** The vars of the committed lab scan Worker (one scan at a time) and those of its copy for the lab of C9. */
export const LAB_SCANNER_VARS_LINE = '"vars": { "QUEUE_MAX_PARALLEL": "1" }';
export const LAB_SCANNER_VARS: Readonly<Record<string, string>> = { QUEUE_MAX_PARALLEL: '3' };

/** The config text with its one `database_id` set to `id`; throws when the text has none or more than one. */
export function withDatabaseId(text: string, id: string): string {
  const count = [...text.matchAll(ID_FIELD)].length;
  if (count !== 1) throw new Error(`expected one "database_id", found ${count}`);
  return text.replace(ID_FIELD, `$1"${id}"`);
}

/** Lower case, without spaces around it (as pasted from the output of wrangler); `null` when it has not the form. */
export function cleanDatabaseId(input: string): string | null {
  const id = input.trim().toLowerCase();
  return isDatabaseId(id) ? id : null;
}

export interface SetIdResult {
  written: string[];
}

/** Writes the id into the configs (relative to `root`): the production pair, or with `lab` the copies of the lab configs. */
export function setDatabaseId(root: string, input: string, lab = false): SetIdResult {
  const id = cleanDatabaseId(input);
  if (id === null) {
    throw new Error(
      input.trim().toLowerCase() === PLACEHOLDER_D1_ID
        ? 'that is the placeholder, not the id of a database'
        : 'the id has not the form of a D1 database id: 8-4-4-4-12 hexadecimal digits, as "npx wrangler d1 create" prints it',
    );
  }
  const pairs: { source: string; copy: string; vars?: Record<string, string> }[] = lab
    ? [
        // The lab scan Worker of C9 runs up to three checks as tabs of one browser, as production does (its committed
        // config keeps one at a time for the tools of A5 and C1, which look for that line).
        { source: LAB_SOURCES.scanner, copy: LAB.scanner.config, vars: LAB_SCANNER_VARS },
        { source: LAB_SOURCES.api, copy: LAB.api.config },
        ...LAB_FIXTURES,
      ]
    : [
        { source: PRODUCTION.scanner.config, copy: PRODUCTION.scanner.config },
        { source: PRODUCTION.api.config, copy: PRODUCTION.api.config },
      ];
  // Every text first, so nothing is written when one of them is not as expected.
  const planned = pairs.map(({ source, copy, vars }) => {
    const before = readFileSync(resolve(root, source), 'utf8');
    let after = withDatabaseId(before, id);
    if (vars !== undefined) {
      if (!after.includes(LAB_SCANNER_VARS_LINE)) throw new Error(`${source}: the line ${LAB_SCANNER_VARS_LINE} is not there`);
      after = after.replace(LAB_SCANNER_VARS_LINE, `"vars": ${JSON.stringify(vars)}`);
    }
    const was = parseJsonc(before);
    const now = parseJsonc(after);
    if (databaseIdOf(now) !== id) throw new Error(`${source}: the id did not land in the D1 binding`);
    // Nothing but the id (and the vars of the lab scan Worker) may differ.
    const list = was['d1_databases'] as Record<string, unknown>[];
    const expected = { ...was, d1_databases: [{ ...list[0], database_id: id }], ...(vars !== undefined ? { vars } : {}) };
    if (JSON.stringify(expected) !== JSON.stringify(now)) throw new Error(`${source}: more than the id would change`);
    return { copy, after };
  });
  for (const { copy, after } of planned) writeFileSync(resolve(root, copy), after);
  return { written: planned.map((p) => p.copy) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const lab = args.includes('--lab');
  const ids = args.filter((a) => a !== '--lab');
  if (ids.length !== 1) {
    console.error('Usage: npm run d1:set-id -- <id>   (the id that "npx wrangler d1 create website-check --jurisdiction=eu" printed)');
    process.exit(2);
  }
  try {
    const root = resolve(import.meta.dirname, '..', '..');
    const { written } = setDatabaseId(root, ids[0] ?? '', lab);
    for (const file of written) console.log(`${file}: database_id set`);
    console.log(lab ? 'Lab configs written (git-ignored; deleted with the lab).' : 'Both configs hold the id now. Commit them: git add worker/wrangler.jsonc worker/wrangler.scanner.jsonc');
  } catch (error) {
    console.error(`Nothing written: ${(error as Error).message}`);
    process.exit(1);
  }
}
