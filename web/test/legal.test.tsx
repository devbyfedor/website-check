import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, describe, expect, it } from 'vitest';
import { extractImpressumFields } from '../../scanner/src/legal/fields.ts';
import { findLegalLinks } from '../../scanner/src/legal/links.ts';
import { LegalScreen } from '../components/legal/legal-screen';
import { FOOTER_LINKS, SiteFooter } from '../components/site-footer';
import { BARRIEREFREIHEIT, DATENSCHUTZ, IMPRESSUM, LEGAL_PAGES, type Inline, type LegalPage } from '../lib/legal-texts';
import { OWNER } from '../lib/owner';
import { findPlaceholders, ownerProblems, ownerWarnings, type Owner } from '../lib/owner-check';
import { LEGAL_SOURCES, OWNER_FILE, placeholderExit, placeholderReport } from '../scripts/placeholder-gate';

// Session C4: the three legal pages of our own site, the owner file and its placeholders, and the rule that the
// production build fails while a placeholder is left (brief of stage C, merge condition of C4).

const ROOT = join(import.meta.dirname, '..', '..');

/** Invented values in the form Fedor fills in (no real person). */
const FILLED: Owner = {
  name: 'Erika Beispiel',
  street: 'Planstraße 12',
  postalCode: '12345',
  city: 'Musterstadt',
  email: 'kontakt@website-check.example',
  phone: '+49 30 1234567',
  vatId: 'DE123456789',
  emailProvider: 'Postfach-Dienst Nord GmbH, Hafenweg 3, 12345 Kleinhausen',
  supervisoryAuthority: { name: 'Landesamt für Datenschutz Musterland', address: 'Amtsweg 1, 12345 Musterstadt', website: 'https://datenschutz.example/' },
};

/**
 * Session C10a: the owner file as C4 committed it, every field a placeholder. Fedor has filled in the real file since
 * (02.12.2026); the tests of the placeholders use this copy, and the tests of the real file hold in either state.
 */
const TEMPLATE: Owner = {
  name: '[PLATZHALTER: Vor- und Nachname]',
  street: '[PLATZHALTER: Straße und Hausnummer]',
  postalCode: '[PLATZHALTER: Postleitzahl, fünf Ziffern]',
  city: '[PLATZHALTER: Ort]',
  email: '[PLATZHALTER: E-Mail-Adresse für Anfragen]',
  phone: '[PLATZHALTER: Telefonnummer, oder leer lassen]',
  vatId: '[PLATZHALTER: USt-IdNr. (DE und 9 Ziffern), oder leer lassen]',
  emailProvider: '[PLATZHALTER: Anbieter des E-Mail-Postfachs mit Sitz, in einer Zeile]',
  supervisoryAuthority: {
    name: '[PLATZHALTER: Name der zuständigen Datenschutz-Aufsichtsbehörde]',
    address: '[PLATZHALTER: Anschrift der Behörde in einer Zeile]',
    website: '[PLATZHALTER: Internetadresse der Behörde, mit https://]',
  },
};

/** Whether the real owner file still holds a placeholder (C4 to C9a) or is filled in (since 02.12.2026). */
const OWNER_OPEN = JSON.stringify(OWNER).includes('[PLATZHALTER');

const html = (page: LegalPage, owner: Owner): string => renderToStaticMarkup(<LegalScreen page={page} owner={owner} />);

/** The text of the markup about as the browser's innerText gives it: a line per block and per <br>. */
function textOf(markup: string): string {
  return markup
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<\/(p|li|h1|h2|section|div|header|footer|nav|main|span)>/g, (m) => (m === '</span>' ? '' : '\n'))
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/­/g, '')
    .replace(/\n{2,}/g, '\n');
}

