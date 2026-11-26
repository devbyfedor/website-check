import { solveChallengeWorkers, type Challenge } from 'altcha-lib';

// Session C3: the browser's part of ALTCHA on the start of a scan (owner decision of 26.11.2026; open source, altcha-lib
// 2.8.0 served from our own host). Invisible: after "Website prüfen" the page fetches a challenge of the queue object
// (`GET /api/challenge`), solves it in web workers of its own (`altcha-worker.ts`, a file of our build: the CSP allows
// workers from our own host only) and sends the solution with the start. Nothing is shown, nothing is stored, no cookie;
// the visitor sees "Prüfung wird gestartet" meanwhile (scan-form.tsx).

/** At most this many workers: about the same time on a phone and on a desktop, and no machine is kept busy. */
const MAX_WORKERS = 4;
/** A solution that takes longer than this is given up (a production challenge needs about a second on a slow phone). */
const SOLVE_TIMEOUT_MS = 30_000;
/** As every request of the pages (scan-api.ts). */
const FETCH_TIMEOUT_MS = 10_000;

const HEX = /^[0-9a-f]+$/;

/** The challenge of the API, checked by its shape before a worker sees it; null for anything else. */
export function parseChallenge(value: unknown): Challenge | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const p = v.parameters as Record<string, unknown> | undefined;
  if (typeof v.signature !== 'string' || !HEX.test(v.signature) || typeof p !== 'object' || p === null) return null;
  const hex = (x: unknown, n: number): boolean => typeof x === 'string' && x.length <= n && x.length % 2 === 0 && x.length > 0 && HEX.test(x);
  const int = (x: unknown, max: number): boolean => typeof x === 'number' && Number.isInteger(x) && x > 0 && x <= max;
  if (p.algorithm !== 'PBKDF2/SHA-256' || !int(p.cost, 1_000_000) || !int(p.keyLength, 64) || !int(p.expiresAt, 1e11)) return null;
  if (!hex(p.nonce, 64) || !hex(p.salt, 64) || !hex(p.keyPrefix, 128) || !hex(p.keySignature, 128)) return null;
  return { parameters: { algorithm: p.algorithm, cost: p.cost as number, expiresAt: p.expiresAt as number, keyLength: p.keyLength as number, keyPrefix: p.keyPrefix as string, keySignature: p.keySignature as string, nonce: p.nonce as string, salt: p.salt as string }, signature: v.signature };
}

/** The payload of a start (the same form as `encodeAltchaPayload` of worker/src/api/altcha-payload.ts). */
export function payloadOf(challenge: Challenge, solution: { counter: number; derivedKey: string }): string {
  return btoa(JSON.stringify({ challenge: { parameters: challenge.parameters, signature: challenge.signature }, solution: { counter: solution.counter, derivedKey: solution.derivedKey } }));
}

/** `no-answer`: no connection; `refused`: the API answered the challenge with a refusal; `unsolved`: the browser found none. */
export type ChallengeResult = { ok: true; payload: string } | { ok: false; reason: 'no-answer' } | { ok: false; reason: 'unsolved' } | { ok: false; reason: 'refused'; response: Response };

function timeout(ms: number): { signal?: AbortSignal } {
  return typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? { signal: AbortSignal.timeout(ms) } : {};
}

/** Fetches a challenge and solves it; a refusal of the API (a limit, our error) comes back as it is, so the form can say why. */
export async function solveStartChallenge(): Promise<ChallengeResult> {
  let response: Response;
  try {
    response = await fetch('/api/challenge', { cache: 'no-store', ...timeout(FETCH_TIMEOUT_MS) });
  } catch {
    return { ok: false, reason: 'no-answer' };
  }
  if (response.status !== 200) return { ok: false, reason: 'refused', response };
  let challenge: Challenge | null;
  try {
    challenge = parseChallenge(await response.json());
  } catch {
    challenge = null;
  }
  if (challenge === null || typeof Worker !== 'function' || typeof crypto === 'undefined' || crypto.subtle === undefined) return { ok: false, reason: 'unsolved' };
  try {
    const concurrency = Math.max(1, Math.min(MAX_WORKERS, navigator.hardwareConcurrency || 2));
    const solution = await solveChallengeWorkers({
      challenge,
      concurrency,
      timeout: SOLVE_TIMEOUT_MS,
      createWorker: () => new Worker(new URL('./altcha-worker.ts', import.meta.url), { type: 'module', name: 'altcha' }),
    });
    return solution === null ? { ok: false, reason: 'unsolved' } : { ok: true, payload: payloadOf(challenge, solution) };
  } catch {
    return { ok: false, reason: 'unsolved' };
  }
}
