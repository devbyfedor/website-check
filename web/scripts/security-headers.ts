// Writes web/out/_headers after `next build` (session B5 part 2, Fedor): the headers of the static pages that Workers
// Static Assets sends (the API Worker sends its own, worker/src/api/router.ts). Every page gets the security headers of
// the site (worker/src/api/site-headers.ts) and a Content-Security-Policy of its own, with the SHA-256 of each inline
// script of Next.js and of each inline style of its HTML (`'unsafe-hashes'` for style attributes); no `unsafe-inline`
// and no `unsafe-eval`.
//
// Session C10a: no rule removes a header (`!`), and no header is set by two rules for the same path. Before, `/*` held the
// CSP of 404.html and the rule of each page removed it and set its own; on Cloudflare the removal did not work for `/`, so
// the home page had two CSPs and its inline scripts were blocked (docs/measurements/c10.md). Now `/*` holds only the headers
// that are the same on every answer (`SHARED_HEADERS`); the rule of each page sets its own CSP and Referrer-Policy; the
// files of the build and the icons, which the assets serve without the Worker, get the CSP and the Referrer-Policy of
// 404.html from rules of their own; and an answer no rule gives a CSP (an unknown address with the 404 page, the data
// files `*.txt`) gets them from the API Worker, which runs first for every such path (`handleFetch`, worker/src/app.ts).
//
// Limits of Workers Static Assets (wrangler 4, `parseHeaders`): at most 100 rules, at most 2,000 characters per line;
// a longer line is dropped without a word. The production build fails above either limit; the example build (never
// deployed) only says so.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { pageCsp, SHARED_HEADERS, SITE_HEADERS } from '../../worker/src/api/site-headers.ts';

export const MAX_RULES = 100;
export const MAX_LINE = 2000;

export interface InlineHashes {
  scripts: string[];
  styles: string[];
  attributes: string[];
}

const sha256 = (text: string): string => `sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}`;

/** The value of an attribute as the browser reads it: the five entities Next.js and React write, and numeric ones. */
function decodeAttribute(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|quot|amp|lt|gt|#39|apos);/gi, (m, e: string) => {
    const k = e.toLowerCase();
    if (k === 'quot') return '"';
    if (k === 'amp') return '&';
    if (k === 'lt') return '<';
    if (k === 'gt') return '>';
    if (k === 'apos') return "'";
    if (k.startsWith('#x')) return String.fromCodePoint(parseInt(k.slice(2), 16));
    if (k.startsWith('#')) return String.fromCodePoint(Number(k.slice(1)));
    return m;
  });
}

/**
 * The hashes a page needs: each inline script (a script element without `src`; its text is raw, so it is hashed as
 * written), each style element and each distinct value of a style attribute, sorted. Script elements of a type that is
 * not executed (JSON data) need no hash and are left out.
 */
export function inlineHashes(html: string): InlineHashes {
  const scripts = new Set<string>();
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1] ?? '';
    if (/\ssrc\s*=/i.test(attrs)) continue;
    const type = /\stype\s*=\s*"([^"]*)"/i.exec(attrs)?.[1]?.toLowerCase();
    if (type !== undefined && type !== '' && type !== 'text/javascript' && type !== 'module') continue;
    scripts.add(sha256(m[2] ?? ''));
  }
  const styles = new Set<string>();
  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) styles.add(sha256(m[1] ?? ''));
  const attributes = new Set<string>();
  for (const m of html.matchAll(/<[a-zA-Z][^<>]*?\sstyle="([^"]*)"/g)) attributes.add(sha256(decodeAttribute(m[1] ?? '')));
  return { scripts: [...scripts].sort(), styles: [...styles].sort(), attributes: [...attributes].sort() };
}

/** The paths of a page of the static export: `index.html` → `/` and `/index.html`, `bfsg.html` → `/bfsg` and `/bfsg.html`. */
export function routesOf(file: string): string[] {
  const path = `/${file.split(sep).join('/')}`;
  if (path === '/index.html') return ['/', '/index.html'];
  const bare = path.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  return bare === path ? [path] : [bare, path];
}

/**
 * Headers of single pages besides the CSP (session B2 part 2 and B3 part 2, before in web/public/_headers): the page of
 * a scan and the report of a real scan are never indexed, and the address of a report (with its id) never leaves the
 * page in a Referer (docs/report-schema.md, "The page of the report").
 */
const PAGE_HEADERS: Record<string, readonly string[]> = {
  '/pruefung': ['X-Robots-Tag: noindex, nofollow'],
  '/bericht': ['X-Robots-Tag: noindex, nofollow', 'Referrer-Policy: no-referrer'],
  // Session C7 (Fedor's answer 1 of C5): the lead form, reached from a report with its id in the address.
  '/anfrage': ['X-Robots-Tag: noindex, nofollow'],
};

