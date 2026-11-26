import { solveChallenge, type Challenge } from 'altcha-lib';
import { deriveKey } from 'altcha-lib/algorithms/web/pbkdf2';
import { encodeAltchaPayload } from '../src/api/altcha-payload.ts';
import { DEV_ALTCHA_SETTINGS, newAltchaChallenge, type AltchaSettings } from '../src/queue/altcha.ts';

/**
 * Session C3: ALTCHA solutions for the unit tests. The key below is the `ALTCHA_HMAC_KEY` of the tests' queue objects; a
 * challenge signed with it is a challenge of that object, so the tests make easy ones (one PBKDF2 iteration, a counter of
 * a few) and solve them in Node in milliseconds. The object verifies them as any other.
 */

export const ALTCHA_KEY = 'altcha-key-of-the-unit-tests-only-0123456789';

/**
 * A string of the form the API Worker checks (base64, short): enough for the tests whose start does not go through the
 * queue object (the API with `startScan` in place of the object). The object would refuse it ("malformed").
 */
export const ALTCHA_SHAPE = 'eyJub3QiOiJhIHNvbHV0aW9uIn0=';

export async function solve(challenge: Challenge): Promise<string> {
  const solution = await solveChallenge({ challenge, deriveKey, timeout: 30_000 });
  if (solution === null) throw new Error('no ALTCHA solution');
  return encodeAltchaPayload(challenge, solution);
}

/** A solved payload of a challenge made `now` (ms) with `key`, easy unless the settings say otherwise. */
export async function solvedPayload(options: { key?: string; now?: number; settings?: AltchaSettings; counter?: number } = {}): Promise<string> {
  const settings = options.settings ?? DEV_ALTCHA_SETTINGS;
  return solve(await newAltchaChallenge(options.key ?? ALTCHA_KEY, options.now ?? Date.now(), settings, options.counter ?? 3));
}
