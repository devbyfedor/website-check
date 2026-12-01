/**
 * Session C3: limits of their own for the calls of a visitor that the budget of the start (`rate-limit.ts`: 5 scans per
 * hour and 15 per day, 20 starts per hour and 60 per day, kept in D1 by the queue object) does not count, or counts only
 * after the queue object was asked:
 *
 * - `read`: the status and the report of a scan (`GET /api/scans/{id}` and `/report`). The scan screen asks for the
 *   status every 2 s while its tab is visible, so three open tabs of one visitor make 1.5 requests a second; the bucket
 *   refills 2 a second and holds 60, so they are never refused, and neither is a fourth tab.
 * - `cancel`: "Prüfung abbrechen" (`POST /api/scans/{id}/cancel`), one request to the queue object each.
 * - `start`: the challenge (`GET /api/challenge`) and the start (`POST /api/scans`) before they reach the queue object;
 *   a visitor needs two for one scan (and two for one lead: the challenge counts here, the lead below).
 * - `lead` (session C5): the lead form (`POST /api/leads`), three at once, then one every 20 s, so it is full again after a
 *   minute like the others; the real limit of a visitor is the one of the queue object in D1 (3 per hour, 5 per day).
 *
 * Token buckets in the memory of the API Worker's isolate, by the visitor key of the connection (an IPv4 address or the
 * /56 of an IPv6 address, `visitorKeyOf`), which is kept nowhere else: never in D1, a log or an answer; a bucket that is
 * full again is the same as no bucket and is dropped. A refused call costs no D1 read and no request to the queue object.
 * The count is per isolate (Cloudflare may run several, in several places), so it brakes one client that floods; the
 * budget of the start in D1 stays the visitor's real limit. Not a paid product: the Rate Limiting binding of Workers is
 * not documented as part of the free plan (`docs/decisions.md`, C3).
 */

export interface Bucket {
  capacity: number;
  /** Tokens added per second. */
  perSecond: number;
}

export const VISITOR_LIMITS = {
  read: { capacity: 60, perSecond: 2 },
  cancel: { capacity: 6, perSecond: 0.1 },
  start: { capacity: 20, perSecond: 1 / 3 },
  lead: { capacity: 3, perSecond: 1 / 20 },
} as const satisfies Record<string, Bucket>;

export type LimitKind = keyof typeof VISITOR_LIMITS;

export type LimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

/** At most this many buckets are kept; the one used longest ago goes first. */
const MAX_BUCKETS = 10_000;

export class VisitorLimiter {
  readonly #limits: Record<LimitKind, Bucket>;
  readonly #max: number;
  /** The longest time a bucket of any kind needs to fill up from empty: a bucket unused that long is full. */
  readonly #refillMs: number;
  /** In the order of their last use (a Map keeps the order of insertion; a used bucket is put back at the end). */
  readonly #buckets = new Map<string, { tokens: number; at: number }>();

  constructor(limits: Record<LimitKind, Bucket> = VISITOR_LIMITS, maxBuckets = MAX_BUCKETS) {
    this.#limits = limits;
    this.#max = maxBuckets;
    this.#refillMs = Math.max(...Object.values(limits).map((l) => Math.ceil((l.capacity / l.perSecond) * 1000)));
  }

  /** Takes one token of the visitor's bucket of this kind at `now` (ms); a refusal says when the next token is there. */
  take(kind: LimitKind, visitor: string, now: number): LimitResult {
    const limit = this.#limits[kind];
    const key = `${kind}|${visitor}`;
    const last = this.#buckets.get(key);
    const tokens = last === undefined ? limit.capacity : Math.min(limit.capacity, last.tokens + (Math.max(0, now - last.at) / 1000) * limit.perSecond);
    this.#buckets.delete(key);
    this.#dropFull(now);
    if (tokens < 1) {
      this.#buckets.set(key, { tokens, at: now });
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((1 - tokens) / limit.perSecond)) };
    }
    this.#buckets.set(key, { tokens: tokens - 1, at: now });
    this.#prune(now);
    return { allowed: true };
  }

  /** How many buckets are kept (tests). */
  get size(): number {
    return this.#buckets.size;
  }

  /**
   * Session C4 (the Datenschutzerklärung): the buckets unused for the longest refill time (60 s with the limits of
   * production) are full again, so they are dropped at the next call of any visitor (before, only above 10,000 buckets):
   * a minute after a visitor's last call the key has no effect any more and goes with the next call to this isolate, at
   * the latest with the isolate. The Map is in the order of the last use, so only its oldest entries are looked at.
   */
  #dropFull(now: number): void {
    for (const [key, bucket] of this.#buckets) {
      if (now - bucket.at < this.#refillMs) break;
      this.#buckets.delete(key);
    }
  }

  #prune(now: number): void {
    if (this.#buckets.size <= this.#max) return;
    // First the buckets that are full again (they are the same as none), then the ones used longest ago.
    for (const [key, bucket] of this.#buckets) {
      const kind = key.slice(0, key.indexOf('|')) as LimitKind;
      const limit = this.#limits[kind];
      if (bucket.tokens + ((now - bucket.at) / 1000) * limit.perSecond >= limit.capacity) this.#buckets.delete(key);
    }
    for (const key of this.#buckets.keys()) {
      if (this.#buckets.size <= this.#max) break;
      this.#buckets.delete(key);
    }
  }
}
