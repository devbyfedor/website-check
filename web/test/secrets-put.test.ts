import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { LAB, PRODUCTION, SECRET_MIN_LENGTH } from '../scripts/deploy-config.ts';
import type { RunResult, Step } from '../scripts/deploy.ts';
import { DEV_VARS, makeSecret, planSecrets, putSecrets, withLabToken, withoutLabToken } from '../scripts/secrets-put.ts';

/**
 * Session C9, step 5 of the session message: `npm run secrets:put`. RATE_LIMIT_SECRET and ALTCHA_HMAC_KEY are made by the
 * command (random, at least 32 characters, different), never printed and never written to a file; the Telegram secrets
 * come from worker/.dev.vars or are skipped with one line; each secret goes to its Worker. wrangler runs here as a
 * recorder; the real command ran in the lab of C9.
 */

const temps: string[] = [];
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** Invented values of the form of the real ones (no real bot). */
const BOT = '123456789:AAinventedTokenForTheTestOnly_0123456789ab';
const CHAT = '987654321';

function rootWith(devVars: string | null): string {
  const root = mkdtempSync(join(tmpdir(), 'wc-secrets-test-'));
  temps.push(root);
  mkdirSync(join(root, 'worker'));
  if (devVars !== null) writeFileSync(join(root, DEV_VARS), devVars);
  return root;
}

const devVars = (entries: Record<string, string>) => new Map(Object.entries(entries));

describe('the plan: what goes where (C9, step 5)', () => {
  it('makes the two keys of the scan Worker: 64 hexadecimal characters each, different, new on every run', () => {
    const a = planSecrets('production', devVars({}));
    const b = planSecrets('production', devVars({}));
    const keys = (plan: typeof a) => plan.batches.find((x) => x.target.name === PRODUCTION.scanner.name)?.values ?? {};
    for (const plan of [a, b]) {
      const values = keys(plan);
      expect(Object.keys(values)).toEqual(['RATE_LIMIT_SECRET', 'ALTCHA_HMAC_KEY']);
      for (const value of Object.values(values)) {
        expect(value).toMatch(/^[0-9a-f]{64}$/);
        expect(value.length).toBeGreaterThanOrEqual(SECRET_MIN_LENGTH);
      }
      expect(values['RATE_LIMIT_SECRET']).not.toBe(values['ALTCHA_HMAC_KEY']);
    }
    expect(keys(a)['RATE_LIMIT_SECRET']).not.toBe(keys(b)['RATE_LIMIT_SECRET']);
    expect(makeSecret()).not.toBe(makeSecret());
  });

  it('the two keys stay different even when the source of randomness repeats itself', () => {
    let n = 0;
    const values = ['a'.repeat(64), 'a'.repeat(64), 'b'.repeat(64)];
    const plan = planSecrets('production', devVars({}), () => values[n++] ?? 'c'.repeat(64));
    expect(plan.batches[0]?.values).toEqual({ RATE_LIMIT_SECRET: 'a'.repeat(64), ALTCHA_HMAC_KEY: 'b'.repeat(64) });
    expect(() => planSecrets('production', devVars({}), () => 'short')).toThrow(/shorter than 32/);
  });

  it('with both Telegram secrets in worker/.dev.vars: they go to the API Worker, the keys to the scan Worker, the scan Worker first', () => {
    const plan = planSecrets('production', devVars({ TELEGRAM_BOT_TOKEN: BOT, TELEGRAM_CHAT_ID: CHAT, RATE_LIMIT_SECRET: 'x'.repeat(64) }));
    expect(plan.batches.map((b) => b.target.config)).toEqual([PRODUCTION.scanner.config, PRODUCTION.api.config]);
    expect(plan.batches[1]?.values).toEqual({ TELEGRAM_BOT_TOKEN: BOT, TELEGRAM_CHAT_ID: CHAT });
    // The local RATE_LIMIT_SECRET of worker/.dev.vars is not used: production gets a key of its own.
    expect(plan.batches[0]?.values['RATE_LIMIT_SECRET']).not.toBe('x'.repeat(64));
    expect(plan.notes).toEqual([]);
  });

  it('without them, or with only one, both are skipped with one line that names what is missing', () => {
    for (const [vars, missing] of [
      [{}, 'TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID not in'],
      [{ TELEGRAM_BOT_TOKEN: BOT }, 'TELEGRAM_CHAT_ID not in'],
      [{ TELEGRAM_CHAT_ID: CHAT }, 'TELEGRAM_BOT_TOKEN not in'],
    ] as const) {
      const plan = planSecrets('production', devVars(vars));
      expect(plan.batches.map((b) => b.target.name)).toEqual([PRODUCTION.scanner.name]);
      expect(plan.notes).toHaveLength(1);
      expect(plan.notes[0]).toContain(`skipped, ${missing} worker/.dev.vars (a lead is stored without a notification)`);
    }
  });

  it('the lab: the keys on the lab scan Worker, LAB_TOKEN on the lab API Worker, no Telegram', () => {
    const token = 'f'.repeat(64);
    const plan = planSecrets('lab', devVars({ LAB_TOKEN: token, TELEGRAM_BOT_TOKEN: BOT, TELEGRAM_CHAT_ID: CHAT }));
    expect(plan.batches.map((b) => [b.target.config, Object.keys(b.values)])).toEqual([
      [LAB.scanner.config, ['RATE_LIMIT_SECRET', 'ALTCHA_HMAC_KEY']],
      [LAB.api.config, ['LAB_TOKEN']],
    ]);
    expect(plan.notes).toEqual(['Telegram: not set in the lab.']);
    expect(() => planSecrets('lab', devVars({}))).toThrow(/LAB_TOKEN is not in worker\/.dev.vars/);
  });

  it('LAB_TOKEN in worker/.dev.vars: added when missing (the other lines kept), removed at the end', () => {
    const before = '# local\nRATE_LIMIT_SECRET=abc\n';
    const { text, added } = withLabToken(before, () => 'e'.repeat(64));
    expect(added).toBe(true);
    expect(text).toBe(`# local\nRATE_LIMIT_SECRET=abc\nLAB_TOKEN=${'e'.repeat(64)}\n`);
    expect(withLabToken(text).added).toBe(false);
    expect(withoutLabToken(text)).toBe('# local\nRATE_LIMIT_SECRET=abc\n');
  });
});

