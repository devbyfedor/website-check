// Session C3: the ALTCHA solution of a start for Node tools that start a scan without a browser (the integration tests
// on plain `wrangler dev`, `npm run self-scan`, the lab drivers): fetches the challenge of our API and solves it in this
// process with the Web Crypto of Node (altcha-lib 2.8.0, the same solver the page runs in its web workers). The payload
// is written as the page writes it (web/lib/altcha.ts; a unit test compares the encoders, worker/test/altcha-encoders.test.ts).
import { solveChallenge, type Challenge } from 'altcha-lib';
import { deriveKey } from 'altcha-lib/algorithms/web/pbkdf2';

/** The payload of a solved challenge: the challenge as received, the counter and the derived key. */
export function payloadOf(challenge: Challenge, solution: { counter: number; derivedKey: string }): string {
  return btoa(JSON.stringify({ challenge: { parameters: challenge.parameters, signature: challenge.signature }, solution: { counter: solution.counter, derivedKey: solution.derivedKey } }));
}

/** Solves a challenge of our API (a production one takes about a second here). */
export async function solveAltcha(challenge: Challenge): Promise<string> {
  const solution = await solveChallenge({ challenge, deriveKey, timeout: 60_000 });
  if (solution === null) throw new Error('ALTCHA: no solution within 60 s');
  return payloadOf(challenge, solution);
}

/** `GET {origin}/api/challenge` and its solution; `headers` for a lab Worker (its token). */
export async function fetchAltchaPayload(origin: string, headers: Record<string, string> = {}): Promise<string> {
  const response = await fetch(`${origin}/api/challenge`, { headers });
  const text = await response.text();
  if (response.status !== 200) throw new Error(`GET /api/challenge: HTTP ${response.status} ${text.slice(0, 200)}`);
  return solveAltcha(JSON.parse(text) as Challenge);
}
