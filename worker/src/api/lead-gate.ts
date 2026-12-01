import { answer, errorAnswer, type Answer } from './answers.ts';
import { LEAD_LIMIT, MIN_SECRET_LENGTH, rateVisitor, saltOfDay, takeLead, type LeadLimits } from './rate-limit.ts';

/**
 * Session C5: the gate of a lead in the queue object, after its ALTCHA solution was accepted there (`POST /lead-gate` of
 * `worker/src/queue/object.ts`; the check of a solution runs where it fits the CPU, as for the start, `docs/decisions.md`
 * C3): the visitor's own limit of leads (`LEAD_LIMIT`, 3 per hour and 5 per UTC day), counted in the same encrypted state
 * of the day as the starts, by the visitor hash with `RATE_LIMIT_SECRET`, which only the scan Worker has. The lead itself
 * never reaches the queue object: the API Worker stores it in D1 after this answer.
 *
 *   200 {ok: true}                                          the visitor may send it (one lead counted)
 *   429 {error: "rate-limited", limit: "leads", retryAfterSeconds}
 *   503 {error: "not-configured"}                           no secret: nothing can be counted (fail closed, as the start)
 */

export interface LeadGateDeps {
  db: D1Database;
  secret: string | undefined;
  randomBytes?: (n: number) => Uint8Array;
  limits?: LeadLimits;
}

const cryptoRandomBytes = (n: number): Uint8Array => crypto.getRandomValues(new Uint8Array(n));

/** The visitor key as `visitorKeyOf` gives it (an IPv4 address, an IPv6 /56 or "unknown"); anything else is not ours. */
const VISITOR = /^(4:\d{1,10}|6:[0-9a-f:]{1,40}\/56|unknown)$/;

export const isVisitorKey = (value: unknown): value is string => typeof value === 'string' && VISITOR.test(value);

export async function leadGate(visitorKey: string, deps: LeadGateDeps, now: number): Promise<Answer> {
  if (deps.secret === undefined || deps.secret.length < MIN_SECRET_LENGTH) return errorAnswer(503, 'not-configured');
  const salt = await saltOfDay(deps.db, now, deps.randomBytes ?? cryptoRandomBytes);
  const visitor = await rateVisitor(deps.secret, salt, visitorKey);
  const result = await takeLead(deps.db, visitor, now, deps.limits ?? { perHour: LEAD_LIMIT.hour, perDay: LEAD_LIMIT.day });
  if (!result.allowed) return errorAnswer(429, 'rate-limited', { limit: result.limit, retryAfterSeconds: result.retryAfterSeconds }, result.retryAfterSeconds);
  return answer(200, { ok: true });
}
