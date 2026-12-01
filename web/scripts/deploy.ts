// Session C9: `npm run deploy`, the only way the site goes live (the decision of C4 in docs/backlog.md; the runbook
// docs/deploy.md). In this order, stopping at the first error:
//   1. the placeholders of the owner file and of the sources of the legal pages (fast, before the build);
//   2. the D1 id of both configs (not the placeholder, the same in both; `npm run d1:set-id -- <id>`);
//   3. the strict build `npm run build:web` (it fails on any placeholder left, also in web/out);
//   4. the secrets: the scan Worker must have RATE_LIMIT_SECRET and ALTCHA_HMAC_KEY (`npm run secrets:put`), so the site
//      never runs without them; the Telegram secrets of the API Worker are optional (one line when they are missing);
//   5. `wrangler deploy` of the scan Worker (it defines the Durable Object class);
//   6. `wrangler deploy` of the API Worker with the site (web/out).
//
//   npm run deploy -- --dry-run   builds with `npm run build:web:draft` and bundles both Workers with
//                                 `wrangler deploy --dry-run` into a temp folder: nothing is uploaded; the bundles and
//                                 web/out are searched for the tools that must stay local (HTML_CodeSniffer)
//   npm run deploy -- --lab       the lab of a session (only with Fedor's permission): the lab scan Worker, the lab API
//                                 Worker and the two Workers of our fixture pages, from the git-ignored copies of
//                                 `npm run d1:set-id -- <id> --lab`; no site, no build
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LAB_FIXTURES } from './d1-set-id.ts';
import { databaseIdProblems, DEPLOY_ORDER, LAB, LAB_TOKEN, PRODUCTION, SECRETS, wranglerBin, type WorkerTarget } from './deploy-config.ts';
import { placeholderReport } from './placeholder-gate.ts';

export type Mode = 'production' | 'dry-run' | 'lab';

export interface Step {
  /** `npm`: an npm script of the root; `wrangler`: wrangler's command line. */
  command: 'npm' | 'wrangler';
  args: string[];
  /** Capture the output instead of showing it (the JSON of `secret list`). */
  capture?: boolean;
  /** Text for the standard input of the command. */
  input?: string;
  /** Extra environment variables. */
  env?: Record<string, string>;
}

export interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

export type Runner = (step: Step) => Promise<RunResult>;

export interface DeployOptions {
  root: string;
  mode: Mode;
  run: Runner;
  log?: (line: string) => void;
}

/** Strings that only the tools of the local quality check have (C8): they must not reach a bundle or web/out. */
export const LOCAL_ONLY_MARKERS: readonly string[] = ['HTMLCS', 'html_codesniffer', '@pa11y'];

const STOPPED = 'Stopped; nothing was deployed.';

/** The files of a folder, recursively. */
function filesOf(dir: string): string[] {
  try {
    return readdirSync(dir, { withFileTypes: true, recursive: true })
      .filter((e) => e.isFile())
      .map((e) => join(e.parentPath, e.name));
  } catch {
    return [];
  }
}

/** The names of the secrets a Worker has, from `wrangler secret list --format json`; `null` when the list failed. */
async function secretNames(run: Runner, target: WorkerTarget): Promise<Set<string> | null> {
  const result = await run({ command: 'wrangler', args: ['secret', 'list', '-c', target.config, '--format', 'json'], capture: true });
  if (result.code !== 0) return null;
  try {
    const list = JSON.parse(result.stdout.slice(result.stdout.indexOf('['))) as { name?: unknown }[];
    return new Set(list.map((s) => String(s.name)));
  } catch {
    return null;
  }
}

