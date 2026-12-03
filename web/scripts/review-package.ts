// Session C7 (brief of stage C): the review package for the native speaker. One file with every German text of the site
// and of the drafts, grouped by page, each with a short note in English on what it says and where it appears. The texts
// are read from the sources with TypeScript's parser (nothing is run), so the package follows the code:
// `npm run review:package` writes docs/review-package.md, and a unit test checks that the committed file is current
// (web/test/review-package.test.ts). Since C8 in two parts (`PARTS`), and the final texts of the reference say that they
// need no review (`STATUS_LABELS`).
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = join(import.meta.dirname, '..', '..');
export const PACKAGE_FILE = 'docs/review-package.md';

// Session C8 (Fedor, 01.12.2026): the package in two parts. "Vor dem Start": every text of the pages themselves, the same
// for every visitor (the legal pages, the home page, the lead form, the scan screen, the frame of the report with its
// head and notes, the BFSG page, "So prüfen wir", "Für Agenturen", the 404 page), to be reviewed before the launch.
// "Nach dem Start": the texts of findings and fixes, which a report shows only for what its check found, and the texts
// of stage D. The final texts of the design reference are marked as needing no review.
export const PARTS = [
  {
    part: 1,
    title: 'Part 1: Vor dem Start (before the launch)',
    note: 'Every text of the pages themselves, the same for every visitor: the legal pages, the header and footer, the home page with the form, the lead form, the scan screen, the frame of the report (its head, measures, labels, notes and states), the BFSG page, "So prüfen wir", "Für Agenturen" and the 404 page. Please review this part before the launch.',
  },
  {
    part: 2,
    title: 'Part 2: Nach dem Start (after the launch)',
    note: 'The texts of findings and fixes: a report shows each only when its check found that point. Then the texts of stage D, which no live page shows yet. This part can follow after the launch.',
  },
] as const;
type PartNumber = (typeof PARTS)[number]['part'];

/** The pages of the package, in their order, with the note on each and the part it belongs to. */
export const GROUPS = [
  { key: 'legal', part: 1, title: 'Legal pages: Impressum, Datenschutzerklärung, Erklärung zur Barrierefreiheit', note: "Drafts by the developer, not legal advice. Values in braces come from the owner file and are filled in by the owner. The legal points themselves are for the owner and the owner's review; please look at the German." },
  { key: 'shared', part: 1, title: 'Every page: header, footer, page frame', note: 'The header with the main navigation and the footer with the legal links stand on every page; the frame sets the language and the title pattern.' },
  { key: 'home', part: 1, title: 'Home page (/)', note: 'The start page: the promise, the form "Website prüfen", the drawing with the four layers of "Was wir messen", what the report contains. The form texts also cover its refusals and waiting states (the form is on the home page, the BFSG page and the information pages).' },
  { key: 'lead', part: 1, title: 'Lead form (/anfrage, "Hilfe bei der Umsetzung anfragen")', note: 'The form a visitor reaches from the help button of a report: the fields, the messages for refused fields and limits, the waiting line, the thank-you box.' },
  { key: 'scan', part: 1, title: 'Scan screen (/pruefung)', note: 'The screen while a check runs: the plotter drawing, the protocol of the steps, the queue and its states, the panel "Bericht öffnen" with a one-line summary.' },
  { key: 'report', part: 1, title: 'Report (/bericht): head, frame and notes', note: 'The frame of every report, the same whatever the check found: the head with the facts and its actions, the measures ("Prüfmaße") with their names and results, the headings of "Drei Dinge sollten Sie zuerst beheben", the time line "Zeitschnitt A–A", the list of services ("Stückliste") with its words, the labels of the finding cards, the notes (the country of the visit, the closing line), the heading of the list "Bitte selbst prüfen", the help block, the title block, and the states of the page (loading, not found, error).' },
  { key: 'bfsg', part: 1, title: 'BFSG page (/bfsg)', note: 'The decision scheme "Gilt das BFSG für Sie?": three yes/no questions, the four results, and the box "Gut zu wissen". Its statements about the law are checked against their sources in docs/rules-sources.md.' },
  { key: 'info', part: 1, title: 'Information pages: "So prüfen wir" (/methode), "Für Agenturen" (/agenturen), 404 page, descriptions', note: 'How the check works and what it does not see, what agencies can do with it, the German 404 page, and the description meta tags of the pages (shown by search engines).' },
  { key: 'findings', part: 2, title: 'Report (/bericht): findings, fixes and manual checks', note: 'The texts that depend on what a check found: the titles of the findings, "Was passiert" and "Warum das wichtig ist", the steps by system ("Montageanleitung"), and the texts of the points of "Bitte selbst prüfen". A report shows only those of its own findings.' },
  { key: 'services', part: 2, title: 'Names of services with a German part', note: "The short names of third-party services as the report shows them, where a German word is ours (the brand part is checked against the brands' own pages, not for the review)." },
  { key: 'stage-d', part: 2, title: 'Report, stage D (only on the example page, not on the live site)', note: 'The "Revisionen" table and the button "Arbeitsauftrag für Ihren Entwickler" are designed for the second wave; they show only on the example report. Review them only if time allows.' },
] as const;
type GroupKey = (typeof GROUPS)[number]['key'];

