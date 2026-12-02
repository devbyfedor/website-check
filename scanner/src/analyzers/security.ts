import type { Capture } from '../capture/types.ts';
import type { HttpProbe, HttpProbeOutcome } from '../security/types.ts';
import type { TextId } from '../report/text-ids.ts';

/**
 * Basic security (session A3): HTTPS, the redirect from http to https, and five headers of the
 * main document. A pure function of the capture, tested without a browser or network.
 *
 * Every check states the technical fact. No law names these headers, so the texts never call a
 * missing header a violation; when the scanner cannot tell, the result is `manual`.
 */

export const SECURITY_ANALYSIS_VERSION = 3;

export const SECURITY_HEADERS = [
  { key: 'hsts', header: 'strict-transport-security' },
  { key: 'csp', header: 'content-security-policy' },
  { key: 'xcto', header: 'x-content-type-options' },
  { key: 'referrer-policy', header: 'referrer-policy' },
  { key: 'permissions-policy', header: 'permissions-policy' },
] as const;

export type SecurityHeaderKey = (typeof SECURITY_HEADERS)[number]['key'];
export type SecurityHeaderName = (typeof SECURITY_HEADERS)[number]['header'];

export type HeaderStatus =
  /** Set as a header with a usable value. */
  | 'present'
  /** Not set. */
  | 'missing'
  /** Set, but browsers ignore it or it switches the protection off (detail says why). */
  | 'invalid'
  /** Not a header, but set by a meta tag in the page (CSP, referrer): counts as present. */
  | 'meta'
  /** Only `Content-Security-Policy-Report-Only`: reports, blocks nothing. */
  | 'report-only'
  /** Only the old `Feature-Policy` instead of `Permissions-Policy`. */
  | 'legacy'
  /**
   * No header, and the page's meta tags could not be read (no page snapshot); or (session fix-a4) the header
   * is set, but its value is longer than the scan keeps and was not analysed: bitte manuell prüfen.
   */
  | 'manual';

export interface HeaderCheck {
  key: SecurityHeaderKey;
  header: SecurityHeaderName;
  status: HeaderStatus;
  /** Counts for "{n} von 5". */
  counts: boolean;
  /** The value that was evaluated, at most 300 characters. */
  value: string | null;
  /** Short machine-readable reason, for example `max-age=0`, `not-https`, `directives: default-src, script-src`. */
  detail: string | null;
  /** Id of the draft text in `docs/content-drafts.md`; null when present. */
  textId: TextId | null;
}

export type CheckResult = 'pass' | 'fail' | 'manual' | 'info' | 'not-checked';

export interface SecurityAnalysis {
  version: typeof SECURITY_ANALYSIS_VERSION;
  https: { result: 'pass' | 'fail' | 'manual'; finalUrl: string | null; textId: TextId };
  /**
   * Session fix-a6 (review finding 69): `reason` says why the result is `manual`, for the text
   * `security-http-redirect-manual` (`REDIRECT_MANUAL_REASONS`); `status` is the HTTP status of the last answer
   * of the http:// check, or null. Both null for every other result.
   */
  httpRedirect: { result: CheckResult; outcome: HttpProbeOutcome | null; httpsTarget: string | null; textId: TextId | null; reason: RedirectManualReason | null; status: number | null };
  headers: HeaderCheck[];
  headersPresent: number;
  headersTotal: number;
}

const REFERRER_TOKENS = new Set([
  'no-referrer',
  'no-referrer-when-downgrade',
  'origin',
  'origin-when-cross-origin',
  'same-origin',
  'strict-origin',
  'strict-origin-when-cross-origin',
  'unsafe-url',
]);

function clip(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value.length > 300 ? value.slice(0, 300) : value;
}

/** Browsers and adapters join repeated headers with a line break or a comma. */
function firstValue(value: string): string {
  return (value.split(/\n/)[0] ?? '').trim();
}

/**
 * The text of each header and status the checks below give (session texts-fix: a table of the text ids instead of
 * `security-header-${key}-${status}`, so that every id is one of `REPORT_TEXT_IDS`). A value too long for the scan
 * passes its own text (`security-header-too-long`); `present` has none.
 */