/** Runs the deploy of `mode`; the exit code (0 when every step passed). */
export async function runDeploy(options: DeployOptions): Promise<number> {
  const { root, mode, run } = options;
  const log = options.log ?? ((line: string) => console.log(line));
  const targets = mode === 'lab' ? LAB : PRODUCTION;

  if (mode === 'production') {
    // 1. Fast: the owner file and the sources (web/out is checked again by the strict build after it is written).
    const report = await placeholderReport(root, join(root, 'web', 'out'));
    const open = report.problems.filter((p) => !p.startsWith('web/out:'));
    if (open.length > 0) {
      log(`Placeholders left, fill in web/content/owner.json first:\n  ${open.join('\n  ')}\n${STOPPED}`);
      return 1;
    }
    log('1. Placeholders: none in web/content/owner.json and the sources of the legal pages.');
  }

  if (mode !== 'dry-run') {
    // 2. The D1 id.
    const problems = databaseIdProblems(root, targets);
    if (problems.length > 0) {
      log(`The D1 database id is not set:\n  ${problems.join('\n  ')}\n${STOPPED}`);
      return 1;
    }
    log('2. D1: both configs name the same database.');
  }

  if (mode === 'production' || mode === 'dry-run') {
    // 3. The build.
    const script = mode === 'production' ? 'build:web' : 'build:web:draft';
    log(`3. npm run ${script}`);
    const built = await run({ command: 'npm', args: ['run', script] });
    if (built.code !== 0) {
      log(`npm run ${script} failed (exit ${built.code}). ${STOPPED}`);
      return 1;
    }
  }

  if (mode === 'dry-run') {
    const out = mkdtempSync(join(tmpdir(), 'wc-dry-run-'));
    try {
      let failed = false;
      for (const key of DEPLOY_ORDER) {
        const target = targets[key];
        const dir = join(out, key);
        const result = await run({ command: 'wrangler', args: ['deploy', '--dry-run', '--outdir', dir, '-c', target.config] });
        if (result.code !== 0) {
          log(`wrangler deploy --dry-run of ${target.name} failed (exit ${result.code}).`);
          return 1;
        }
        const files = filesOf(dir);
        const bytes = files.reduce((sum, f) => sum + statSync(f).size, 0);
        const hits = files.filter((f) => LOCAL_ONLY_MARKERS.some((m) => readFileSync(f, 'utf8').includes(m)));
        log(`   ${target.name}: bundle of ${files.length} files, ${(bytes / 1024).toFixed(1)} KiB; local-only tools in it: ${hits.length}`);
        if (hits.length > 0) failed = true;
      }
      const site = filesOf(join(root, 'web', 'out')).filter((f) => /\.(html|js|css|json|txt)$/.test(f));
      const siteHits = site.filter((f) => LOCAL_ONLY_MARKERS.some((m) => readFileSync(f, 'utf8').includes(m)));
      log(`   web/out: ${site.length} files searched; local-only tools in them: ${siteHits.length}`);
      if (failed || siteHits.length > 0) {
        log(`A bundle holds a local-only tool (${LOCAL_ONLY_MARKERS.join(', ')}).`);
        return 1;
      }
      log('Dry run passed: both Workers bundle, nothing was uploaded.');
      return 0;
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  }

  // 4. The secrets: the site never runs without the keys of the scan Worker.
  for (const key of DEPLOY_ORDER) {
    const target = targets[key];
    const names = await secretNames(run, target);
    const required = mode === 'lab' ? (key === 'scanner' ? SECRETS.filter((s) => s.required).map((s) => s.name) : [LAB_TOKEN]) : SECRETS.filter((s) => s.worker === key && s.required).map((s) => s.name);
    const optional = mode === 'lab' ? [] : SECRETS.filter((s) => s.worker === key && !s.required);
    const missing = required.filter((name) => names === null || !names.has(name));
    if (missing.length > 0) {
      log(`${target.name} lacks ${missing.join(' and ')}${names === null ? ' (wrangler could not list its secrets: does it exist yet?)' : ''}. Run npm run secrets:put first. ${STOPPED}`);
      return 1;
    }
    const absent = optional.filter((s) => names === null || !names.has(s.name));
    log(`4. ${target.name}: ${required.length > 0 ? `${required.join(', ')} set` : 'no secret required'}${absent.length > 0 ? `; without ${absent.map((s) => s.name).join(' and ')}: ${absent[0]?.without}` : ''}.`);
  }

  // 5 and 6. The Workers, the scan Worker first.
  const deploys: WorkerTarget[] = [...DEPLOY_ORDER.map((key) => targets[key])];
  if (mode === 'lab') for (const fixture of LAB_FIXTURES) deploys.push({ key: 'api', config: fixture.copy, name: fixture.copy });
  for (const [i, target] of deploys.entries()) {
    log(`${5 + i}. wrangler deploy -c ${target.config}`);
    const result = await run({ command: 'wrangler', args: ['deploy', '-c', target.config] });
    if (result.code !== 0) {
      log(`wrangler deploy of ${target.config} failed (exit ${result.code}).${i === 0 ? ` ${STOPPED}` : ' The Workers before it are deployed; see docs/deploy.md, "Roll back".'}`);
      return 1;
    }
  }
  log(mode === 'production' ? 'Deployed. Next: npm run smoke' : 'Lab deployed.');
  return 0;
}

/** Runs a step: npm through the npm that runs this script, wrangler with this Node; no shell. */
export function realRunner(root: string): Runner {
  return (step) =>
    new Promise((done, fail) => {
      const npm = process.env['npm_execpath'];
      if (step.command === 'npm' && (npm === undefined || npm === '')) {
        fail(new Error('run this through npm (npm run deploy), so the npm of the run is known'));
        return;
      }
      const args = step.command === 'npm' ? [npm as string, ...step.args] : [wranglerBin(root), ...step.args];
      const child = spawn(process.execPath, args, {
        cwd: root,
        env: { ...process.env, ...step.env },
        stdio: [step.input !== undefined ? 'pipe' : 'inherit', step.capture === true ? 'pipe' : 'inherit', step.capture === true ? 'pipe' : 'inherit'],
      });
      let stdout = '';
      let stderr = '';
      child.stdout?.on('data', (chunk: Buffer) => (stdout += chunk.toString('utf8')));
      child.stderr?.on('data', (chunk: Buffer) => (stderr += chunk.toString('utf8')));
      if (step.input !== undefined) child.stdin?.end(step.input);
      child.on('error', fail);
      child.on('close', (code) => done({ code: code ?? 1, stdout, stderr }));
    });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const unknown = args.filter((a) => a !== '--dry-run' && a !== '--lab');
  if (unknown.length > 0 || (args.includes('--dry-run') && args.includes('--lab'))) {
    console.error('Usage: npm run deploy [-- --dry-run | -- --lab]');
    process.exit(2);
  }
  const mode: Mode = args.includes('--dry-run') ? 'dry-run' : args.includes('--lab') ? 'lab' : 'production';
  const root = resolve(import.meta.dirname, '..', '..');
  process.exit(await runDeploy({ root, mode, run: realRunner(root) }));
}