/**
 * Session C8: the texts of the three files of report texts that belong to the findings and fixes (part 2), by the name
 * of the constant that holds them; the other names of these files are the frame of the report (part 1). A new name in
 * one of these files must be put into one of the two lists, or the package is not written.
 */
const REPORT_TEXT_NAMES: Record<string, { findings: readonly string[]; frame: readonly string[] }> = {
  'web/lib/report-texts.ts': {
    findings: ['TITLE_TEMPLATES', 'SERVICE_TITLES', 'SERVICE_TITLE', 'GENERAL_TITLE'],
    frame: ['REPORT_TEXTS', 'STATE_DRAFTS', 'PAGE_TEXTS', 'FILE_TYPE_WORDS', 'MEASURE_NAMES', 'RESULT_TEXTS', 'STATE_TEXTS', 'MEASURE_VALUE_TEXTS', 'AREA_TEXTS', 'RISK_TEXTS'],
  },
  'web/lib/report-detail-texts.ts': {
    findings: ['FINDING_TEXTS', 'FIX_TEXTS', 'FONTS_GENERAL', 'HEADER_STEPS', 'HEADER_STEPS_FRAME', 'SERVICE_FIX', 'SHOPIFY_CONSENT_APP', 'CONSENT_MODE', 'THIRD_PARTY_FIX', 'THIRD_PARTY_HAPPENS', 'THIRD_PARTY_TARGET', 'THIRD_PARTY_WHY', 'wixCustomCode'],
    frame: ['DETAIL_TEXTS', 'HELP_TASKS', 'HEAD_ACTION_TEXTS', 'LEAD_FORM_PRINTED', 'NEW_SCAN', 'CATEGORY_WORDS', 'DATA_LOCATION_TEXTS', 'CONSENT_TAGS', 'WORDS', 'secondsText', 'FIX_SYSTEM_NAMES'],
  },
  'web/lib/report-checks-texts.ts': {
    findings: ['CHECK_TEXTS', 'CHECK_TITLES_ONE', 'CHECK_NAMES', 'FIELD_NAMES'],
    frame: ['CHECKS_TEXTS'],
  },
};