describe('the three pages', () => {
  it('have their paths, titles and headings; the long words of the headings can break at 390 px', () => {
    expect(LEGAL_PAGES.map((p) => p.path)).toEqual(FOOTER_LINKS.map((l) => l.href));
    expect(LEGAL_PAGES.map((p) => p.title)).toEqual(['Impressum, Website-Check DE', 'Datenschutzerklärung, Website-Check DE', 'Erklärung zur Barrierefreiheit, Website-Check DE']);
    expect(DATENSCHUTZ.heading).toBe('Datenschutz­erklärung');
    expect(BARRIEREFREIHEIT.heading).toBe('Erklärung zur Barriere­freiheit');
    for (const page of LEGAL_PAGES) {
      const m = html(page, FILLED);
      expect(m.match(/<h1[^>]*>([^<]*)<\/h1>/)?.[1]).toBe(page.heading);
      expect(m.match(/<h2/g)?.length).toBe(page.sections.length);
      expect(m).toContain(page.updated);
      // Header with the main navigation, the footer with the page marked.
      expect(m).toContain('aria-label="Hauptnavigation"');
      expect(m).toContain(`<a href="${page.path}" aria-current="page">`);
    }
  });

  it('show the values of the owner file: the Impressum by § 5 DDG, the controller and the authority, the contact of the statement', () => {
    const impressum = textOf(html(IMPRESSUM, FILLED));
    expect(impressum).toContain('Erika Beispiel\nPlanstraße 12\n12345 Musterstadt\n');
    expect(impressum).toContain('E-Mail: kontakt@website-check.example\nTelefon: +49 30 1234567\n');
    expect(impressum).toContain('Umsatzsteuer-Identifikationsnummer nach § 27a Umsatzsteuergesetz: DE123456789');
    expect(html(IMPRESSUM, FILLED)).toContain('<a href="mailto:kontakt@website-check.example">kontakt@website-check.example</a>');
    const privacy = html(DATENSCHUTZ, FILLED);
    expect(textOf(privacy)).toContain('Erika Beispiel\nPlanstraße 12\n12345 Musterstadt\nE-Mail: kontakt@website-check.example\n');
    expect(textOf(privacy)).toContain('Landesamt für Datenschutz Musterland\nAmtsweg 1, 12345 Musterstadt\nhttps://datenschutz.example/\n');
    expect(privacy).toContain('<a href="https://datenschutz.example/">https://datenschutz.example/</a>');
    expect(textOf(privacy)).toContain('Unsere E-Mails liegen bei unserem E-Mail-Anbieter: Postfach-Dienst Nord GmbH, Hafenweg 3, 12345 Kleinhausen.');
    expect(html(BARRIEREFREIHEIT, FILLED)).toContain('<a href="mailto:kontakt@website-check.example">kontakt@website-check.example</a>');
  });

  it('leave out the phone line and the section of the USt-IdNr. when those optional fields are empty', () => {
    const t = textOf(html(IMPRESSUM, { ...FILLED, phone: '', vatId: '' }));
    expect(t).not.toContain('Telefon');
    expect(t).not.toContain('Umsatzsteuer');
    expect(t).toContain('E-Mail: kontakt@website-check.example\n');
    expect(html(IMPRESSUM, { ...FILLED, phone: '', vatId: '' }).match(/<h2/g)?.length).toBe(IMPRESSUM.sections.length - 1);
  });

  it('show a placeholder as it is, never as a link', () => {
    const m = html(IMPRESSUM, TEMPLATE);
    expect(m).toContain('[PLATZHALTER: Vor- und Nachname]');
    expect(m).not.toContain('href="mailto:');
    expect(html(DATENSCHUTZ, TEMPLATE)).not.toMatch(/href="\[PLATZHALTER/);
  });

  it('our own scanner finds the fields of the filled Impressum and the three links of the footer as certain', () => {
    const fields = extractImpressumFields(textOf(html(IMPRESSUM, FILLED)));
    expect(fields.address.status).toBe('found');
    expect(fields.email.status).toBe('found');
    expect(fields.ustId.status).toBe('found');
    expect(fields.handelsregister.status).toBe('not-found');
    const footer = renderToStaticMarkup(<SiteFooter />);
    const links = [...footer.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((m) => ({ href: `https://website-check.example${m[1]}`, text: m[2]!, footer: true }));
    const found = findLegalLinks(links, 'https://website-check.example/');
    expect(found.impressum?.href).toBe('https://website-check.example/impressum');
    expect(found.datenschutz).toMatchObject({ href: 'https://website-check.example/datenschutz', certain: true });
    expect(found.accessibilityStatement).toMatchObject({ href: 'https://website-check.example/barrierefreiheit', certain: true });
  });
});

describe('the owner file', () => {
  it('the file in the repository: every field a placeholder, or filled in without a problem (Fedor, 02.12.2026)', () => {
    const problems = ownerProblems(OWNER);
    if (OWNER_OPEN) expect(problems.length).toBeGreaterThan(0);
    else expect(problems).toEqual([]);
    expect(problems.filter((p) => !p.includes(': placeholder ['))).toEqual([]);
  });

  it('the template holds placeholders until Fedor fills it in: every field, the two optional ones too', () => {
    expect(ownerWarnings(TEMPLATE)).toEqual([]);
    expect(ownerProblems(TEMPLATE)).toEqual([
      'name: placeholder [PLATZHALTER: Vor- und Nachname]',
      'street: placeholder [PLATZHALTER: Straße und Hausnummer]',
      'postalCode: placeholder [PLATZHALTER: Postleitzahl, fünf Ziffern]',
      'city: placeholder [PLATZHALTER: Ort]',
      'email: placeholder [PLATZHALTER: E-Mail-Adresse für Anfragen]',
      'phone: placeholder [PLATZHALTER: Telefonnummer, oder leer lassen]',
      'vatId: placeholder [PLATZHALTER: USt-IdNr. (DE und 9 Ziffern), oder leer lassen]',
      'emailProvider: placeholder [PLATZHALTER: Anbieter des E-Mail-Postfachs mit Sitz, in einer Zeile]',
      'supervisoryAuthority.name: placeholder [PLATZHALTER: Name der zuständigen Datenschutz-Aufsichtsbehörde]',
      'supervisoryAuthority.address: placeholder [PLATZHALTER: Anschrift der Behörde in einer Zeile]',
      'supervisoryAuthority.website: placeholder [PLATZHALTER: Internetadresse der Behörde, mit https://]',
    ]);
  });

  it('is ready when filled; empty optional fields are fine, empty required ones and wrong shapes are not', () => {
    expect(ownerProblems(FILLED)).toEqual([]);
    expect(ownerProblems({ ...FILLED, phone: '', vatId: '' })).toEqual([]);
    expect(ownerProblems({ ...FILLED, name: '', city: ' Musterstadt' })).toEqual(['name: empty', 'city: white space at the start or the end']);
    expect(ownerProblems({ ...FILLED, email: 'kontakt.example', postalCode: '1234', vatId: 'DE12345678' })).toEqual([
      'email: not an e-mail address',
      'postalCode: not five digits',
      'vatId: not DE and nine digits (or leave it empty)',
    ]);
    expect(ownerProblems({ ...FILLED, supervisoryAuthority: { ...FILLED.supervisoryAuthority, website: 'http://datenschutz.example/' } })).toEqual(['supervisoryAuthority.website: not an https:// address']);
    expect(ownerProblems({ ...FILLED, phone: undefined })).toEqual(['the owner file is not of the expected shape (every field a string, see web/lib/owner-check.ts)']);
    expect(ownerProblems({ ...FILLED, emailProvider: '' })).toEqual(['emailProvider: empty']);
  });

  it('warns, without failing, about values that look like example data', () => {
    const copied = { ...FILLED, name: 'Max Mustermann', email: 'info@example.com', street: 'TODO' };
    expect(ownerWarnings(copied)).toEqual(expect.arrayContaining(['name: "Max Mustermann" looks like an example value', 'email: "info@example.com" looks like an example value', 'street: "TODO" looks like an example value']));
    expect(ownerProblems(copied)).toEqual([]);
    expect(ownerWarnings({ ...FILLED, name: 'Erika Nordwind' }).filter((w) => w.startsWith('name:'))).toEqual([]);
  });
});

// A copy of the parts of the repository the gate reads, in a temporary folder: the owner file, the legal sources
// and a web/out with one page.
const temps: string[] = [];
afterAll(() => {
  for (const dir of temps) rmSync(dir, { recursive: true, force: true });
});

function fakeRoot(owner: unknown, page = '<html lang="de"><body><h1>Impressum</h1></body></html>'): { root: string; out: string } {
  const root = mkdtempSync(join(tmpdir(), 'wc-c4-gate-'));
  temps.push(root);
  const ownerPath = join(root, OWNER_FILE);
  mkdirSync(dirname(ownerPath), { recursive: true });
  writeFileSync(ownerPath, JSON.stringify(owner));
  const legal = join(root, 'web', 'lib', 'legal-texts.ts');
  mkdirSync(dirname(legal), { recursive: true });
  writeFileSync(legal, "export const TEXT = 'Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO.';\n");
  const out = join(root, 'web', 'out');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'impressum.html'), page);
  return { root, out };
}

