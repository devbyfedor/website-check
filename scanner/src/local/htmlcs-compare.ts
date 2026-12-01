import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import type { Page } from 'playwright';
import { AXE_RULES, type AxeCapture, type AxeRuleId } from '../a11y/types.ts';
import { loadAxeSource } from './axe-source.ts';
import { runAxeInPlaywright } from './playwright-capture.ts';

/**
 * Session C8 (brief of stage C): the accessibility results of the scanner compared with pa11y's engine, HTML_CodeSniffer,
 * on the same page load as the scan (no second visit). Local only.
 *
 * pa11y 10.0.0 runs `@pa11y/html_codesniffer` (its runner `htmlcs`) with the standard WCAG2AA and reports only the
 * errors (type 1; warnings and notices are left out by default). This module does the same in the page's main world,
 * and in the same call runs the pinned axe-core of the scanner with the scanner's options (the seven rules,
 * `iframes: false`) and `elementRef`, so that each element of each tool can be looked up in the other: an element
 * only one tool reports gets the other tool's verdict on the same element (axe: violation, incomplete, pass, or not
 * checked by the rule; HTML_CodeSniffer: its messages of any type). Then the scanner's own axe run (isolated world)
 * runs once more, to tell a page that changed during the comparison.
 */

/**
 * Which of our rules an error code of HTML_CodeSniffer (WCAG2AA) stands for, as regular expressions (the page gets them
 * as strings). Contrast: G18 or G145 ".Fail" (".Abs", ".BgImage" and ".Alpha" are warnings). Images: H37 (no alt).
 * Links: H91.A.EmptyNoId, H91.A.NoContent, and H30.2 (a link whose only content is an image with an empty alt).
 * Buttons: H91.Button.Name. Labels: F68 (a form field without a label) and H91.<field>.Name for inputs, selects and
 * text areas (a field without a name; input buttons, image inputs and other roles such as H91.Div.Name are other rules
 * of axe). Language: H57.2 (no lang), H57.3.Lang (an invalid lang).
 */
export const HTMLCS_PATTERNS: [string, AxeRuleId][] = [
  ['\\.1_4_3\\.(?:G18|G145)\\.Fail$', 'color-contrast'],
  ['\\.1_1_1\\.H37$', 'image-alt'],
  ['\\.H91\\.A\\.(?:EmptyNoId|NoContent)$', 'link-name'],
  ['\\.1_1_1\\.H30\\.2$', 'link-name'],
  ['\\.H91\\.Button\\.Name$', 'button-name'],
  ['\\.1_3_1\\.F68$', 'label'],
  ['\\.H91\\.(?:Input(?!Button\\.|Submit\\.|Reset\\.|Image\\.)[A-Za-z]*|Select|Textarea)\\.Name$', 'label'],
  ['\\.3_1_1\\.H57\\.2$', 'html-has-lang'],
  ['\\.3_1_1\\.H57\\.3\\.Lang$', 'html-lang-valid'],
];

/** Which of our rules an error code of HTML_CodeSniffer (WCAG2AA) stands for; null for the codes of other checks. */
export function ruleOfHtmlcsCode(code: string): AxeRuleId | null {
  for (const [source, rule] of HTMLCS_PATTERNS) if (new RegExp(source).test(code)) return rule;
  return null;
}

export type AxeVerdict = 'violation' | 'incomplete' | 'pass' | 'not-checked';

export interface ElementInfo {
  selector: string;
  /** The start tag of the element, at most 200 characters. */
  snippet: string;
  /** The first 60 characters of its text. */
  text: string;
}

export interface HtmlcsRuleComparison {
  rule: AxeRuleId;
  /** Violations of the scanner's own run (the capture, isolated world). */
  ours: number | null;
  /** Violations of the scanner's run right after the comparison (isolated world). */
  oursAgain: number | null;
  /** Violations of the same axe-core with the same options in the main world, during the comparison (the elements below). */
  axe: number;
  /** Elements with an error of this rule from HTML_CodeSniffer (unique elements), and its messages. */
  htmlcs: number;
  htmlcsMessages: number;
  /** Elements both report. */
  both: number;
  /** Elements only HTML_CodeSniffer reports, each with the axe verdict on that element for this rule. */
  htmlcsOnly: (ElementInfo & { codes: string[]; axe: AxeVerdict })[];
  /** Elements only axe reports, each with HTML_CodeSniffer's messages on that element. */
  axeOnly: (ElementInfo & { htmlcs: string[] })[];
}