const HEADER_TEXT_IDS: Record<SecurityHeaderKey, Partial<Record<HeaderStatus, TextId>>> = {
  hsts: { missing: 'security-header-hsts-missing', invalid: 'security-header-hsts-invalid' },
  csp: {
    missing: 'security-header-csp-missing',
    invalid: 'security-header-csp-invalid',
    manual: 'security-header-csp-manual',
    meta: 'security-header-csp-meta',
    'report-only': 'security-header-csp-report-only',
  },
  xcto: { missing: 'security-header-xcto-missing', invalid: 'security-header-xcto-invalid' },
  'referrer-policy': {
    missing: 'security-header-referrer-policy-missing',
    invalid: 'security-header-referrer-policy-invalid',
    manual: 'security-header-referrer-policy-manual',
    meta: 'security-header-referrer-policy-meta',
  },
  'permissions-policy': {
    missing: 'security-header-permissions-policy-missing',
    invalid: 'security-header-permissions-policy-invalid',
    legacy: 'security-header-permissions-policy-legacy',
  },
};

function defaultTextId(key: SecurityHeaderKey, status: HeaderStatus): TextId | null {
  return HEADER_TEXT_IDS[key][status] ?? null;
}

function check(
  key: SecurityHeaderKey,
  header: SecurityHeaderName,
  status: HeaderStatus,
  value: string | null,
  detail: string | null = null,
  textId: TextId | null = defaultTextId(key, status),
): HeaderCheck {
  return { key, header, status, counts: status === 'present' || status === 'meta', value: clip(value), detail, textId };
}

/**
 * RFC 6797: only the first header counts; `max-age` is required, 0 removes the policy. On a page
 * without HTTPS the header has no effect and gets no text of its own: `security-https-missing` covers it.
 */
export function checkHsts(value: string | undefined, isHttps: boolean): HeaderCheck {
  const set = value !== undefined && value.trim() !== '';
  const first = set ? (firstValue(value).split(',')[0] ?? '').trim() : null;
  if (!isHttps) return check('hsts', 'strict-transport-security', set ? 'invalid' : 'missing', first, 'not-https', null);
  if (first === null) return check('hsts', 'strict-transport-security', 'missing', null);
  // Session fix-a6 (review finding 77): every directive may appear only once (RFC 6797, 6.1); browsers ignore a
  // header that repeats one, so `max-age=31536000; max-age=0` protects nothing.
  const names = first.split(';').map((part) => (part.split('=')[0] ?? '').trim().toLowerCase()).filter((name) => name !== '');
  const repeated = names.find((name, index) => names.indexOf(name) !== index);
  if (repeated !== undefined) return check('hsts', 'strict-transport-security', 'invalid', first, `duplicate-directive: ${repeated.slice(0, 40)}`, 'security-header-hsts-duplicate');
  const match = /(?:^|;)\s*max-age\s*=\s*"?(\d+)"?\s*(?:;|$)/i.exec(first);
  if (match === null) return check('hsts', 'strict-transport-security', 'invalid', first, 'no-max-age', 'security-header-hsts-no-max-age');
  const maxAge = Number(match[1]);
  if (maxAge === 0) return check('hsts', 'strict-transport-security', 'invalid', first, 'max-age=0');
  return check('hsts', 'strict-transport-security', 'present', first, `max-age=${maxAge}`);
}

function directivesOf(policy: string): string[] {
  return policy
    .split(/[;,]/)
    .map((part) => part.trim().split(/\s+/)[0]?.toLowerCase() ?? '')
    .filter((name) => name !== '');
}

/**
 * `meta`: the content of the meta tag, null if there is none, undefined if the page's meta tags were not read.
 * Since session fix-a6 the page scripts read only a meta element that is a child of `<head>`: browsers ignore one
 * anywhere else (review finding 77).
 *
 * Session fix-a6 (review finding 77): a policy without any directive (only `;` or `,`) restricts nothing and does
 * not count; a meta element with directives then still does.
 */
export function checkCsp(value: string | undefined, reportOnly: string | undefined, meta: string | null | undefined): HeaderCheck {
  let empty: string | null = null;
  if (value !== undefined && value.trim() !== '') {
    const policy = value.replace(/\n/g, ', ').trim();
    const directives = [...new Set(directivesOf(policy))];
    if (directives.length > 0) return check('csp', 'content-security-policy', 'present', policy, `directives: ${directives.join(', ')}`);
    empty = policy;
  }
  if (meta !== null && meta !== undefined && meta.trim() !== '') {
    const directives = [...new Set(directivesOf(meta))];
    if (directives.length > 0) return check('csp', 'content-security-policy', 'meta', meta.trim(), `directives: ${directives.join(', ')}`);
    empty ??= meta.trim();
  }
  // Unknown meta tags: a meta CSP would count, so neither report-only nor missing is certain.
  if (meta === undefined) return check('csp', 'content-security-policy', 'manual', empty ?? (reportOnly?.trim() || null), 'meta-not-read');
  if (empty !== null) return check('csp', 'content-security-policy', 'invalid', empty, 'no-directives');
  if (reportOnly !== undefined && reportOnly.trim() !== '') return check('csp', 'content-security-policy', 'report-only', reportOnly.trim());
  return check('csp', 'content-security-policy', 'missing', null);
}

