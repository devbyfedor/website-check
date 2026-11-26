import { describe, expect, it } from 'vitest';
import { payloadOf as nodePayloadOf, solveAltcha } from '../../scanner/src/local/altcha-client';
import { encodeAltchaPayload, parseAltchaPayload } from '../../worker/src/api/altcha-payload';
import { DEV_ALTCHA_SETTINGS, newAltchaChallenge, verifyAltcha, createReplayGuard } from '../../worker/src/queue/altcha';
import { MemoryKv } from '../../worker/src/queue/core';
import { parseChallenge, payloadOf } from '../lib/altcha';
import { refusalOf } from '../lib/scan-api';
import { formMessage } from '../lib/form-view';
import { SCAN_TEXTS } from '../lib/scan-texts';

// Session C3: the page's part of ALTCHA. The page, the Node tools and the queue object write and read the same payload.

const KEY = 'altcha-key-of-the-web-tests-only-0123456789';

describe('ALTCHA in the page', () => {
  it('the page, the Node tools and the server write the same payload, and the queue object accepts it', async () => {
    const challenge = await newAltchaChallenge(KEY, Date.now(), DEV_ALTCHA_SETTINGS, 2);
    const solution = { counter: 2, derivedKey: 'ab'.repeat(32) };
    expect(payloadOf(challenge, solution)).toBe(encodeAltchaPayload(challenge, solution));
    expect(nodePayloadOf(challenge, solution)).toBe(encodeAltchaPayload(challenge, solution));
    const solved = await solveAltcha(challenge);
    expect(parseAltchaPayload(solved)?.solution.counter).toBe(2);
    expect(await verifyAltcha(solved, KEY, Date.now(), createReplayGuard(new MemoryKv()), DEV_ALTCHA_SETTINGS)).toBe('ok');
  });

  it('takes only a challenge of our form before a worker sees it', async () => {
    const challenge = await newAltchaChallenge(KEY, Date.now());
    expect(parseChallenge(JSON.parse(JSON.stringify(challenge)))).toEqual(challenge);
    for (const bad of [null, [], {}, { ...challenge, signature: 'XYZ' }, { ...challenge, parameters: { ...challenge.parameters, algorithm: 'SHA-256' } }, { ...challenge, parameters: { ...challenge.parameters, cost: 0 } }, { ...challenge, parameters: { ...challenge.parameters, nonce: 'zz' } }]) {
      expect(parseChallenge(bad), JSON.stringify(bad).slice(0, 80)).toBeNull();
    }
  });

  it('a refused solution (403) and a refused challenge (429 of the limits) have their messages', () => {
    expect(refusalOf(403, null, { error: 'verification-failed' })).toEqual({ kind: 'verification' });
    expect(formMessage({ problem: { kind: 'verification' }, at: 0 })).toBe(SCAN_TEXTS.form.verification);
    expect(refusalOf(429, '180', { error: 'rate-limited', limit: 'starts', retryAfterSeconds: 180 })).toEqual({ kind: 'rate', limit: 'starts', retryAfter: 180 });
    // A 403 of anything else is our error, as before.
    expect(refusalOf(403, null, { error: 'forbidden' })).toEqual({ kind: 'ours', retryAfter: null });
  });
});