export interface HtmlcsComparison {
  htmlcsVersion: string;
  axeVersion: string | null;
  ms: number;
  error: string | null;
  rules: HtmlcsRuleComparison[];
  /** Errors of HTML_CodeSniffer that belong to none of our rules, by code (pa11y would report them too). */
  otherErrors: Record<string, number>;
  /** Every violation of the main-world axe run, by rule (for the comparison with Lighthouse). */
  axeViolations: Record<string, ElementInfo[]>;
  /** The scanner's run before and after the comparison found the same violations on every rule. */
  stable: boolean;
}

let cached: Promise<{ source: string; version: string }> | null = null;

/** The pinned HTML_CodeSniffer of pa11y (`@pa11y/html_codesniffer/build/HTMLCS.js`) and its version. */
export function loadHtmlcs(): Promise<{ source: string; version: string }> {
  cached ??= (async () => {
    const require = createRequire(import.meta.url);
    const pkg = JSON.parse(await readFile(require.resolve('@pa11y/html_codesniffer/package.json'), 'utf8')) as { version: string };
    return { source: await readFile(require.resolve('@pa11y/html_codesniffer/build/HTMLCS.js'), 'utf8'), version: pkg.version };
  })();
  return cached;
}

interface InPageRule {
  rule: string;
  axe: number;
  htmlcs: number;
  htmlcsMessages: number;
  both: number;
  htmlcsOnly: (ElementInfo & { codes: string[]; axe: AxeVerdict })[];
  axeOnly: (ElementInfo & { htmlcs: string[] })[];
}

interface InPageResult {
  axeVersion: string | null;
  rules: InPageRule[];
  otherErrors: Record<string, number>;
  axeViolations: Record<string, ElementInfo[]>;
}

/**
 * Runs in the page (main world), after HTMLCS.js and axe.min.js were evaluated there. Plain JavaScript after type
 * stripping; the patterns of `ruleOfHtmlcsCode` come as an argument.
 */
async function compareInPage(arg: { rules: string[]; patterns: [string, string][] }): Promise<InPageResult> {
  const w = window as unknown as Record<string, any>;
  const ruleOf = (code: string): string | null => {
    for (const [source, rule] of arg.patterns) if (new RegExp(source).test(code)) return rule;
    return null;
  };
  const info = (el: Element): { selector: string; snippet: string; text: string } => {
    const parts: string[] = [];
    for (let e: Element | null = el; e !== null && e !== document.documentElement; e = e.parentElement) {
      if (e.id && document.querySelectorAll(`#${CSS.escape(e.id)}`).length === 1) {
        parts.unshift(`#${CSS.escape(e.id)}`);
        break;
      }
      const parent: Element | null = e.parentElement;
      const index = parent === null ? 1 : Array.prototype.indexOf.call(parent.children, e) + 1;
      parts.unshift(`${e.tagName.toLowerCase()}:nth-child(${index})`);
    }
    if (parts.length === 0) parts.push('html');
    const html = el.outerHTML;
    const end = html.indexOf('>');
    return { selector: parts.join(' > '), snippet: (end === -1 ? html : html.slice(0, end + 1)).slice(0, 200), text: (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60) };
  };
  // HTML_CodeSniffer as pa11y's runner calls it, also on a page with AMD modules.
  const htmlcs: any = await new Promise((resolve) => {
    if (typeof w['define'] === 'function' && w['define'].amd && typeof w['require'] === 'function') {
      w['require'](['htmlcs'], (m: Record<string, unknown>) => {
        for (const key of Object.keys(m)) w[key] = m[key];
        resolve(m['HTMLCS']);
      });
    } else resolve(w['HTMLCS']);
  });
  const messages: { type: number; code: string; element: Element }[] = await new Promise((resolve, reject) => {
    htmlcs.process('WCAG2AA', document, (error: unknown) => (error ? reject(error) : resolve(htmlcs.getMessages())));
  });
  const axe = w['axe'];
  const result = await axe.run(document, { runOnly: { type: 'rule', values: arg.rules }, iframes: false, preload: false, elementRef: true });
  const verdicts = new Map<string, Map<Element, AxeVerdict>>();
  const violations: Record<string, Element[]> = {};
  for (const [group, verdict] of [
    ['violations', 'violation'],
    ['incomplete', 'incomplete'],
    ['passes', 'pass'],
  ] as const) {
    for (const r of result[group] as { id: string; nodes: { element?: Element }[] }[]) {
      const map = verdicts.get(r.id) ?? new Map<Element, AxeVerdict>();
      verdicts.set(r.id, map);
      for (const n of r.nodes) {
        if (n.element === undefined) continue;
        if (!map.has(n.element)) map.set(n.element, verdict);
        if (verdict === 'violation') (violations[r.id] ??= []).push(n.element);
      }
    }
  }
  const byElement = new Map<Element, string[]>();
  const errorsByRule = new Map<string, Map<Element, string[]>>();
  const otherErrors: Record<string, number> = {};
  for (const m of messages) {
    const label = `${m.type === 1 ? 'error' : m.type === 2 ? 'warning' : 'notice'} ${m.code.replace(/^WCAG2AA\./, '')}`;
    if (m.element instanceof Element) byElement.set(m.element, [...(byElement.get(m.element) ?? []), label]);
    if (m.type !== 1) continue;
    const rule = ruleOf(m.code);
    if (rule === null) {
      const short = m.code.replace(/^WCAG2AA\./, '');
      otherErrors[short] = (otherErrors[short] ?? 0) + 1;
      continue;
    }
    const map = errorsByRule.get(rule) ?? new Map<Element, string[]>();
    errorsByRule.set(rule, map);
    if (m.element instanceof Element) map.set(m.element, [...(map.get(m.element) ?? []), m.code.replace(/^WCAG2AA\./, '')]);
  }
  const rules: InPageRule[] = arg.rules.map((rule) => {
    const errors = errorsByRule.get(rule) ?? new Map<Element, string[]>();
    const axeSet = new Set(violations[rule] ?? []);
    const verdict = verdicts.get(rule) ?? new Map<Element, AxeVerdict>();
    let both = 0;
    const htmlcsOnly: InPageRule['htmlcsOnly'] = [];
    for (const [el, codes] of errors) {
      if (axeSet.has(el)) both += 1;
      else htmlcsOnly.push({ ...info(el), codes, axe: verdict.get(el) ?? 'not-checked' });
    }
    const axeOnly: InPageRule['axeOnly'] = [];
    for (const el of axeSet) if (!errors.has(el)) axeOnly.push({ ...info(el), htmlcs: byElement.get(el) ?? [] });
    let count = 0;
    for (const codes of errors.values()) count += codes.length;
    return { rule, axe: axeSet.size, htmlcs: errors.size, htmlcsMessages: count, both, htmlcsOnly, axeOnly };
  });
  const axeViolations: Record<string, { selector: string; snippet: string; text: string }[]> = {};
  for (const rule of arg.rules) axeViolations[rule] = (violations[rule] ?? []).map(info);
  return { axeVersion: (result.testEngine?.version as string | undefined) ?? null, rules, otherErrors, axeViolations };
}

