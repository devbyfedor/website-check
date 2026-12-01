import { LEAD_FIELDS, parseLead, type LeadField, type LeadProblem } from '@website-check/scanner/lead';
import { solveStartChallenge } from './altcha';
import { refusalOf, retryAfterOf } from './scan-api';

// Session C5: the lead form's call of the API (`POST /api/leads` of the API Worker). The page checks the fields by the same
// rules as the API (`@website-check/scanner/lead`) before anything leaves the browser; then, as for the start of a scan,
// it fetches an ALTCHA challenge and solves it (altcha.ts), and sends the lead with the solution. Nothing of the answer is
// shown but the message of its code.

export interface LeadValues {
  name: string;
  email: string;
  website: string;
  message: string;
  /** The id of the report the visitor came from (`/anfrage?bericht=…`), or null. */
  report: string | null;
}

/**
 * Why a lead was not taken: the fields (also the API's 400 `invalid-lead`), the visitor's limit of leads or of the
 * challenges (`rate`), the cap of the day of all visitors (`busy`), a refused ALTCHA solution, our error or no connection.
 */
export type LeadRefusal =
  | { kind: 'fields'; problems: LeadProblem[] }
  | { kind: 'rate'; retryAfter: number | null }
  | { kind: 'busy'; retryAfter: number | null }
  | { kind: 'verification' }
  | { kind: 'ours'; retryAfter: number | null };

const TIMEOUT_MS = 10_000;
const PROBLEMS = ['empty', 'too-long', 'invalid'] as const;

function timeout(ms: number): { signal?: AbortSignal } {
  return typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? { signal: AbortSignal.timeout(ms) } : {};
}

async function json(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/** The problems of a 400 `invalid-lead`, each checked; the report's id (`report`) is our fault, so it is no field problem. */
function problemsOf(body: unknown): LeadProblem[] | null {
  const list = typeof body === 'object' && body !== null ? (body as { problems?: unknown }).problems : undefined;
  if (!Array.isArray(list)) return null;
  const out: LeadProblem[] = [];
  for (const p of list) {
    const field = (p as { field?: unknown } | null)?.field;
    const problem = (p as { problem?: unknown } | null)?.problem;
    if (!LEAD_FIELDS.includes(field as LeadField) || !PROBLEMS.includes(problem as (typeof PROBLEMS)[number])) continue;
    out.push({ field: field as LeadField, problem: problem as (typeof PROBLEMS)[number] });
  }
  return out.length > 0 ? out : null;
}

/** The refusal of a lead from the status, the `Retry-After` header and the body of the answer. */
export function leadRefusalOf(status: number, retryAfterHeader: string | null, body: unknown): LeadRefusal {
  const b = typeof body === 'object' && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  const code = typeof b?.error === 'string' ? b.error : null;
  const retryAfter = retryAfterOf(retryAfterHeader, b);
  if (status === 400 && code === 'invalid-lead') {
    const problems = problemsOf(b);
    return problems === null ? { kind: 'ours', retryAfter: null } : { kind: 'fields', problems };
  }
  if (status === 429 && code === 'rate-limited') return { kind: 'rate', retryAfter };
  if (status === 503 && code === 'daily-limit') return { kind: 'busy', retryAfter };
  if (status === 403 && code === 'verification-failed') return { kind: 'verification' };
  return { kind: 'ours', retryAfter };
}

/** The fields as the page would send them: the problems found in the browser, or null. */
export function localProblems(values: LeadValues): LeadProblem[] | null {
  const checked = parseLead(values);
  return checked.ok ? null : checked.problems.filter((p) => p.field !== 'report');
}

/** Checks, solves the challenge and sends the lead. */
export async function sendLead(values: LeadValues): Promise<{ ok: true } | { ok: false; refusal: LeadRefusal }> {
  const checked = parseLead(values);
  if (!checked.ok) {
    const problems = checked.problems.filter((p) => p.field !== 'report');
    // Only the report's id can be wrong without a field problem: the page read it from its own address, so it is left out.
    if (problems.length > 0) return { ok: false, refusal: { kind: 'fields', problems } };
    return sendLead({ ...values, report: null });
  }
  const solved = await solveStartChallenge();
  if (!solved.ok) {
    if (solved.reason === 'no-answer') return { ok: false, refusal: { kind: 'ours', retryAfter: null } };
    if (solved.reason === 'unsolved') return { ok: false, refusal: { kind: 'verification' } };
    // The challenge counts in the visitor's limit of starts (C3): a refusal there is a limit, a day cap or our error.
    const refusal = refusalOf(solved.response.status, solved.response.headers.get('retry-after'), await json(solved.response));
    if (refusal.kind === 'rate') return { ok: false, refusal: { kind: 'rate', retryAfter: refusal.retryAfter } };
    if (refusal.kind === 'busy') return { ok: false, refusal: { kind: 'busy', retryAfter: refusal.retryAfter } };
    return { ok: false, refusal: { kind: 'ours', retryAfter: refusal.kind === 'ours' ? refusal.retryAfter : null } };
  }
  let response: Response;
  try {
    response = await fetch('/api/leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...checked.lead, altcha: solved.payload }), ...timeout(TIMEOUT_MS) });
  } catch {
    return { ok: false, refusal: { kind: 'ours', retryAfter: null } };
  }
  if (response.status === 201) return { ok: true };
  return { ok: false, refusal: leadRefusalOf(response.status, response.headers.get('retry-after'), await json(response)) };
}
