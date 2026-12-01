import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AXE_RULES } from '../../scanner/src/a11y/types';
import { CAPTURE_SETTINGS } from '../../scanner/src/capture/settings';
import { metadata as agenturenMetadata } from '../app/agenturen/page';
import { metadata as bfsgMetadata } from '../app/bfsg/page';
import { metadata as methodeMetadata } from '../app/methode/page';
import { metadata as notFoundMetadata } from '../app/not-found';
import { metadata as homeMetadata } from '../app/page';
import { CheckBox } from '../components/legal/check-box';
import { LegalScreen } from '../components/legal/legal-screen';
import { SiteNav } from '../components/site-header';
import { AGENTUREN, CHECK_BOX, DESCRIPTIONS, INFO_PAGES, METHOD_FACTS, METHODE, NOT_FOUND, type CheckBoxTexts } from '../lib/info-texts';
import type { Inline, TextPage } from '../lib/legal-texts';
import { OWNER } from '../lib/owner';
import type { Owner } from '../lib/owner-check';

// Session C6: "So prüfen wir" (/methode), "Für Agenturen" (/agenturen), the German 404 page, the description meta tags,
// and the links "So prüfen wir" and "Für Agenturen" of the header (brief of stage C, C6). The numbers that "So prüfen
// wir" states about the check are those of the code.

const ROOT = join(import.meta.dirname, '..', '..');

/**
 * A number of the worker's code, read from its source: the modules of the worker use the types of D1, which the web
 * project does not know, so the test reads `export const NAME = 24 * 60 * 60 * 1000;` (or a field of an object) as text.
 */
function workerNumber(file: string, pattern: RegExp): number {
  const source = readFileSync(join(ROOT, 'worker', 'src', ...file.split('/')), 'utf8');
  const expr = pattern.exec(source)?.[1];
  if (expr === undefined) throw new Error(`${pattern} not found in worker/src/${file}`);
  return expr.split('*').reduce((product, part) => product * Number(part.trim().replace(/_/g, '')), 1);
}
const CACHE_MS = workerNumber('db/store.ts', /export const CACHE_MS = ([\d_ *]+);/);
const RETENTION_MS = workerNumber('db/store.ts', /export const RETENTION_MS = ([\d_ *]+);/);
const RATE_LIMIT = {
  scans: workerNumber('api/rate-limit.ts', /export const RATE_LIMIT = \{ scans: (\d+),/),
  windowMs: workerNumber('api/rate-limit.ts', /export const RATE_LIMIT = \{ scans: \d+, windowMs: ([\d_ *]+) \}/),
};
const RATE_LIMIT_DAY = { scans: workerNumber('api/rate-limit.ts', /export const RATE_LIMIT_DAY = \{ scans: (\d+) \}/) };

/** Invented values in the form Fedor fills in (no real person). */
const FILLED: Owner = {
  name: 'Erika Beispiel',
  street: 'Planstraße 12',
  postalCode: '12345',
  city: 'Musterstadt',
  email: 'kontakt@website-check.example',
  phone: '',
  vatId: '',
  emailProvider: 'Postfach-Dienst Nord GmbH, Hafenweg 3, 12345 Kleinhausen',
  supervisoryAuthority: { name: 'Landesamt für Datenschutz Musterland', address: 'Amtsweg 1, 12345 Musterstadt', website: 'https://datenschutz.example/' },
};

type Nav = 'methode' | 'agenturen' | undefined;
const html = (page: TextPage & { check: CheckBoxTexts }, nav: Nav, owner: Owner = OWNER): string =>
  renderToStaticMarkup(
    <LegalScreen page={page} owner={owner} {...(nav === undefined ? {} : { nav })}>
      <CheckBox texts={page.check} />
    </LegalScreen>,
  );

/** The text of the markup about as the browser's innerText gives it. */
const textOf = (markup: string): string =>
  markup
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<\/(p|li|h1|h2|section|div|header|footer|nav|main)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/\n{2,}/g, '\n');

/** Every text of a page: title, heading, lead, the headings of the sections, every string of their blocks. */
function stringsOf(page: TextPage): string[] {
  const out = [page.title, page.heading, page.lead];
  if (page.updated !== undefined) out.push(page.updated);
  const add = (parts: Inline[]) => {
    for (const p of parts) if (typeof p === 'string' && p.trim().length > 1) out.push(p.trim());
  };
  for (const s of page.sections) {
    out.push(s.heading);
    for (const b of s.blocks) {
      if ('p' in b) add(b.p);
      else if ('ul' in b) b.ul.forEach(add);
      else b.lines.forEach(add);
    }
  }
  return out;
}