const violationsOf = (axe: AxeCapture | null, rule: AxeRuleId): number | null => (axe?.status === 'ok' ? (axe.rules[rule]?.violations ?? null) : null);

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([promise, new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms)))]).finally(() => clearTimeout(timer));
}

/** The comparison on the page of a capture, right after the scanner's checks (`afterChecks`). Never throws. */
export async function runHtmlcsComparison(page: Page, ours: AxeCapture | null): Promise<HtmlcsComparison> {
  const started = performance.now();
  const { source, version } = await loadHtmlcs();
  const empty = (error: string): HtmlcsComparison => ({
    htmlcsVersion: version,
    axeVersion: null,
    ms: Math.round(performance.now() - started),
    error,
    rules: [],
    otherErrors: {},
    axeViolations: {},
    stable: false,
  });
  let inPage: InPageResult;
  try {
    await page.evaluate(source);
    await page.evaluate(await loadAxeSource());
    inPage = await withTimeout(page.evaluate(compareInPage, { rules: [...AXE_RULES], patterns: HTMLCS_PATTERNS }), 45_000);
  } catch (error) {
    return empty(error instanceof Error ? (error.message.split('\n')[0] ?? 'error') : String(error));
  }
  const again = await runAxeInPlaywright(page, await loadAxeSource(), 20_000);
  const rules = AXE_RULES.map((rule): HtmlcsRuleComparison => {
    const r = inPage.rules.find((x) => x.rule === rule);
    return {
      rule,
      ours: violationsOf(ours, rule),
      oursAgain: violationsOf(again, rule),
      axe: r?.axe ?? 0,
      htmlcs: r?.htmlcs ?? 0,
      htmlcsMessages: r?.htmlcsMessages ?? 0,
      both: r?.both ?? 0,
      htmlcsOnly: r?.htmlcsOnly ?? [],
      axeOnly: r?.axeOnly ?? [],
    };
  });
  return {
    htmlcsVersion: version,
    axeVersion: inPage.axeVersion,
    ms: Math.round(performance.now() - started),
    error: null,
    rules,
    otherErrors: inPage.otherErrors,
    axeViolations: inPage.axeViolations,
    stable: rules.every((r) => r.ours !== null && r.ours === r.oursAgain && r.ours === r.axe),
  };
}