/** The group of a text of the report: its frame, or the findings and fixes (by `REPORT_TEXT_NAMES`). */
function reportGroupOf(file: string, path: string): 'report' | 'findings' {
  const names = REPORT_TEXT_NAMES[file];
  if (names === undefined) return 'report';
  const name = path.split(/[.[]/)[0] ?? '';
  if (names.findings.includes(name)) return 'findings';
  if (names.frame.includes(name)) return 'report';
  throw new Error(`${file}: the texts of "${name}" are in neither list of REPORT_TEXT_NAMES (web/scripts/review-package.ts); put the name into one`);
}

/** Which page a source file belongs to. */
function groupOf(file: string): GroupKey | null {
  const f = file.replace(/\\/g, '/');
  if (/web\/components\/site-(header|footer)\.tsx$/.test(f) || f === 'web/app/layout.tsx') return 'shared';
  if (f.startsWith('web/components/home/') || f === 'web/lib/scan-texts.ts' || f === 'web/lib/form-view.ts' || f === 'web/app/page.tsx') return 'home';
  if (f.startsWith('web/components/scan/') || f === 'web/lib/scan-view.ts' || f === 'web/lib/scan-api.ts' || f.startsWith('web/app/pruefung/')) return 'scan';
  if (f === 'web/lib/report-stage-d-texts.ts' || f === 'web/components/report/stage-d.tsx') return 'stage-d';
  if (f.startsWith('web/components/report/') || /^web\/lib\/report-/.test(f) || f.startsWith('web/app/bericht/')) return 'report';
  if (f.startsWith('web/components/bfsg/') || f === 'web/lib/bfsg-view.ts' || f.startsWith('web/app/bfsg/')) return 'bfsg';
  if (f === 'web/lib/info-texts.ts' || /^web\/app\/(methode|agenturen)\//.test(f) || f === 'web/app/not-found.tsx') return 'info';
  if (f.startsWith('web/components/legal/') || f === 'web/lib/legal-texts.ts' || /^web\/app\/(impressum|datenschutz|barrierefreiheit)\//.test(f)) return 'legal';
  if (f.startsWith('web/components/lead/') || /^web\/lib\/lead-/.test(f) || f.startsWith('web/app/anfrage/')) return 'lead';
  return null;
}

/** Files whose strings are visible texts by their nature (a capitalised single word counts there too). */
const TEXT_FILES = /(-texts\.ts|bfsg-view\.ts)$/;
/** JSX attributes that hold visible or spoken text. */
const TEXT_ATTRIBUTES = new Set(['aria-label', 'title', 'alt', 'placeholder', 'label', 'content', 'aria-description', 'aria-roledescription']);
/** Files with no text for visitors (build checks, workers, example data, storage). */
const SKIP = /(?:^|\/)(?:example-[^/]*|[^/]*\.example\.tsx|altcha-worker\.ts|owner-check\.ts|scan-store\.ts|fonts\.ts)$/;

const GERMAN_WORDS = new Set(
  'der die das den dem des und oder nicht nichts kein keine keinen keiner sie ihr ihre ihren ihrem ihrer ist sind war für mit bei wir uns unser unsere unseren ein eine einen einem einer auf von vom zu zum zur im am aus nach wird werden wurde auch nur noch alle jede jeder jedes jedem dieser diese dieses wenn weil dass wie was wo hier seit bis über unter vor ohne gibt hat haben kann können muss soll sollte bitte neue neuen seite seiten prüfung prüfen bericht dienst dienste fund funde punkt punkte anfrage schritte geprüft gefunden manuell erfüllt heute morgen uhr tag tage stunde minuten sekunden etwa mind eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf automatisch erkannt offen teilweise unbekannt vorhanden fehlt'.split(' '),
);
// Only words that are not German too ("an", "in" and "was" are both: "Verkaufen Sie online an Verbraucher?").
const ENGLISH_WORDS = new Set('the and of is not to with for on are be this that it from by or as at no failed missing error found cannot could should'.split(' '));

/** A string that reads as German text a visitor can see (ids, paths, class names and English messages are not). */
export function isGermanText(text: string, textContext: boolean): boolean {
  const t = text.trim();
  if (!/[A-Za-zÄÖÜäöüß]{2}/.test(t)) return false;
  // Addresses, paths, anchors and class names; ". Wir antworten …" after a link is text.
  if (/^(https?:|mailto:|data:|\/|\.(?!\s)|#|@|--)/.test(t)) return false;
  if (/^[A-Za-z0-9]+(?:[-_.:/][A-Za-z0-9]+)+$/.test(t)) return false;
  if (/^[a-z]+(?:[A-Z][a-z0-9]*)+$/.test(t)) return false; // an identifier such as "postalCode"
  const words = t.toLowerCase().match(/[a-zäöüß]+/g) ?? [];
  const german = words.filter((w) => GERMAN_WORDS.has(w)).length + (/[äöüÄÖÜß„“–]/.test(t) ? 1 : 0);
  const english = words.filter((w) => ENGLISH_WORDS.has(w)).length;
  if (german > 0) return german > english;
  // In a file of texts or as JSX text, words with a capitalised one (German nouns are) and no English one: "Hinweis",
  // "Stand: November 2026", "{count} Bilder als Schmuckbilder markiert", "mittleres Risiko"; not a key such as "email".
  if (!textContext || english > 0) return false;
  return /(?:^|[^A-Za-zÄÖÜäöüß])[A-ZÄÖÜ](?:[a-zäöüß]+|[A-ZÄÖÜ]{2,})/.test(t.replace(/\{[^}]*\}/g, ' '));
}

export interface Entry {
  group: GroupKey;
  text: string;
  file: string;
  line: number;
  path: string;
  note: string;
  status: 'reference' | 'draft';
}

const nameText = (name: ts.PropertyName | ts.BindingName): string =>
  ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name) || ts.isPrivateIdentifier(name) ? name.text : name.getText();

/** Where a string stands: the variable, function or property chain that holds it. */
function pathOf(node: ts.Node): string {
  const parts: string[] = [];
  let cur: ts.Node = node;
  while (cur.parent !== undefined) {
    const p: ts.Node = cur.parent;
    if (ts.isPropertyAssignment(p) && p.initializer === cur) parts.unshift(nameText(p.name));
    else if (ts.isArrayLiteralExpression(p)) parts.unshift(`[${p.elements.indexOf(cur as ts.Expression)}]`);
    else if ((ts.isVariableDeclaration(p) && p.initializer === cur) || ts.isFunctionDeclaration(p)) {
      if (p.name !== undefined) parts.unshift(nameText(p.name));
      break;
    } else if (ts.isMethodDeclaration(p) || ts.isPropertyDeclaration(p)) parts.unshift(nameText(p.name));
    cur = p;
  }
  return parts.join('.').replace(/\.\[/g, '[');
}

/** The comment nearest above a string (its own line, its property, its object, its declaration), cleaned to one or two sentences. */
function noteOf(node: ts.Node, source: string): string {
  let cur: ts.Node | undefined = node;
  while (cur !== undefined && !ts.isSourceFile(cur)) {
    const ranges = ts.getLeadingCommentRanges(source, cur.pos) ?? [];
    if (ranges.length > 0 && !ts.isJsxText(cur) && !ts.isJsxExpression(cur)) {
      const raw = ranges.map((r) => source.slice(r.pos, r.end)).join(' ');
      const clean = raw
        .replace(/\/\*\*?|\*\/|^\s*\*|\/\//gm, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^(?:Session [^:]{1,60}|Review [^:]{1,60}|Fedor[^:]{0,60}|DRAFT|Drafts?)[:.]\s*/i, '');
      if (clean.length > 0) {
        // Sentences end at . ! ? before a space and a capital, a quote or a bracket ("start.html" is no end).
        const sentences = clean.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ"„(`])/);
        let out = '';
        for (const s of sentences) {
          if (out.length > 0 && out.length + s.length > 260) break;
          out += `${out.length > 0 ? ' ' : ''}${s}`;
        }
        return out.length > 400 ? `${out.slice(0, 397)}…` : out;
      }
    }
    cur = cur.parent;
  }
  return '';
}

/** The text of a template with its placeholders shown as {expression}. */
function templateText(node: ts.TemplateExpression): string {
  return node.head.text + node.templateSpans.map((s) => `{${s.expression.getText().replace(/\s+/g, ' ')}}${s.literal.text}`).join('');
}

function listFiles(dir: string): string[] {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return listFiles(path);
      return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
    });
}

const decode = (s: string): string =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&shy;/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)));
const normalise = (s: string): string => s.replace(/­/g, '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

/** The visible text of the reference pages (design/reference), for the mark "reference". */
function referenceText(): string {
  const dir = join(ROOT, 'design', 'reference');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.html'))
    .sort()
    .map((f) => {
      const html = readFileSync(join(dir, f), 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ');
      const attributes = [...html.matchAll(/\s(?:aria-label|title|alt|placeholder|content)="([^"]*)"/g)].map((m) => m[1]);
      return normalise(decode([html.replace(/<[^>]+>/g, ' '), ...attributes].join(' ')));
    })
    .join(' ');
}

function statusOf(text: string, reference: string): 'reference' | 'draft' {
  const t = normalise(text);
  // A word of two letters ("Ja") as a whole word of the reference.
  if (/^[A-Za-zÄÖÜäöüß]{2}$/.test(t)) return ` ${reference} `.includes(` ${t} `) ? 'reference' : 'draft';
  const parts = t
    .split(/\{[^}]*\}/)
    .map((p) => p.trim())
    .filter((p) => /[A-Za-zÄÖÜäöüß]{3}/.test(p));
  return parts.length > 0 && parts.every((p) => reference.includes(p)) ? 'reference' : 'draft';
}

/** Every German text of the web sources, with where it stands and its note. */
export function collectEntries(): Entry[] {
  const reference = referenceText();
  const files = ['web/lib', 'web/components', 'web/app'].flatMap((d) => listFiles(join(ROOT, d))).map((p) => relative(ROOT, p).replace(/\\/g, '/'));
  const entries: Entry[] = [];
  for (const file of files.sort()) {
    if (SKIP.test(file)) continue;
    const group = groupOf(file);
    if (group === null) continue;
    const source = readFileSync(join(ROOT, file), 'utf8');
    const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const textFile = TEXT_FILES.test(file);
    const add = (node: ts.Node, raw: string, textContext: boolean) => {
      const text = normalise(raw);
      // A template that is an address or an id once its placeholders are out ("fund-{number}", "{path}?bericht={id}").
      const fixed = text.replace(/\{[^}]*\}/g, '').trim();
      if (fixed !== text && /^[A-Za-z0-9?=&/._#-]*$/.test(fixed)) return;
      if (!isGermanText(text, textContext)) return;
      const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
      const path = pathOf(node);
      entries.push({ group: group === 'report' ? reportGroupOf(file, path) : group, text, file, line, path, note: noteOf(node, source), status: statusOf(text, reference) });
    };
    const visit = (node: ts.Node): void => {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node) || ts.isCaseClause(node)) return;
      if (ts.isJsxAttribute(node)) {
        const name = node.name.getText(sf);
        if (!TEXT_ATTRIBUTES.has(name)) return;
        if (node.initializer !== undefined && ts.isStringLiteral(node.initializer)) {
          add(node.initializer, node.initializer.text, true);
          return;
        }
      }
      if (ts.isPropertyAssignment(node) && (ts.isStringLiteral(node.name) || ts.isIdentifier(node.name))) {
        visit(node.initializer);
        return;
      }
      if (ts.isBinaryExpression(node) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken].includes(node.operatorToken.kind)) return;
      if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && ['startsWith', 'endsWith', 'includes', 'test', 'match', 'replace', 'split', 'get', 'has', 'querySelector', 'getAttribute'].includes(node.expression.name.text)) {
        visit(node.expression.expression);
        return;
      }
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
        add(node, node.text, textFile);
        return;
      }
      if (ts.isTemplateExpression(node)) {
        add(node, templateText(node), textFile);
        return;
      }
      if (ts.isJsxText(node)) {
        if (node.text.trim() !== '') add(node, node.text, true);
        return;
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
  return entries;
}