/** Session C10a: the files of the build and the icons, served by the assets without the Worker (`run_worker_first`). */
export const DIRECT_PATHS: readonly string[] = ['/_next/*', '/favicon.ico', '/icon.svg'];

/**
 * Session C10a: the problems of a `_headers` text that Cloudflare would not apply as written: a rule that removes a header
 * (`!`), and a header that two rules set for the same path (Cloudflare joins the values with a comma: two CSPs are two
 * policies, and a browser enforces both). `paths`: the addresses to try against every rule (pages, unknown addresses).
 */
export function headerRuleProblems(text: string, paths: readonly string[]): string[] {
  const problems: string[] = [];
  const rules: { path: string; names: string[] }[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) continue;
    if (line.startsWith('/')) rules.push({ path: line, names: [] });
    else if (line.startsWith('!')) problems.push(`the rule ${rules.at(-1)?.path ?? '?'} removes a header (${line}): Cloudflare does not do that for every path`);
    else rules.at(-1)?.names.push(line.slice(0, line.indexOf(':')).trim().toLowerCase());
  }
  const matches = (pattern: string, path: string) => new RegExp(`^${pattern.split('*').map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`).test(path);
  for (const path of paths) {
    const seen = new Map<string, string>();
    for (const rule of rules.filter((r) => matches(r.path, path))) {
      for (const name of rule.names) {
        const first = seen.get(name);
        if (first !== undefined) problems.push(`${path}: ${name} from the rules ${first} and ${rule.path}`);
        else seen.set(name, rule.path);
      }
    }
  }
  return problems;
}

export interface HeadersResult {
  file: string;
  pages: number;
  rules: number;
  longest: number;
  problems: string[];
}

/** Writes `<outDir>/_headers` from the HTML files of the export. `problems`: the limits of Workers Static Assets that do not hold. */
export async function writeHeaders(outDir: string): Promise<HeadersResult> {
  const files: string[] = [];
  for (const entry of await readdir(outDir, { withFileTypes: true, recursive: true })) {
    if (entry.isFile() && entry.name.endsWith('.html')) files.push(relative(outDir, join(entry.parentPath, entry.name)));
  }
  files.sort();
  const notFound = files.find((f) => f === '404.html');
  if (notFound === undefined) throw new Error('web/out/404.html is missing: the files of the build and the 404 answers need its CSP');
  const referrer = SITE_HEADERS['Referrer-Policy'];
  const notFoundCsp = pageCsp(inlineHashes(await readFile(join(outDir, notFound), 'utf8')));
  const lines: string[] = [
    '# Written by web/scripts/security-headers.ts after `next build` (session B5 part 2, C10a): do not edit, build again.',
    '# Every path: the headers that are the same everywhere. Every page: its own CSP (the hashes of its inline scripts and',
    '# styles; no unsafe-inline, no unsafe-eval) and its Referrer-Policy. No rule removes a header, and no header comes',
    '# from two rules. The files of the build and the icons: the CSP of 404.html; other answers without a CSP get it from',
    '# the API Worker (worker/src/app.ts).',
    '/*',
    ...Object.entries(SHARED_HEADERS).map(([k, v]) => `  ${k}: ${v}`),
  ];
  let rules = 1;
  for (const path of DIRECT_PATHS) {
    lines.push(path, `  Referrer-Policy: ${referrer}`, `  Content-Security-Policy: ${notFoundCsp}`);
    rules += 1;
  }
  const routes: string[] = [];
  for (const file of files) {
    const csp = pageCsp(inlineHashes(await readFile(join(outDir, file), 'utf8')));
    for (const route of routesOf(file)) {
      const extra = PAGE_HEADERS[route.replace(/\.html$/, '')] ?? [];
      const own = extra.some((l) => l.startsWith('Referrer-Policy:')) ? [] : [`Referrer-Policy: ${referrer}`];
      lines.push(route, ...[...extra, ...own].map((l) => `  ${l}`), `  Content-Security-Policy: ${csp}`);
      routes.push(route);
      rules += 1;
    }
  }
  const text = `${lines.join('\n')}\n`;
  const target = join(outDir, '_headers');
  await writeFile(target, text, 'utf8');
  const longest = Math.max(...lines.map((l) => l.trim().length));
  const problems: string[] = [];
  if (rules > MAX_RULES) problems.push(`${rules} rules, Workers Static Assets reads at most ${MAX_RULES}`);
  if (longest > MAX_LINE) problems.push(`a line of ${longest} characters, Workers Static Assets drops lines over ${MAX_LINE}`);
  problems.push(...headerRuleProblems(text, [...routes, '/_next/static/x.js', '/favicon.ico', '/icon.svg', '/c10a-unbekannt', '/index.txt']));
  return { file: target, pages: files.length, rules, longest, problems };
}
