import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BFSG_QUESTIONS } from '../lib/bfsg-view';
import { DATENSCHUTZ } from '../lib/legal-texts';
import { buildReviewPackage, GROUPS, isGermanText, PACKAGE_FILE, textCount } from '../scripts/review-package';

// Session C7 (brief, C7): the review package for the native speaker is written from the sources by
// `npm run review:package`; it must be current, hold the texts of every page and no forbidden word of the brief.

const ROOT = join(import.meta.dirname, '..', '..');
const FORBIDDEN = ['Sie verstoßen gegen', 'illegal', 'rechtswidrig', 'Abmahngefahr', 'abmahnsicher', 'rechtssicher', 'garantiert', 'DSGVO-konform'];

describe('the review package', () => {
  const built = buildReviewPackage();
  const committed = readFileSync(join(ROOT, PACKAGE_FILE), 'utf8').replace(/\r\n/g, '\n');

  it('is current: docs/review-package.md is what npm run review:package writes', { timeout: 60_000 }, () => {
    expect(committed).toBe(built);
  });

  it('holds the texts of every page, each group with texts, and says how many', () => {
    const count = textCount(built);
    expect(count).toBeGreaterThan(800);
    expect(built).toContain(`**${count} texts** in ${GROUPS.length} groups`);
    for (const g of GROUPS) expect(built, g.key).toMatch(new RegExp(`## ${g.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\n\\n[^\\n]*\\((\\d+) texts\\)`));
    // Texts of different pages, as the pages show them.
    for (const q of BFSG_QUESTIONS) expect(built).toContain(`«${q.title}»`);
    expect(built).toContain('«Hilfe bei der Umsetzung anfragen»');
    expect(built).toContain('«Website prüfen»');
    expect(built).toContain(`«${DATENSCHUTZ.title}»`);
    expect(built).toContain('Der DNS-Dienst erhält dabei nur den Domainnamen aus der eingegebenen Adresse');
  });

  it('holds no forbidden word of the brief', () => {
    const lower = built.toLowerCase();
    expect(FORBIDDEN.filter((w) => lower.includes(w.toLowerCase()))).toEqual([]);
  });

  it('tells German texts from ids, addresses and English messages', () => {
    expect(isGermanText('Website prüfen', false)).toBe(true);
    expect(isGermanText('Hinweis', true)).toBe(true);
    expect(isGermanText('Hinweis', false)).toBe(false);
    expect(isGermanText('fund-1', true)).toBe(false);
    expect(isGermanText('https://example.com/', true)).toBe(false);
    expect(isGermanText('The report could not be loaded', true)).toBe(false);
  });
});