export function checkXcto(value: string | undefined): HeaderCheck {
  if (value === undefined || value.trim() === '') return check('xcto', 'x-content-type-options', 'missing', null);
  const first = (firstValue(value).split(',')[0] ?? '').trim();
  return first.toLowerCase() === 'nosniff' ? check('xcto', 'x-content-type-options', 'present', first) : check('xcto', 'x-content-type-options', 'invalid', first, 'not-nosniff');
}

/**
 * Old values that the HTML standard still accepts in `<meta name="referrer">` (not in the header):
 * never, default, always, origin-when-crossorigin.
 */
const LEGACY_META_REFERRER: Record<string, string> = {
  never: 'no-referrer',
  default: 'strict-origin-when-cross-origin',
  always: 'unsafe-url',
  'origin-when-crossorigin': 'origin-when-cross-origin',
};

/**
 * Session fix-a6 (review finding 77): policies that send the full address of the page to other sites, more than the
 * browser's default `strict-origin-when-cross-origin` does. Such a header weakens the protection and does not count.
 */
const WEAK_REFERRER = new Set(['unsafe-url', 'no-referrer-when-downgrade']);

/**
 * The browser uses the last token it knows; unknown tokens are skipped. A meta tag with a known value is applied
 * after the header, so it decides (session fix-a6; before, it decided only over an unusable header).
 */
export function checkReferrerPolicy(value: string | undefined, meta: string | null | undefined): HeaderCheck {
  const known = (raw: string): string[] => raw.split(/[,\n]/).map((t) => t.trim().toLowerCase()).filter((t) => REFERRER_TOKENS.has(t));
  const metaPolicy = ((): string | null => {
    if (meta === null || meta === undefined) return null;
    const token = meta.trim().toLowerCase();
    return REFERRER_TOKENS.has(token) ? token : (LEGACY_META_REFERRER[token] ?? null);
  })();
  let invalidHeader: string | null = null;
  let headerPolicy: string | null = null;
  let header: string | null = null;
  if (value !== undefined && value.trim() !== '') {
    const tokens = known(value);
    header = value.replace(/\n/g, ', ').trim();
    if (tokens.length > 0) headerPolicy = tokens.at(-1) ?? null;
    else invalidHeader = header;
  }
  if (metaPolicy !== null && meta !== null && meta !== undefined) {
    if (WEAK_REFERRER.has(metaPolicy)) return check('referrer-policy', 'referrer-policy', 'invalid', meta.trim(), `weaker-than-default: ${metaPolicy} (meta)`, 'security-header-referrer-policy-weak');
    return headerPolicy !== null && header !== null
      ? check('referrer-policy', 'referrer-policy', 'present', header, `effective: ${metaPolicy} (meta)`)
      : check('referrer-policy', 'referrer-policy', 'meta', meta.trim(), `effective: ${metaPolicy}`);
  }
  if (headerPolicy !== null && header !== null) {
    if (!WEAK_REFERRER.has(headerPolicy)) return check('referrer-policy', 'referrer-policy', 'present', header, `effective: ${headerPolicy}`);
    // Unknown meta tags: a meta element could set a stronger policy after the header.
    if (meta === undefined) return check('referrer-policy', 'referrer-policy', 'manual', header, `meta-not-read, header weaker-than-default: ${headerPolicy}`);
    return check('referrer-policy', 'referrer-policy', 'invalid', header, `weaker-than-default: ${headerPolicy}`, 'security-header-referrer-policy-weak');
  }
  // Unknown meta tags: a valid meta tag would win over an unusable or missing header.
  if (meta === undefined) return check('referrer-policy', 'referrer-policy', 'manual', invalidHeader, 'meta-not-read');
  if (invalidHeader !== null) return check('referrer-policy', 'referrer-policy', 'invalid', invalidHeader, 'no-known-token');
  return check('referrer-policy', 'referrer-policy', 'missing', null);
}