describe('the production build fails while a placeholder is left (web/scripts/next.ts after next build)', () => {
  it('fails with one placeholder left in the owner file; the draft and the example build only list it', async () => {
    const { root, out } = fakeRoot({ ...FILLED, city: '[PLATZHALTER: Ort]' });
    const report = await placeholderReport(root, out);
    expect(report.problems).toEqual(['web/content/owner.json: city: placeholder [PLATZHALTER: Ort]']);
    expect(placeholderExit(report, 'production')).toBe(1);
    expect(placeholderExit(report, 'draft')).toBe(0);
    expect(placeholderExit(report, 'examples')).toBe(0);
  });

  it('passes with the owner file filled in and no placeholder in the sources or in web/out', async () => {
    const { root, out } = fakeRoot(FILLED);
    const report = await placeholderReport(root, out);
    expect(report.problems).toEqual([]);
    expect(placeholderExit(report, 'production')).toBe(0);
  });

  it('fails on a placeholder in a legal text or in a built page, and on an owner file that is not JSON', async () => {
    const a = fakeRoot(FILLED);
    writeFileSync(join(a.root, 'web', 'lib', 'legal-texts.ts'), "export const TEXT = '[PLATZHALTER: Kanal]';\n");
    expect((await placeholderReport(a.root, a.out)).problems).toEqual(['web/lib/legal-texts.ts: [PLATZHALTER: Kanal]']);
    const b = fakeRoot(FILLED, '<p>[PLATZHALTER: Ort]</p>');
    const rb = await placeholderReport(b.root, b.out);
    expect(rb.outFiles).toEqual(['impressum.html (1)']);
    expect(placeholderExit(rb, 'production')).toBe(1);
    const c = fakeRoot(FILLED);
    writeFileSync(join(c.root, OWNER_FILE), '{ "name": ');
    const rc = await placeholderReport(c.root, c.out);
    expect(rc.problems).toHaveLength(1);
    expect(rc.problems[0]).toMatch(/^web\/content\/owner\.json: /);
  });

  it('in the repository today: no placeholder but those of the owner file while it is open (the channel of the lead notifications is written since C5)', async () => {
    const report = await placeholderReport(ROOT, join(ROOT, 'web', 'test', 'no-such-out-folder'));
    expect(report.problems.filter((p) => p.startsWith(`${OWNER_FILE}: `))).toHaveLength(OWNER_OPEN ? 11 : 0);
    expect(report.problems.filter((p) => !p.startsWith(`${OWNER_FILE}: `))).toEqual([]);
    expect(placeholderExit(report, 'production')).toBe(OWNER_OPEN ? 1 : 0);
    // Every source the gate searches exists (a renamed file would leave its placeholders unsearched).
    expect(LEGAL_SOURCES.filter((s) => !existsSync(join(ROOT, s)))).toEqual([]);
  });
});