/** The short names of services that hold a German part (in parentheses). */
function serviceEntries(): Entry[] {
  const file = 'scanner/data/third-party-services.json';
  const source = readFileSync(join(ROOT, file), 'utf8');
  const lines = source.split('\n');
  const data = JSON.parse(source) as { services: { id: string; shortName: string }[] };
  return data.services
    .filter((s) => /\(.+\)/.test(s.shortName) && isGermanText(s.shortName.replace(/^.*\((.+)\).*$/, '$1'), true))
    .map((s) => ({
      group: 'services' as const,
      text: s.shortName,
      file,
      line: lines.findIndex((l) => l.includes(`"shortName": ${JSON.stringify(s.shortName)}`)) + 1,
      path: s.id,
      note: 'The name of the service in the list of services and on its card; only the part in parentheses is ours.',
      status: 'draft' as const,
    }));
}

const quote = (text: string): string => `«${text.replace(/\|/g, '\\|')}»`;

/** Session C8: how the status of an entry is written. A final text of the design reference needs no review. */
export const STATUS_LABELS = { reference: 'reference: final, no review needed', draft: 'draft: please review' } as const;

/**
 * Session C10c (Fedor's answer 2 of 03.12.2026): one separate question to the reviewer, in a short block at the start
 * of part 1, about a line that the package marks as final text of the reference, so that the owner can send the file as
 * it is. The block quotes the line and names its entry; it changes no text of the package. The package is not written
 * when the line is no longer one of its entries.
 */
