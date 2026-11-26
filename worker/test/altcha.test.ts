import { deriveKey } from 'altcha-lib/algorithms/web/pbkdf2';
import { describe, expect, it } from 'vitest';
import { encodeAltchaPayload, isAltchaPayloadShape, MAX_ALTCHA_PAYLOAD, parseAltchaPayload } from '../src/api/altcha-payload.ts';
import { MemoryKv } from '../src/queue/core.ts';
import { ALTCHA_NONCE_PREFIX, ALTCHA_SETTINGS, createReplayGuard, DEV_ALTCHA_SETTINGS, newAltchaChallenge, randomCounter, verifyAltcha } from '../src/queue/altcha.ts';
import { ALTCHA_KEY, solve, solvedPayload } from './altcha-helpers.ts';

/**
 * Session C3: ALTCHA on the start of a scan (owner decision of 26.11.2026). The pieces without the queue object: the form
 * of a payload (the API Worker's check), the challenge of the object, its verification and the replay guard. The same
 * cases through the production queue object and the API are in queue-object.test.ts and api-altcha.test.ts.
 */

const hexBytes = (hex: string): Uint8Array => new Uint8Array((hex.match(/../g) ?? []).map((b) => parseInt(b, 16)));
/** The key the browser derives for `counter`: PBKDF2 of the nonce with the counter as 32 bits big-endian, over the salt. */
async function keyFor(parameters: Record<string, unknown>, counter: number): Promise<string> {
  const nonce = hexBytes(String(parameters.nonce));
  const password = new Uint8Array(nonce.length + 4);
  password.set(nonce, 0);
  new DataView(password.buffer).setUint32(nonce.length, counter, false);
  const { derivedKey } = await deriveKey(parameters as never, hexBytes(String(parameters.salt)), password);
  return [...derivedKey].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const decode = (payload: string): { challenge: { parameters: Record<string, unknown>; signature: string }; solution: { counter: number; derivedKey: string } } => JSON.parse(atob(payload));
const encode = (value: unknown): string => btoa(JSON.stringify(value));

describe('the challenge of the queue object (altcha-lib 2.8.0, deterministic mode, PBKDF2/SHA-256)', () => {
  it('production: 1,000 iterations per counter, a counter from 750 to 1,500, five minutes, signed parameters and key', async () => {
    expect(ALTCHA_SETTINGS).toEqual({ algorithm: 'PBKDF2/SHA-256', cost: 1_000, counterMin: 750, counterMax: 1_500, ttlSeconds: 300 });
    const now = Date.UTC(2026, 10, 26, 12, 0, 0);
    const challenge = await newAltchaChallenge(ALTCHA_KEY, now);
    expect(Object.keys(challenge.parameters).sort()).toEqual(['algorithm', 'cost', 'expiresAt', 'keyLength', 'keyPrefix', 'keySignature', 'nonce', 'salt']);
    expect(challenge.parameters).toMatchObject({ algorithm: 'PBKDF2/SHA-256', cost: 1_000, keyLength: 32, expiresAt: now / 1000 + 300 });
    expect(challenge.parameters.keyPrefix).toMatch(/^[0-9a-f]{32}$/);
    expect(challenge.signature).toMatch(/^[0-9a-f]{64}$/);
    // The counter itself is not in the challenge: only the browser's search finds it.
    expect(JSON.stringify(challenge)).not.toMatch(/counter/);
  });

  it('a counter is uniform over its range, both ends included', () => {
    let calls = 0;
    // 0xffffffff is above the last whole multiple of the span and is drawn again (no bias).
    const bytes = [[255, 255, 255, 255], [0, 0, 0, 0], [0, 0, 0, 5]];
    const random = () => new Uint8Array(bytes[calls++ % bytes.length]!);
    expect(randomCounter(500, 1_000, random)).toBe(500);
    expect(randomCounter(500, 1_000, random)).toBe(505);
    const seen = new Set<number>();
    for (let i = 0; i < 3_000; i += 1) seen.add(randomCounter(1, 8));
    expect([...seen].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe('the form of a payload (checked by the API Worker without the library)', () => {
  it('a solved payload passes, and is short enough for the start', async () => {
    const payload = await solvedPayload();
    expect(isAltchaPayloadShape(payload)).toBe(true);
    expect(payload.length).toBeLessThan(MAX_ALTCHA_PAYLOAD);
    expect(parseAltchaPayload(payload)?.solution.counter).toBe(3);
    // The production challenge is as long as an easy one: only numbers differ.
    const production = await newAltchaChallenge(ALTCHA_KEY, Date.now());
    expect(encodeAltchaPayload(production, { counter: 1_500, derivedKey: 'ab'.repeat(32) }).length).toBeLessThan(MAX_ALTCHA_PAYLOAD);
  });

  it('anything else is refused: not a string, not base64, too long, not JSON, other or missing fields', async () => {
    const good = decode(await solvedPayload());
    for (const bad of [undefined, null, 42, '', 'abc', '!!!!', 'A'.repeat(MAX_ALTCHA_PAYLOAD + 4)]) expect(isAltchaPayloadShape(bad), String(bad)).toBe(false);
    const cases: unknown[] = [
      'not json at all',
      [good],
      { ...good, extra: 1 },
      { challenge: good.challenge },
      { ...good, challenge: { ...good.challenge, signature: 'zz' } },
      { ...good, challenge: { ...good.challenge, parameters: { ...good.challenge.parameters, data: { a: 1 } } } },
      { ...good, challenge: { ...good.challenge, parameters: { ...good.challenge.parameters, cost: -1 } } },
      { ...good, challenge: { ...good.challenge, parameters: { ...good.challenge.parameters, nonce: 'XYZ' } } },
      { ...good, solution: { ...good.solution, counter: 1.5 } },
      { ...good, solution: { ...good.solution, derivedKey: 'G'.repeat(64) } },
      { ...good, solution: { ...good.solution, time: 12 } },
    ];
    for (const value of cases) expect(parseAltchaPayload(typeof value === 'string' ? btoa(value) : encode(value)), JSON.stringify(value).slice(0, 80)).toBeNull();
  });
});

describe('verifyAltcha: a start without a solution, with a wrong one, with an expired one and with a replayed one is refused; a valid one is accepted once', () => {
  const guard = () => createReplayGuard(new MemoryKv());

  it('a valid solution is accepted once, its replay is refused', async () => {
    const g = guard();
    const payload = await solvedPayload();
    expect(await verifyAltcha(payload, ALTCHA_KEY, Date.now(), g, DEV_ALTCHA_SETTINGS)).toBe('ok');
    expect(await verifyAltcha(payload, ALTCHA_KEY, Date.now(), g, DEV_ALTCHA_SETTINGS)).toBe('replayed');
    // The same solution written again (the same JSON, encoded anew) is the same challenge: refused too.
    expect(await verifyAltcha(encode(decode(payload)), ALTCHA_KEY, Date.now(), g, DEV_ALTCHA_SETTINGS)).toBe('replayed');
  });

  it('a production challenge solved in Node is accepted (the settings of a challenge are inside its signature)', async () => {
    const payload = await solve(await newAltchaChallenge(ALTCHA_KEY, Date.now(), ALTCHA_SETTINGS, 751));
    expect(decode(payload).solution.counter).toBe(751);
    expect(await verifyAltcha(payload, ALTCHA_KEY, Date.now(), guard())).toBe('ok');
  });

  it('no solution, or not a solution', async () => {
    for (const none of [undefined, null, '', 'A'.repeat(64), btoa('{}')]) expect(await verifyAltcha(none, ALTCHA_KEY, Date.now(), guard()), String(none)).toBe('malformed');
  });

  it('a wrong solution: another key, another counter, a changed parameter, a forged signature, another secret', async () => {
    const good = decode(await solvedPayload({ counter: 5 }));
    const wrongKey = { ...good, solution: { ...good.solution, derivedKey: `${good.solution.derivedKey.slice(0, -2)}${good.solution.derivedKey.endsWith('00') ? '01' : '00'}` } };
    expect(await verifyAltcha(encode(wrongKey), ALTCHA_KEY, Date.now(), guard(), DEV_ALTCHA_SETTINGS)).toBe('invalid');
    // The key of counter 4 of the same challenge is not the key of counter 5 (the key signature is of the right one).
    const four = { ...good, solution: { counter: 4, derivedKey: await keyFor(good.challenge.parameters, 4) } };
    expect(four.solution.derivedKey).not.toBe(good.solution.derivedKey);
    expect(await verifyAltcha(encode(four), ALTCHA_KEY, Date.now(), guard(), DEV_ALTCHA_SETTINGS)).toBe('invalid');
    // The key of another challenge does not fit either.
    const other = decode(await solvedPayload({ counter: 5 }));
    expect(await verifyAltcha(encode({ ...good, solution: other.solution }), ALTCHA_KEY, Date.now(), guard(), DEV_ALTCHA_SETTINGS)).toBe('invalid');
    const easier = { ...good, challenge: { ...good.challenge, parameters: { ...good.challenge.parameters, cost: 2 } } };
    expect(await verifyAltcha(encode(easier), ALTCHA_KEY, Date.now(), guard(), DEV_ALTCHA_SETTINGS)).toBe('invalid');
    const forged = { ...good, challenge: { ...good.challenge, signature: '0'.repeat(64) } };
    expect(await verifyAltcha(encode(forged), ALTCHA_KEY, Date.now(), guard(), DEV_ALTCHA_SETTINGS)).toBe('invalid');
    expect(await verifyAltcha(encode(good), `${ALTCHA_KEY}-another`, Date.now(), guard(), DEV_ALTCHA_SETTINGS)).toBe('invalid');
    // Another algorithm is never ours.
    const sha = { ...good, challenge: { ...good.challenge, parameters: { ...good.challenge.parameters, algorithm: 'SHA-256' } } };
    expect(await verifyAltcha(encode(sha), ALTCHA_KEY, Date.now(), guard(), DEV_ALTCHA_SETTINGS)).toBe('invalid');
  });

  it('an expired solution: made more than five minutes ago, or expiring now; and one that claims to live longer than we sign', async () => {
    const now = Date.now();
    expect(await verifyAltcha(await solvedPayload({ now: now - 301_000 }), ALTCHA_KEY, now, guard(), DEV_ALTCHA_SETTINGS)).toBe('expired');
    const fresh = await solvedPayload({ now });
    expect(await verifyAltcha(fresh, ALTCHA_KEY, now + 300_000, guard(), DEV_ALTCHA_SETTINGS)).toBe('expired');
    expect(await verifyAltcha(fresh, ALTCHA_KEY, now + 299_000, guard(), DEV_ALTCHA_SETTINGS)).toBe('ok');
    const long = await solvedPayload({ now, settings: { ...DEV_ALTCHA_SETTINGS, ttlSeconds: 3_600 } });
    expect(await verifyAltcha(long, ALTCHA_KEY, now, guard(), DEV_ALTCHA_SETTINGS)).toBe('invalid');
  });
});

describe('the replay guard of the queue object', () => {
  it('two claims of one nonce at the same moment: one passes', async () => {
    const g = createReplayGuard(new MemoryKv());
    const now = Date.now();
    const results = await Promise.all([g.claim('ab'.repeat(16), now + 60_000, now), g.claim('ab'.repeat(16), now + 60_000, now)]);
    expect(results.sort()).toEqual([false, true]);
  });

  it('a claim is kept in the storage: a new guard (a restarted object) refuses it too', async () => {
    const store = new MemoryKv();
    const now = Date.now();
    expect(await createReplayGuard(store).claim('cd'.repeat(16), now + 60_000, now)).toBe(true);
    expect(await createReplayGuard(store).claim('cd'.repeat(16), now + 60_000, now)).toBe(false);
  });

  it('expired nonces are deleted with the next accepted one, fresh ones stay', async () => {
    const store = new MemoryKv();
    const g = createReplayGuard(store);
    const now = Date.now();
    await g.claim('01'.repeat(16), now + 1_000, now);
    await g.claim('02'.repeat(16), now + 300_000, now);
    await g.claim('03'.repeat(16), now + 300_000, now + 2_000);
    expect([...(await store.list({ prefix: ALTCHA_NONCE_PREFIX })).keys()]).toEqual([`${ALTCHA_NONCE_PREFIX}${'02'.repeat(16)}`, `${ALTCHA_NONCE_PREFIX}${'03'.repeat(16)}`]);
  });
});