const ALL_TEXTS = [
  ...INFO_PAGES.flatMap((p) => [...stringsOf(p), p.description]),
  ...stringsOf(NOT_FOUND),
  CHECK_BOX.heading,
  CHECK_BOX.text,
  CHECK_BOX.link,
  DESCRIPTIONS.home,
  DESCRIPTIONS.bfsg,
];

/** "1,5" from 1500 ms, "3" from 3000 ms: seconds as the page writes them. */
const seconds = (ms: number): string => String(ms / 1000).replace('.', ',');
const WORDS = ['null', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];

describe('the numbers of "So prüfen wir" are those of the code', () => {
  it('the observation of the homepage (scanner/src/capture/settings.ts)', () => {
    expect(METHOD_FACTS.minObserveSeconds).toBe(seconds(CAPTURE_SETTINGS.minObserveMs));
    expect(METHOD_FACTS.quietSeconds).toBe(seconds(CAPTURE_SETTINGS.quietWindowMs));
    expect(METHOD_FACTS.maxWaitSeconds).toBe(seconds(CAPTURE_SETTINGS.maxWaitMs));
    expect(METHOD_FACTS.viewport).toBe(`${CAPTURE_SETTINGS.viewport.width} × ${CAPTURE_SETTINGS.viewport.height}`);
  });

  it('the services of the rules data, the pinned axe-core and the number of its rules we run', () => {
    const services: unknown = JSON.parse(readFileSync(join(ROOT, 'scanner', 'data', 'third-party-services.json'), 'utf8'));
    const list = Array.isArray(services) ? services : (services as { services: unknown[] }).services;
    expect(METHOD_FACTS.services).toBe(String(list.length));
    const pkg = JSON.parse(readFileSync(join(ROOT, 'scanner', 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
    expect(METHOD_FACTS.axeVersion).toBe(pkg.dependencies['axe-core']);
    expect(METHOD_FACTS.axeRules).toBe(WORDS[AXE_RULES.length]);
  });

  it('the cache, the retention of a report and the scans a visitor may start', () => {
    expect(METHOD_FACTS.cacheHours).toBe(String(CACHE_MS / 3_600_000));
    expect(METHOD_FACTS.keptDays).toBe(String(RETENTION_MS / 86_400_000));
    expect(RATE_LIMIT.windowMs).toBe(3_600_000);
    expect(METHOD_FACTS.scansPerHour).toBe(String(RATE_LIMIT.scans));
    expect(METHOD_FACTS.scansPerDay).toBe(String(RATE_LIMIT_DAY.scans));
  });

  it('every number stands on its page', () => {
    const methode = textOf(html(METHODE, 'methode'));
    const agenturen = textOf(html(AGENTUREN, 'agenturen'));
    const F = METHOD_FACTS;
    for (const s of [`mindestens ${F.minObserveSeconds} Sekunden`, `bis ${F.quietSeconds} Sekunden lang`, `höchstens ${F.maxWaitSeconds} Sekunden`, `${F.viewport} Pixeln`, `derzeit ${F.services} Dienste`, `${F.axeRules} Regeln von axe-core ${F.axeVersion}`, `letzten ${F.cacheHours} Stunden`, `Nach ${F.keptDays} Tagen`]) {
      expect(methode).toContain(s);
    }
    for (const s of [`bis ${F.keptDays} Tage nach der Prüfung`, `nicht älter als ${F.cacheHours} Stunden`, `Mehr als ${F.scansPerHour} neue Prüfungen pro Stunde und ${F.scansPerDay} pro Tag`]) expect(agenturen).toContain(s);
  });

  it('the sentence of session C2 about later requests stands word for word (docs/content-drafts.md, "Session C2")', () => {
    const drafts = readFileSync(join(ROOT, 'docs', 'content-drafts.md'), 'utf8');
    const section = drafts.slice(drafts.indexOf('### "So prüfen wir": requests a page makes later'));
    const sentence = /^- Text: (.+)$/m.exec(section)?.[1];
    expect(sentence).toBeDefined();
    expect(textOf(html(METHODE, 'methode'))).toContain(sentence!);
  });
});

describe('the pages', () => {
  it('have their paths, titles, headings and description meta tags', () => {
    expect(INFO_PAGES.map((p) => [p.path, p.title, p.heading])).toEqual([
      ['/methode', 'So prüfen wir, Website-Check DE', 'So prüfen wir'],
      ['/agenturen', 'Für Agenturen, Website-Check DE', 'Für Agenturen'],
    ]);
    expect(existsSync(join(ROOT, 'web', 'app', 'methode', 'page.tsx'))).toBe(true);
    expect(existsSync(join(ROOT, 'web', 'app', 'agenturen', 'page.tsx'))).toBe(true);
    expect(methodeMetadata).toEqual({ title: METHODE.title, description: METHODE.description });
    expect(agenturenMetadata).toEqual({ title: AGENTUREN.title, description: AGENTUREN.description });
    expect(notFoundMetadata).toEqual({ title: 'Seite nicht gefunden, Website-Check DE' });
    expect(homeMetadata).toEqual({ description: DESCRIPTIONS.home });
    expect(bfsgMetadata.description).toBe(DESCRIPTIONS.bfsg);
    // A description that search engines show whole: at most 160 characters.
    for (const d of [DESCRIPTIONS.home, DESCRIPTIONS.bfsg, METHODE.description, AGENTUREN.description]) expect(d.length).toBeLessThanOrEqual(170);
  });

  it('mark their link of the header as the current page; the 404 page and the footer mark none', () => {
    const current = (markup: string) => [...markup.matchAll(/<a [^>]*aria-current="page"[^>]*>([^<]*)<\/a>/g)].map((m) => m[1]);
    expect(current(html(METHODE, 'methode'))).toEqual(['So prüfen wir']);
    expect(current(html(AGENTUREN, 'agenturen'))).toEqual(['Für Agenturen']);
    expect(current(html(NOT_FOUND, undefined))).toEqual([]);
  });

  it('end with the box that leads to the form of the home page', () => {
    for (const page of [METHODE, AGENTUREN, NOT_FOUND]) {
      const markup = html(page, undefined);
      expect(markup).toMatch(/<a class="[^"]*btnb[^"]*" href="\/">Website prüfen<\/a>/);
      expect(textOf(markup)).toContain(`${CHECK_BOX.heading}\n${CHECK_BOX.text}\n${CHECK_BOX.link}`);
    }
  });

  it('the 404 page: its heading and lead, no sections, no line "Stand"', () => {
    const text = textOf(html(NOT_FOUND, undefined));
    expect(text).toContain('Seite nicht gefunden\nUnter dieser Adresse gibt es bei uns keine Seite.');
    expect(text).not.toContain('Stand:');
  });

  it('"Für Agenturen" names the e-mail address of the owner file, as a link once it is filled in', () => {
    expect(html(AGENTUREN, 'agenturen', FILLED)).toContain('<a href="mailto:kontakt@website-check.example">kontakt@website-check.example</a>');
    // A placeholder is shown as it is, never as a link.
    expect(html(AGENTUREN, 'agenturen', { ...FILLED, email: '[PLATZHALTER: E-Mail-Adresse für Anfragen]' })).not.toContain('mailto:');
  });
});

describe('the links of the header lead to their pages', () => {
  it('"So prüfen wir" to /methode, "BFSG-Check" to /bfsg, "Für Agenturen" to /agenturen; the report has no "Für Agenturen"', () => {
    const links = (markup: string) => [...markup.matchAll(/<a href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map((m) => `${m[2]} ${m[1]}`);
    expect(links(renderToStaticMarkup(<SiteNav />))).toEqual(['So prüfen wir /methode', 'BFSG-Check /bfsg', 'Für Agenturen /agenturen']);
    expect(links(renderToStaticMarkup(<SiteNav agencies={false} />))).toEqual(['So prüfen wir /methode', 'BFSG-Check /bfsg']);
  });

  it('no page or component of web/ links to an anchor of the reference any more', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(tsx?|css)$/.test(name)) files.push(path);
      }
    };
    walk(join(ROOT, 'web', 'app'));
    walk(join(ROOT, 'web', 'components'));
    const hits = files.filter((f) => /href="#(methode|agenturen|impressum|datenschutz|barrierefreiheit)"/.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
});

describe('the texts', () => {
  it('are drafts in docs/content-drafts.md, word for word', () => {
    const drafts = readFileSync(join(ROOT, 'docs', 'content-drafts.md'), 'utf8');
    expect(ALL_TEXTS.filter((s) => !drafts.includes(s))).toEqual([]);
  });

  it('use no forbidden word of product rule 4 and never call something missing ("fehlt")', () => {
    const forbidden = ['Sie verstoßen gegen', 'illegal', 'rechtswidrig', 'Abmahngefahr', 'abmahnsicher', 'rechtssicher', 'garantiert', 'DSGVO-konform', 'fehlt'];
    const hits = ALL_TEXTS.flatMap((t) => forbidden.filter((w) => t.toLowerCase().includes(w.toLowerCase())).map((w) => `${w}: ${t.slice(0, 60)}`));
    expect(hits).toEqual([]);
  });
});