export const SEPARATE_QUESTION = {
  title: 'One separate question before the review',
  text: 'Soll nach Gesetz und Richtlinie, Ist auf Ihrer Startseite',
  body: (entry: number): string =>
    `Entry ${entry}, "Soll nach Gesetz und Richtlinie, Ist auf Ihrer Startseite", stands next to the heading "Prüfmaße" of every report, above the table of measures with a target ("Soll") and the value found on the site ("Ist"). It is final copy of the design reference, so the list marks it as needing no review; we ask about this one line anyway. "Richtlinie" is meant as recommendations and technical guidelines (the table also holds "Sicherheits-Header 5 von 5", which no law requires), not as an EU directive. **Question:** does the line say that to a German reader, or does it suggest that every target in the table is a legal duty? If the latter, which wording would you propose?`,
} as const;

/** The number of texts of each part, with the final texts of the reference among them (they need no review). */
export interface PartCount {
  part: PartNumber;
  texts: number;
  reference: number;
  drafts: number;
}

/** The package as Markdown. */
export function buildReviewPackage(): string {
  return buildPackage().text;
}

/** The package and the numbers of its two parts. */
export function buildPackage(): { text: string; parts: PartCount[] } {
  const all = [...collectEntries(), ...serviceEntries()];
  // The same text in the same group once, with all its places.
  const merged: { entry: Entry; places: string[] }[] = [];
  const seen = new Map<string, { entry: Entry; places: string[] }>();
  for (const e of all) {
    const key = `${e.group}\u0000${e.text}`;
    const place = `${e.file}:${e.line}${e.path === '' ? '' : ` (${e.path})`}`;
    const known = seen.get(key);
    if (known !== undefined) {
      known.places.push(place);
      continue;
    }
    const item = { entry: e, places: [place] };
    seen.set(key, item);
    merged.push(item);
  }
  const partOf = (m: { entry: Entry }): PartNumber => GROUPS.find((g) => g.key === m.entry.group)?.part ?? 2;
  const countOf = (items: { entry: Entry }[]): { texts: number; reference: number; drafts: number } => {
    const reference = items.filter((m) => m.entry.status === 'reference').length;
    return { texts: items.length, reference, drafts: items.length - reference };
  };
  const parts: PartCount[] = PARTS.map((p) => ({ part: p.part, ...countOf(merged.filter((m) => partOf(m) === p.part)) }));
  const counts = countOf(merged);
  const partLine = (c: { texts: number; reference: number; drafts: number }): string =>
    `${c.texts} texts: ${c.drafts} drafts to review, ${c.reference} final texts of the reference that need no review`;
  const out: string[] = [
    '# German texts of Website-Check DE for the native-speaker review',
    '',
    'Written by `npm run review:package` (web/scripts/review-package.ts) from the sources of the site; do not edit this file by hand, change the text in its source and run the command again. A unit test checks that this file is current.',
    '',
    `**${counts.texts} texts** in ${GROUPS.length} groups and two parts (the same text on the same page is listed once, with all its places). ${counts.reference} of them stand word for word in the approved design reference: final copy, marked "${STATUS_LABELS.reference}" (please change one only for a real error). The other ${counts.drafts} are drafts by the developer, marked "${STATUS_LABELS.draft}".`,
    '',
    ...PARTS.map((p, i) => `- ${p.title}: ${partLine(parts[i]!)}.`),
    '',
    "How to read an entry: the German text in «», where it stands in the code (file, line and the name of the text), and its status. A note in English above a run of entries says what they are for and where they appear. Placeholders in braces are filled in by the page: `{n}` a number, `{system}` the name of a system such as WordPress, `{country}` a country, and so on; an expression such as `{n === 1 ? 'Fund' : 'Funde'}` shows the alternatives.",
    '',
    'Please mark corrections next to the number of the entry. Wording rules of the product: no text accuses the owner of a site of breaking the law, none promises legal safety or compliance, none warns of fines or warning letters; when something is unsure, the text says "bitte manuell prüfen", never "fehlt".',
    '',
  ];
  // The numbers of the entries in the order they are written, for the separate question (session C10c).
  const ordered = PARTS.flatMap((p) => GROUPS.filter((g) => g.part === p.part).flatMap((g) => merged.filter((m) => m.entry.group === g.key)));
  const questionEntry = ordered.findIndex((m) => m.entry.text === SEPARATE_QUESTION.text) + 1;
  if (questionEntry === 0) throw new Error(`The line of the separate question is not an entry of the package: ${SEPARATE_QUESTION.text}`);
  let number = 0;
  for (const [i, p] of PARTS.entries()) {
    out.push(`## ${p.title}`, '', `${p.note} (${partLine(parts[i]!)})`, '');
    if (p.part === 1) out.push(`### ${SEPARATE_QUESTION.title}`, '', SEPARATE_QUESTION.body(questionEntry), '');
    for (const g of GROUPS.filter((x) => x.part === p.part)) {
      const items = merged.filter((m) => m.entry.group === g.key);
      if (items.length === 0) continue;
      out.push(`### ${g.title}`, '', `${g.note} (${items.length} texts)`, '');
      let lastNote: string | null = null;
      for (const { entry, places } of items) {
        number += 1;
        if (entry.note !== lastNote && entry.note !== '') {
          out.push(`*Note: ${entry.note}*`, '');
          lastNote = entry.note;
        }
        out.push(`${number}. ${quote(entry.text)}  `, `   ${places.map((p) => `\`${p}\``).join(', ')} · ${STATUS_LABELS[entry.status]}`, '');
      }
    }
  }
  return { text: `${out.join('\n').trimEnd()}\n`, parts };
}

/** The number of texts of a package file. */
export const textCount = (text: string): number => text.split('\n').filter((l) => /^\d+\. «/.test(l)).length;

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { text, parts } = buildPackage();
  const target = join(ROOT, PACKAGE_FILE);
  writeFileSync(target, text);
  console.log(`${PACKAGE_FILE}: ${textCount(text)} texts`);
  for (const p of parts) console.log(`  part ${p.part}: ${p.texts} texts, ${p.drafts} drafts to review, ${p.reference} final texts of the reference (no review)`);
}