/** Every text of a page: title, heading, lead, the headings of the sections, every string of their blocks. */
function stringsOf(page: LegalPage): string[] {
  const out = [page.title, page.heading.replace(/­/g, ''), page.lead, page.updated];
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

describe('the texts are drafts in docs/content-drafts.md', () => {
  const drafts = readFileSync(join(ROOT, 'docs', 'content-drafts.md'), 'utf8');
  for (const page of LEGAL_PAGES) {
    it(`every text of ${page.path} is there word for word`, () => {
      const missing = stringsOf(page).filter((s) => !drafts.includes(s));
      expect(missing).toEqual([]);
    });
  }

  it('the pages have no placeholder of their own (since C5; the values of the owner file are not in these strings)', () => {
    const own = LEGAL_PAGES.flatMap(stringsOf).flatMap(findPlaceholders);
    expect(own).toEqual([]);
  });

  it('session C5: the Datenschutzerklärung names the channel of the lead notifications and what it gets', () => {
    const text = LEGAL_PAGES.flatMap(stringsOf).join('\n');
    expect(text).toContain('Bot des Messengers Telegram');
    expect(text).toContain('nur die Worte „Neue Anfrage“, die laufende Nummer der Anfrage und die Uhrzeit');
    expect(text).toContain('Ihre Nachricht erhält Telegram nicht');
  });
});
