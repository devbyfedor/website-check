import { LEAD_FIELDS, type LeadField } from '@website-check/scanner/lead';
import type { LeadRefusal } from './lead-api';
import { LEAD_TEXTS as T } from './lead-texts';
import { whenText } from './scan-texts';

// Session C5: what the lead form says when a lead is not taken, as the form of the home page does it (B2 part 3): one
// message in a region with role="alert", tied to the fields it is about; when a lead is possible again is computed from
// `Retry-After` and shown in the visitor's own time. Pure functions, tested without a browser.

/** A refusal as the form shows it, with the moment its answer came (ms since 1970). */
export interface ShownLeadRefusal {
  refusal: LeadRefusal;
  at: number;
}

/** The fields a refusal is about (they get `aria-invalid`), in the order of the form. */
export function invalidFields(refusal: LeadRefusal): LeadField[] {
  if (refusal.kind !== 'fields') return [];
  return LEAD_FIELDS.filter((f) => refusal.problems.some((p) => p.field === f));
}

/** The message; `timeZone` only for the example pages. */
export function leadMessage({ refusal, at }: ShownLeadRefusal, timeZone?: string): string {
  const when = (seconds: number | null): string => (seconds === null ? T.later : whenText(at + seconds * 1000, at, timeZone));
  switch (refusal.kind) {
    case 'fields':
      return LEAD_FIELDS.flatMap((f) => {
        const problem = refusal.problems.find((p) => p.field === f);
        return problem === undefined || problem.field === 'report' ? [] : [T.fields[f][problem.problem]];
      })
        .filter((m) => m !== '')
        .join(' ');
    case 'rate':
      return T.rate(when(refusal.retryAfter));
    case 'busy':
      return T.busy(when(refusal.retryAfter));
    case 'verification':
      return T.verification;
    case 'ours':
      return T.ours(refusal.retryAfter === null ? null : when(refusal.retryAfter));
  }
}
