/**
 * Session C3: the form of an ALTCHA solution as the page sends it with a start (`{"url": "…", "altcha": "…"}`), checked
 * without the ALTCHA library. The API Worker refuses a start without a solution of this form before anything reaches the
 * queue object (no Durable Object request, no CPU of a check); only the queue object verifies a solution
 * (`worker/src/queue/altcha.ts`), so the API Worker imports no package (worker/test/api-bundle.test.ts).
 *
 * The payload is base64 of the JSON `{"challenge": {"parameters": {…}, "signature": "…"}, "solution": {"counter": n,
 * "derivedKey": "…"}}`: the challenge exactly as the queue object signed it (altcha-lib 2.8.0, deterministic mode with a
 * key signature, PBKDF2/SHA-256) and the counter the browser found with the key it derived.
 */

/** About 650 characters for our challenges; anything much longer is not ours. */
export const MAX_ALTCHA_PAYLOAD = 1_500;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/** A string of the form of a payload (base64, at most `MAX_ALTCHA_PAYLOAD` characters); says nothing about its content. */
export function isAltchaPayloadShape(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 16 && value.length <= MAX_ALTCHA_PAYLOAD && value.length % 4 === 0 && BASE64.test(value);
}

export interface AltchaParameters {
  algorithm: string;
  cost: number;
  expiresAt: number;
  keyLength: number;
  keyPrefix: string;
  keySignature: string;
  nonce: string;
  salt: string;
}

export interface AltchaPayload {
  challenge: { parameters: AltchaParameters; signature: string };
  solution: { counter: number; derivedKey: string };
}

/**
 * The payload of a solved challenge, as the page (web/lib/altcha.ts, the same three lines) and the Node tools send it: the
 * challenge as received, and only the counter and the derived key of the solution (not its time).
 */
export function encodeAltchaPayload(challenge: { parameters: unknown; signature?: string | undefined }, solution: { counter: number; derivedKey: string }): string {
  const json = JSON.stringify({ challenge: { parameters: challenge.parameters, signature: challenge.signature }, solution: { counter: solution.counter, derivedKey: solution.derivedKey } });
  return btoa(json);
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Exactly these keys, no other (a key of another kind is not a challenge of ours). */
const hasKeys = (v: Record<string, unknown>, keys: readonly string[]): boolean => Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
const isHex = (v: unknown, min: number, max: number): v is string => typeof v === 'string' && v.length >= min && v.length <= max && v.length % 2 === 0 && /^[0-9a-f]+$/.test(v);
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

const PARAMETER_KEYS = ['algorithm', 'cost', 'expiresAt', 'keyLength', 'keyPrefix', 'keySignature', 'nonce', 'salt'] as const;

/** The payload of a start, parsed and checked field by field; null for anything that is not of the form above. */
export function parseAltchaPayload(text: unknown): AltchaPayload | null {
  if (!isAltchaPayloadShape(text)) return null;
  let value: unknown;
  try {
    value = JSON.parse(atob(text));
  } catch {
    return null;
  }
  if (!isObject(value) || !hasKeys(value, ['challenge', 'solution'])) return null;
  const { challenge, solution } = value;
  if (!isObject(challenge) || !hasKeys(challenge, ['parameters', 'signature']) || !isHex(challenge.signature, 64, 64)) return null;
  const p = challenge.parameters;
  if (!isObject(p) || !hasKeys(p, PARAMETER_KEYS)) return null;
  if (typeof p.algorithm !== 'string' || p.algorithm.length > 32) return null;
  if (!isInt(p.cost, 1, 1_000_000) || !isInt(p.expiresAt, 1, 1e11) || !isInt(p.keyLength, 16, 64)) return null;
  if (!isHex(p.keyPrefix, 2, 128) || !isHex(p.keySignature, 64, 64) || !isHex(p.nonce, 32, 32) || !isHex(p.salt, 32, 32)) return null;
  if (!isObject(solution) || !hasKeys(solution, ['counter', 'derivedKey']) || !isInt(solution.counter, 0, 0xffffffff) || !isHex(solution.derivedKey, 32, 128)) return null;
  return {
    challenge: {
      parameters: { algorithm: p.algorithm, cost: p.cost, expiresAt: p.expiresAt, keyLength: p.keyLength, keyPrefix: p.keyPrefix, keySignature: p.keySignature, nonce: p.nonce, salt: p.salt },
      signature: challenge.signature,
    },
    solution: { counter: solution.counter, derivedKey: solution.derivedKey },
  };
}