describe('putSecrets with wrangler recorded (C9, step 5)', () => {
  function recorder(answer: (step: Step) => RunResult = () => ({ code: 0, stdout: 'Finished processing secrets', stderr: '' })) {
    const steps: Step[] = [];
    const lines: string[] = [];
    const run = async (step: Step) => {
      steps.push(step);
      return answer(step);
    };
    return { steps, lines, run, log: (line: string) => lines.push(line) };
  }

  it('each Worker gets one `secret bulk` with the values only on the standard input; no value is printed', async () => {
    const root = rootWith(`TELEGRAM_BOT_TOKEN=${BOT}\nTELEGRAM_CHAT_ID="${CHAT}"\n`);
    const made: string[] = [];
    const r = recorder();
    expect(await putSecrets({ root, mode: 'production', run: r.run, log: r.log, make: () => (made.push(makeSecret()), made.at(-1) as string) })).toBe(0);
    expect(r.steps.map((s) => s.args.join(' '))).toEqual([`secret bulk -c ${PRODUCTION.scanner.config}`, `secret bulk -c ${PRODUCTION.api.config}`]);
    expect(JSON.parse(r.steps[0]?.input ?? '')).toEqual({ RATE_LIMIT_SECRET: made[0], ALTCHA_HMAC_KEY: made[1] });
    expect(JSON.parse(r.steps[1]?.input ?? '')).toEqual({ TELEGRAM_BOT_TOKEN: BOT, TELEGRAM_CHAT_ID: CHAT });
    const printed = r.lines.join('\n');
    for (const value of [...made, BOT, CHAT]) {
      expect(printed).not.toContain(value);
      expect(r.steps.some((s) => s.args.join(' ').includes(value))).toBe(false);
    }
    for (const step of r.steps) {
      expect(step.capture).toBe(true);
      expect(step.env?.['WRANGLER_LOG_SANITIZE']).toBe('true');
      expect(step.env?.['WRANGLER_LOG_PATH']).toMatch(/wc-secrets-/);
    }
    expect(r.lines).toContain("wrangler's log of this run: 0 files, 0 hold a secret value; deleted.");
    expect(existsSync(r.steps[0]?.env?.['WRANGLER_LOG_PATH'] ?? '')).toBe(false);
  });

  it('without worker/.dev.vars: only the scan Worker, and one line about Telegram', async () => {
    const r = recorder();
    expect(await putSecrets({ root: rootWith(null), mode: 'production', run: r.run, log: r.log })).toBe(0);
    expect(r.steps).toHaveLength(1);
    expect(r.lines.filter((l) => l.startsWith('TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID: skipped'))).toHaveLength(1);
  });

  it('a value in the output of wrangler is not shown; a value in its log makes the command fail, and the log is deleted', async () => {
    const r = recorder((step) => {
      const values = Object.values(JSON.parse(step.input ?? '{}') as Record<string, string>);
      writeFileSync(join(step.env?.['WRANGLER_LOG_PATH'] ?? '', 'wrangler-test.log'), `BODY: ${values[0]}`);
      return { code: 0, stdout: `echo ${values[0]}`, stderr: '' };
    });
    expect(await putSecrets({ root: rootWith(null), mode: 'production', run: r.run, log: r.log })).toBe(1);
    expect(r.lines).toContain('  (the output of wrangler held a secret value and is not shown)');
    expect(r.lines).toContain("wrangler's log of this run: 1 files, 1 hold a secret value; deleted.");
    expect(existsSync(r.steps[0]?.env?.['WRANGLER_LOG_PATH'] ?? '')).toBe(false);
  });

  it('a failed `secret bulk` of the scan Worker stops it: the API Worker gets nothing', async () => {
    const r = recorder(() => ({ code: 1, stdout: '', stderr: 'Authentication error' }));
    const root = rootWith(`TELEGRAM_BOT_TOKEN=${BOT}\nTELEGRAM_CHAT_ID=${CHAT}\n`);
    expect(await putSecrets({ root, mode: 'production', run: r.run, log: r.log })).toBe(1);
    expect(r.steps).toHaveLength(1);
    expect(r.lines.join('\n')).not.toContain(BOT);
  });

  it('the lab without LAB_TOKEN sets nothing', async () => {
    const r = recorder();
    expect(await putSecrets({ root: rootWith('RATE_LIMIT_SECRET=abc\n'), mode: 'lab', run: r.run, log: r.log })).toBe(1);
    expect(r.steps).toEqual([]);
  });
});
