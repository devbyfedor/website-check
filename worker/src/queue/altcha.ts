import { createChallenge, verifySolution, type Challenge } from 'altcha-lib';
import { deriveKey } from 'altcha-lib/algorithms/web/pbkdf2';
import { parseAltchaPayload } from '../api/altcha-payload.ts';

/**
 * Session C3: bot protection of the start of a scan with ALTCHA (owner decision of 26.11.2026: the open-source
 * proof-of-work captcha, MIT licence, self-hosted on our own Workers; no ALTCHA Cloud, no Sentinel), with altcha-lib
 * 2.8.0 in the queue object, never in the API Worker (`docs/decisions.md`, C3).
 *
 * - A challenge (`GET /api/challenge`) is created here in the deterministic mode of the library: the object picks a
 *   counter at random, derives the key for it once (PBKDF2/SHA-256, `cost` iterations) and signs both the parameters and
 *   the derived key with HMAC-SHA-256 keys taken from the Worker secret `ALTCHA_HMAC_KEY`. The browser must try counters
 *   from 0 up to that counter to find the key (`counterMin` to `counterMax` derivations, spread over its workers).
 * - A solution is verified with two HMACs (the signature of the parameters and the key signature), no derivation: a few
 *   tenths of a millisecond in the object. It must not be expired (`ttlSeconds`), and it is accepted once: the nonce of
 *   the challenge is kept in the object's storage until the challenge expires, so a replay is refused.
 */

export interface AltchaSettings {
  algorithm: 'PBKDF2/SHA-256';
  /** PBKDF2 iterations per counter the browser tries. */
  cost: number;
  /** The counter of a challenge, picked uniformly from this range: the number of derivations the browser needs. */
  counterMin: number;
  counterMax: number;
  /** A challenge expires this long after it was created. */
  ttlSeconds: number;
}

/**
 * Production. Solving takes the browser `counter` derivations of `cost` iterations; calibrated in session C3 to 0.3 to
 * 1.5 s on the laptop with the CPU throttled 4× in Chrome (a slow phone), median of 10 runs (`docs/decisions.md`, C3).
 */
export const ALTCHA_SETTINGS: AltchaSettings = { algorithm: 'PBKDF2/SHA-256', cost: 1_000, counterMin: 500, counterMax: 1_000, ttlSeconds: 300 };

/**
 * Local `wrangler dev` only (the dev switch), for the integration tests that start scans from Node: a challenge of a
 * few derivations of one iteration, solved in milliseconds. Never on Cloudflare (the API refuses the dev switch there).
 */
export const DEV_ALTCHA_SETTINGS: AltchaSettings = { algorithm: 'PBKDF2/SHA-256', cost: 1, counterMin: 1, counterMax: 8, ttlSeconds: 300 };

/** The secret must be long enough not to be guessed (as `RATE_LIMIT_SECRET`). */
export const MIN_ALTCHA_KEY_LENGTH = 32;

/** The two HMAC keys of the library, separated by a label, from the one Worker secret. */
function secrets(key: string): { hmacSignatureSecret: string; hmacKeySignatureSecret: string } {
  return { hmacSignatureSecret: `altcha-challenge|${key}`, hmacKeySignatureSecret: `altcha-key|${key}` };
}

/** A uniform integer from `min` to `max` (both included) from the runtime's cryptographic generator. */
export function randomCounter(min: number, max: number, randomBytes: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): number {
  const span = max - min + 1;
  // Rejection sampling: no value of the range is more likely than another.
  const limit = Math.floor(0x1_0000_0000 / span) * span;
  for (;;) {
    const b = randomBytes(4);
    const n = (((b[0] ?? 0) << 24) | ((b[1] ?? 0) << 16) | ((b[2] ?? 0) << 8) | (b[3] ?? 0)) >>> 0;
    if (n < limit) return min + (n % span);
  }
}

/** A new signed challenge for the page (`now` in ms since 1970). `counter` only in tests. */
export function newAltchaChallenge(key: string, now: number, settings: AltchaSettings = ALTCHA_SETTINGS, counter?: number): Promise<Challenge> {
  return createChallenge({
    algorithm: settings.algorithm,
    cost: settings.cost,
    counter: counter ?? randomCounter(settings.counterMin, settings.counterMax),
    deriveKey,
    expiresAt: Math.floor(now / 1000) + settings.ttlSeconds,
    ...secrets(key),
  });
}

/** Where the nonces of accepted solutions are kept until their challenge expires: the object's storage (`KvStore`). */
export interface AltchaStore {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<boolean>;
  list<T>(options: { prefix: string; limit?: number }): Promise<Map<string, T>>;
}

export const ALTCHA_NONCE_PREFIX = 'altcha:';
/** Expired nonces are deleted with each accepted solution, at most this many at a time. */
const CLEANUP_BATCH = 50;

export interface ReplayGuard {
  /** True the first time a nonce is claimed before its challenge expires; false for every later claim. */
  claim(nonce: string, expiresAtMs: number, now: number): Promise<boolean>;
}

/**
 * The guard of the queue object. The nonce is marked in memory before the first await, so two starts with the same
 * solution at the same moment cannot both pass; the storage keeps it across a restart of the object.
 */
export function createReplayGuard(store: AltchaStore): ReplayGuard {
  const pending = new Set<string>();
  return {
    async claim(nonce, expiresAtMs, now) {
      if (pending.has(nonce)) return false;
      pending.add(nonce);
      try {
        const key = `${ALTCHA_NONCE_PREFIX}${nonce}`;
        if ((await store.get<number>(key)) !== undefined) return false;
        await store.put(key, expiresAtMs);
        // The nonces are few (one per accepted start in the last five minutes); the expired ones go with each new one.
        const old = await store.list<number>({ prefix: ALTCHA_NONCE_PREFIX, limit: CLEANUP_BATCH * 4 });
        const expired = [...old].filter(([, at]) => typeof at !== 'number' || at <= now).map(([k]) => k).slice(0, CLEANUP_BATCH);
        for (const k of expired) await store.delete(k);
        return true;
      } finally {
        pending.delete(nonce);
      }
    },
  };
}

/** Why a solution was refused, or `ok`. The visitor only ever learns "verification-failed" (403). */
export type AltchaVerdict = 'ok' | 'malformed' | 'expired' | 'invalid' | 'replayed';

/**
 * Verifies the solution of a start. `now` in ms since 1970. A challenge that claims to live longer than we ever sign it
 * for (plus a minute) is refused like a wrong one: it was not made by this object.
 */
export async function verifyAltcha(text: unknown, key: string, now: number, guard: ReplayGuard, settings: AltchaSettings = ALTCHA_SETTINGS): Promise<AltchaVerdict> {
  const payload = parseAltchaPayload(text);
  if (payload === null) return 'malformed';
  const p = payload.challenge.parameters;
  if (p.algorithm !== settings.algorithm) return 'invalid';
  const expiresAtMs = p.expiresAt * 1000;
  if (expiresAtMs <= now) return 'expired';
  if (expiresAtMs > now + (settings.ttlSeconds + 60) * 1000) return 'invalid';
  let verified: boolean;
  try {
    const result = await verifySolution({ challenge: payload.challenge, solution: payload.solution, deriveKey, ...secrets(key) });
    if (result.expired) return 'expired';
    verified = result.verified;
  } catch {
    return 'invalid';
  }
  if (!verified) return 'invalid';
  return (await guard.claim(p.nonce, expiresAtMs, now)) ? 'ok' : 'replayed';
}
