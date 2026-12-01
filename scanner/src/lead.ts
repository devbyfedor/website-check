/**
 * Session C5: the fields of the lead form ("Hilfe bei der Umsetzung anfragen") and their rules, shared by the page (it
 * checks before it sends) and the API Worker (it checks again, the page is not trusted). Plain code without imports, so
 * the API Worker stays small (worker/test/api-bundle.test.ts).
 *
 * What a visitor writes is kept as plain text and shown nowhere as HTML: not on our pages (the form shows only what the
 * visitor types into it), not in the notification (it carries only the number of the lead and the time), and
 * `npm run leads` prints it as text without control characters. Control characters, line and paragraph separators, the
 * marks that turn the direction of text, and broken UTF-16 are refused, so a text cannot change what a terminal or an
 * editor shows around it; the message may hold line breaks (CR LF and CR become LF) and tabs.
 */

export type LeadField = 'name' | 'email' | 'website' | 'message';

/** The longest value of each field, in characters (code points). The website is optional. */
export const LEAD_LIMITS: Record<LeadField, { max: number; required: boolean }> = {
  name: { max: 100, required: true },
  email: { max: 254, required: true },
  website: { max: 300, required: false },
  message: { max: 2000, required: true },
};

export const LEAD_FIELDS: readonly LeadField[] = ['name', 'email', 'website', 'message'];

/** `report`: the id of the report the visitor came from, when it is not one of ours (the page sends only ids it read). */
export type LeadProblem = { field: LeadField; problem: 'empty' | 'too-long' | 'invalid' } | { field: 'report'; problem: 'invalid' };

export interface LeadInput {
  name: string;
  email: string;
  /** '' when the visitor left it empty. */
  website: string;
  message: string;
  /** The id of the report the visitor came from, or null. */
  report: string | null;
}

/** The id of a scan (worker/src/api/ids.ts): 26 characters of base32. */
const SCAN_ID = /^[a-z2-7]{26}$/;
/**
 * C0 and C1 controls, DEL, the line and paragraph separators, and the marks of the bidirectional algorithm (embeddings,
 * overrides, isolates, the marks LRM, RLM, ALM). Tab and LF are checked apart: allowed in the message only.
 */
export const FORBIDDEN_IN_LEAD = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]/u;
const FORBIDDEN = FORBIDDEN_IN_LEAD;
/** Half of a surrogate pair without its other half: broken UTF-16 (a string of JavaScript can hold it, UTF-8 cannot). */
const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;
const LINE_BREAK_OR_TAB = /[\t\n]/;
/** An e-mail address in the usual form: something without spaces, one @, a domain with a dot. Not a full RFC 5322 check. */
const EMAIL = /^[^\s@]{1,64}@[^\s@.]+(\.[^\s@.]+)+$/u;

const length = (text: string): number => [...text].length;

/** A value of a field as it is stored: trimmed, line breaks of the message as LF. */
export function normalizeLeadValue(field: LeadField, value: string): string {
  const text = field === 'message' ? value.replace(/\r\n?/g, '\n') : value;
  return text.trim();
}

/** The problem of one field's value (already normalized), or null. */
export function leadFieldProblem(field: LeadField, value: string): LeadProblem | null {
  const rule = LEAD_LIMITS[field];
  if (value === '') return rule.required ? { field, problem: 'empty' } : null;
  if (length(value) > rule.max) return { field, problem: 'too-long' };
  if (LONE_SURROGATE.test(value) || FORBIDDEN.test(value)) return { field, problem: 'invalid' };
  if (field !== 'message' && LINE_BREAK_OR_TAB.test(value)) return { field, problem: 'invalid' };
  if (field === 'email' && !EMAIL.test(value)) return { field, problem: 'invalid' };
  return null;
}

/**
 * The body of a lead as the page sends it (`{name, email, website, message, report, altcha}`; `altcha` is checked apart),
 * checked field by field: the lead, or every problem found. A field of another type than a string counts as invalid.
 */
export function parseLead(body: unknown): { ok: true; lead: LeadInput } | { ok: false; problems: LeadProblem[] } {
  const b = typeof body === 'object' && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
  const problems: LeadProblem[] = [];
  const values = {} as Record<LeadField, string>;
  for (const field of LEAD_FIELDS) {
    const raw = b[field] ?? '';
    if (typeof raw !== 'string') {
      problems.push({ field, problem: 'invalid' });
      continue;
    }
    // A value far beyond the limit is refused before it is normalized.
    const value = raw.length > LEAD_LIMITS[field].max * 4 ? raw : normalizeLeadValue(field, raw);
    const problem = raw.length > LEAD_LIMITS[field].max * 4 ? { field, problem: 'too-long' as const } : leadFieldProblem(field, value);
    if (problem !== null) problems.push(problem);
    values[field] = value;
  }
  const report = b.report ?? null;
  if (report !== null && (typeof report !== 'string' || !SCAN_ID.test(report))) problems.push({ field: 'report', problem: 'invalid' });
  if (problems.length > 0) return { ok: false, problems };
  return { ok: true, lead: { name: values.name, email: values.email, website: values.website, message: values.message, report: report as string | null } };
}