/** Features that browsers no longer know; a header with nothing else restricts nothing. */
const RETIRED_FEATURES = new Set(['interest-cohort']);

const SF_KEY = /^[a-z*][a-z0-9_.*-]*/;
const SF_TOKEN = /^[A-Za-z*][A-Za-z0-9!#$%&'*+.^_`|~:/-]*/;
const SF_STRING = /^"(?:[^"\\\x00-\x1f\x7f]|\\["\\])*"/;
const SF_NUMBER = /^-?\d{1,15}(?:\.\d{1,3})?/;

/**
 * Members of a Structured Field dictionary (RFC 8941) as browsers parse Permissions-Policy, or null
 * if the value does not parse: then Chromium drops the whole header. Values are bare items (token,
 * string, number, boolean) or inner lists of them, each with optional parameters. A member without
 * `=` is a boolean and gives no allowlist, so it is listed in `bare`.
 */
export function parseSfDictionaryKeys(input: string): { keys: string[]; bare: string[]; open: string[] } | null {
  // Spaces and tabs at both ends, cut by index: a pattern that ends in `[ \t]+$` tries every run of spaces
  // inside the value again and again (session fix-a4, review finding 13).
  let from = 0;
  let to = input.length;
  while (from < to && (input.charCodeAt(from) === 0x20 || input.charCodeAt(from) === 0x09)) from += 1;
  while (to > from && (input.charCodeAt(to - 1) === 0x20 || input.charCodeAt(to - 1) === 0x09)) to -= 1;
  let s = input.slice(from, to);
  const keys: string[] = [];
  const bare: string[] = [];
  // Session fix-a6 (review finding 77): whether the last allowlist of a key names `*` (every origin).
  const star = new Map<string, boolean>();
  let item = '';
  const bareItem = (): boolean => {
    for (const re of [SF_STRING, SF_TOKEN, SF_NUMBER, /^\?[01]/]) {
      const m = re.exec(s);
      if (m !== null) {
        item = m[0];
        s = s.slice(m[0].length);
        return true;
      }
    }
    return false;
  };
  const result = (): { keys: string[]; bare: string[]; open: string[] } => ({ keys, bare, open: [...star].filter(([, all]) => all).map(([k]) => k) });
  const params = (): boolean => {
    while (s.startsWith(';')) {
      s = s.slice(1).replace(/^ +/, '');
      const key = SF_KEY.exec(s);
      if (key === null) return false;
      s = s.slice(key[0].length);
      if (s.startsWith('=')) {
        s = s.slice(1);
        if (!bareItem()) return false;
      }
    }
    return true;
  };
  if (s === '') return result();
  for (;;) {
    const key = SF_KEY.exec(s);
    if (key === null) return null;
    s = s.slice(key[0].length);
    if (s.startsWith('=')) keys.push(key[0]);
    else bare.push(key[0]);
    if (s.startsWith('=')) {
      s = s.slice(1);
      let all = false;
      if (s.startsWith('(')) {
        s = s.slice(1);
        for (;;) {
          s = s.replace(/^ +/, '');
          if (s.startsWith(')')) {
            s = s.slice(1);
            break;
          }
          if (!bareItem()) return null;
          if (item === '*') all = true;
          if (!params()) return null;
          if (!s.startsWith(' ') && !s.startsWith(')')) return null;
        }
        if (!params()) return null;
      } else {
        if (!bareItem()) return null;
        if (item === '*') all = true;
        if (!params()) return null;
      }
      star.set(key[0], all);
    } else if (!params()) return null;
    s = s.replace(/^[ \t]+/, '');
    if (s === '') return result();
    if (!s.startsWith(',')) return null;
    s = s.slice(1).replace(/^[ \t]+/, '');
    if (s === '') return null;
  }
}

/** Structured field: `feature=(allowlist)`, comma separated. A value that does not parse, or only retired features, restricts nothing. */
export function checkPermissionsPolicy(value: string | undefined, featurePolicy: string | undefined): HeaderCheck {
  if (value !== undefined && value.trim() !== '') {
    const policy = value.replace(/\n/g, ', ').trim();
    const parsed = parseSfDictionaryKeys(policy);
    if (parsed === null) return check('permissions-policy', 'permissions-policy', 'invalid', policy, 'not-structured-field');
    const keys = parsed.keys;
    const ignored = [...keys.filter((k) => RETIRED_FEATURES.has(k)), ...parsed.bare];
    if (keys.every((k) => RETIRED_FEATURES.has(k)))
      return check('permissions-policy', 'permissions-policy', 'invalid', policy, keys.length === 0 ? 'no-feature' : `only retired features: ${ignored.join(', ')}`);
    // Session fix-a6 (review finding 77): a policy that allows every feature it names to every origin (`camera=*`)
    // restricts nothing and does not count.
    const open = new Set(parsed.open);
    if (keys.filter((k) => !RETIRED_FEATURES.has(k)).every((k) => open.has(k)))
      return check('permissions-policy', 'permissions-policy', 'invalid', policy, 'allows-all', 'security-header-permissions-policy-open');
    return check('permissions-policy', 'permissions-policy', 'present', policy, ignored.length > 0 ? `ignored: ${ignored.join(', ')}` : null);
  }
  if (featurePolicy !== undefined && featurePolicy.trim() !== '') return check('permissions-policy', 'permissions-policy', 'legacy', featurePolicy.trim());
  return check('permissions-policy', 'permissions-policy', 'missing', null);
}

function redirectResult(outcome: HttpProbeOutcome | null): { result: CheckResult; textId: TextId | null } {
  switch (outcome) {
    case 'redirects-to-https':
      return { result: 'pass', textId: 'security-http-redirect-ok' };
    case 'no-redirect':
      return { result: 'fail', textId: 'security-http-no-redirect' };
    // Session fix-a2: a page that sends the browser on to https:// (Refresh header, meta refresh) is no
    // missing redirect; the visitor ends on https. A neutral note that the server itself does not redirect.
    case 'redirects-in-page':
      return { result: 'info', textId: 'security-http-redirect-in-page' };
    case 'unavailable':
      return { result: 'info', textId: 'security-http-unavailable' };
    // Session C10a (Fedor's answer 2): reset, and the one repeat failed too: not known, so a manual check with a text
    // of its own, never "nicht erreichbar" and never a finding.
    case 'connection-reset':
      return { result: 'manual', textId: 'security-http-redirect-reset' };
    case 'http-error':
    case 'timeout':
    case 'too-many-redirects':
    case 'stopped':
    // A script that may redirect is decided only in a browser, and a refresh to another http:// address
    // leads to a page that was not looked at: unsure means manual check.
    case 'script-may-redirect':
    case 'refresh-to-http':
    case 'page-not-read':
      return { result: 'manual', textId: 'security-http-redirect-manual' };
    case null:
      return { result: 'not-checked', textId: null };
    // An outcome this version does not know (a capture of a later version) is never a finding.
    default:
      return { result: 'manual', textId: 'security-http-redirect-manual' };
  }
}

/** Session fix-a6 (review finding 69): why the redirect check is "bitte manuell prüfen"; one fixed phrase each in `docs/content-drafts.md`. */
export const REDIRECT_MANUAL_REASONS = [
  'timeout',
  'http-error',
  'too-many-redirects',
  'no-location',
  'not-allowed',
  'script-may-redirect',
  'refresh-to-http',
  'page-not-read',
  'final-http',
  // Session C10a: the connection over http:// was reset, and its repeat failed too.
  'connection-reset',
  'unknown',
] as const;
export type RedirectManualReason = (typeof REDIRECT_MANUAL_REASONS)[number];

function manualReasonOf(probe: HttpProbe): RedirectManualReason {
  switch (probe.outcome) {
    case 'timeout':
    case 'http-error':
    case 'too-many-redirects':
    case 'script-may-redirect':
    case 'refresh-to-http':
    case 'page-not-read':
    case 'connection-reset':
      return probe.outcome;
    case 'stopped':
      // A redirect without a usable Location, or to an address the scanner must not open.
      return probe.hops.at(-1)?.location == null ? 'no-location' : 'not-allowed';
    default:
      return 'unknown';
  }
}

function protocolOf(url: string | null): string | null {
  try {
    return url === null ? null : new URL(url).protocol;
  } catch {
    return null;
  }
}

/** The host of an address without a leading "www.", or null. */
function hostOfUrl(url: string | null): string | null {
  try {
    return url === null ? null : new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * HTTPS of the page. Session fix-a2: a page that ended on http:// is "ohne HTTPS" only when the scan asked
 * for https:// itself: the address was entered with https:// and the site sent the browser to http://, or
 * the address was entered with http:// and one request to its https:// address (`Capture.httpsProbe`) was
 * refused (nothing listens there) or answered with a redirect back to http://. When https:// answers, the
 * site has HTTPS and only the missing redirect is a finding. Without that request (an older capture), without
 * a clear answer (an error page, no answer in time, a reset or a certificate error: the site may have HTTPS
 * that is broken or protected), or when the page ended on another host than the one that was asked:
 * "bitte manuell prüfen".
 */
function httpsCheck(capture: Capture, protocol: string | null): SecurityAnalysis['https'] {
  const finalUrl = capture.finalUrl;
  if (protocol === 'https:') return { result: 'pass', finalUrl, textId: 'security-https-ok' };
  if (protocol !== 'http:') return { result: 'manual', finalUrl, textId: 'security-https-manual' };
  if (protocolOf(capture.requestedUrl) === 'https:') return { result: 'fail', finalUrl, textId: 'security-https-missing' };
  const probe = capture.httpsProbe ?? null;
  // The request went to the host that was entered; it says nothing about another host the page ended on.
  if (probe === null || hostOfUrl(probe.url) === null || hostOfUrl(probe.url) !== hostOfUrl(finalUrl)) return { result: 'manual', finalUrl, textId: 'security-https-manual' };
  switch (probe.outcome) {
    case 'answers':
      return { result: 'pass', finalUrl, textId: 'security-https-available' };
    case 'refused':
    case 'redirects-to-http':
      return { result: 'fail', finalUrl, textId: 'security-https-missing' };
    default:
      return { result: 'manual', finalUrl, textId: 'security-https-manual' };
  }
}

export function analyzeSecurity(capture: Capture): SecurityAnalysis {
  const protocol = protocolOf(capture.finalUrl);
  const isHttps = protocol === 'https:';
  const https = httpsCheck(capture, protocol);
  const probe = capture.httpProbe ?? null;
  let redirect = redirectResult(probe?.outcome ?? null);
  let reason: RedirectManualReason | null = redirect.result === 'manual' && probe !== null ? manualReasonOf(probe) : null;
  // Session fix-a6 (review finding 79): the plain requests reached https://, but the browser ended on an http://
  // page (https:// sent it back to http://). The redirect is then not "erfüllt": bitte manuell prüfen.
  if (redirect.result === 'pass' && protocol === 'http:') {
    redirect = { result: 'manual', textId: 'security-http-redirect-manual' };
    reason = 'final-http';
  }
  const lastStatus = probe?.hops.at(-1)?.status ?? null;
  const h = capture.mainDocument?.headers ?? {};
  // undefined: the page's meta tags were not read (no snapshot, or a capture made before A3).
  const meta = capture.page?.securityMeta;
  // Session fix-a4: a header whose value was not kept (longer than the limit) is set, but nothing is known
  // about it: "bitte manuell prüfen", never "fehlt". The same when an older form of the header was not kept
  // and the header itself is not there.
  const cut = new Set(capture.mainDocument?.headersCut ?? []);
  const tooLong = (key: SecurityHeaderKey, header: SecurityHeaderName, ...older: string[]): HeaderCheck | null => {
    const hit = cut.has(header) ? header : h[header] === undefined ? older.find((name) => cut.has(name)) : undefined;
    return hit === undefined ? null : check(key, header, 'manual', null, `too-long: ${hit}`, 'security-header-too-long');
  };
  const headers = [
    tooLong('hsts', 'strict-transport-security') ?? checkHsts(h['strict-transport-security'], isHttps),
    tooLong('csp', 'content-security-policy', 'content-security-policy-report-only') ?? checkCsp(h['content-security-policy'], h['content-security-policy-report-only'], meta === undefined ? undefined : meta.csp),
    tooLong('xcto', 'x-content-type-options') ?? checkXcto(h['x-content-type-options']),
    tooLong('referrer-policy', 'referrer-policy') ?? checkReferrerPolicy(h['referrer-policy'], meta === undefined ? undefined : meta.referrer),
    tooLong('permissions-policy', 'permissions-policy', 'feature-policy') ?? checkPermissionsPolicy(h['permissions-policy'], h['feature-policy']),
  ];
  return {
    version: SECURITY_ANALYSIS_VERSION,
    https,
    httpRedirect: { ...redirect, outcome: probe?.outcome ?? null, httpsTarget: probe?.httpsTarget ?? null, reason, status: reason === null ? null : lastStatus },
    headers,
    headersPresent: headers.filter((c) => c.counts).length,
    headersTotal: headers.length,
  };
}
