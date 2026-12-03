import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BFSG_QUESTIONS } from '../lib/bfsg-view';
import { DATENSCHUTZ } from '../lib/legal-texts';
import { FINDING_TEXTS } from '../lib/report-detail-texts';
import { buildPackage, buildReviewPackage, GROUPS, isGermanText, PACKAGE_FILE, PARTS, SEPARATE_QUESTION, STATUS_LABELS, textCount } from '../scripts/review-package';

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
    expect(built).toContain(`**${count} texts** in ${GROUPS.length} groups and two parts`);
    for (const g of GROUPS) expect(built, g.key).toMatch(new RegExp(`\\n### ${g.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\n\\n[^\\n]*\\((\\d+) texts\\)`));
    // Texts of different pages, as the pages show them.
    for (const q of BFSG_QUESTIONS) expect(built).toContain(`«${q.title}»`);
    expect(built).toContain('«Hilfe bei der Umsetzung anfragen»');
    expect(built).toContain('«Website prüfen»');
    expect(built).toContain(`«${DATENSCHUTZ.title}»`);
    expect(built).toContain('Der DNS-Dienst erhält dabei nur den Domainnamen aus der eingegebenen Adresse');
  });

  // Session C8 (Fedor): part 1 "Vor dem Start" with every text of the pages themselves, part 2 "Nach dem Start" with the
  // texts of findings and fixes (and stage D); the final texts of the reference are marked as needing no review.
  it('has the two parts in order, each with its groups and the numbers it states', () => {
    const { parts } = buildPackage();
    const starts = PARTS.map((p) => built.indexOf(`\n## ${p.title}\n`));
    expect(starts[0]).toBeGreaterThan(0);
    expect(starts[1]).toBeGreaterThan(starts[0]!);
    const sections = [built.slice(starts[0], starts[1]), built.slice(starts[1])];
    for (const [i, p] of PARTS.entries()) {
      const c = parts[i]!;
      expect(textCount(sections[i]!)).toBe(c.texts);
      expect(c.texts).toBe(c.drafts + c.reference);
      expect(sections[i]!.split(STATUS_LABELS.reference).length - 1).toBe(c.reference);
      expect(sections[i]!.split(STATUS_LABELS.draft).length - 1).toBe(c.drafts);
      for (const g of GROUPS.filter((x) => x.part === p.part)) expect(sections[i]).toContain(`\n### ${g.title}\n`);
    }
    expect(parts[0]!.texts + parts[1]!.texts).toBe(textCount(built));
    // The frame of the report in part 1, the texts of a finding in part 2.
    expect(sections[0]).toContain('«Was passiert»');
    expect(sections[0]).toContain('«Website prüfen»');
    expect(sections[1]).not.toContain('«Was passiert»');
    const happens = FINDING_TEXTS['a11y-color-contrast']?.happens ?? '';
    expect(happens.length).toBeGreaterThan(20);
    expect(sections[1]).toContain(`«${happens}»`);
    expect(sections[0]).not.toContain(`«${happens}»`);
    // A final text of the reference says that it needs no review.
    expect(built).toMatch(/«Website prüfen»  \n {3}[^\n]* · reference: final, no review needed\n/);
  });

  // Session C10c (Fedor's answer 2 of 03.12.2026): one separate question at the start of part 1 about a line that the
  // package marks as final text of the reference; the texts of the package stay as they are.
  it('asks the separate question at the start of part 1, once, and names the entry of its line', () => {
    const part1 = built.indexOf(`\n## ${PARTS[0].title}\n`);
    const block = built.indexOf(`\n### ${SEPARATE_QUESTION.title}\n`);
    const firstGroup = built.indexOf(`\n### ${GROUPS[0].title}\n`);
    expect(part1).toBeGreaterThan(0);
    expect(block).toBeGreaterThan(part1);
    expect(firstGroup).toBeGreaterThan(block);
    expect(built.split(`\n### ${SEPARATE_QUESTION.title}\n`).length - 1).toBe(1);
    const entry = Number(/Entry (\d+), /.exec(built.slice(block))?.[1]);
    expect(entry).toBeGreaterThan(0);
    expect(built).toContain(`\n${entry}. «${SEPARATE_QUESTION.text}»  \n`);
    expect(built.slice(built.indexOf(`\n${entry}. «`)).split('\n')[2]).toMatch(new RegExp(` · ${STATUS_LABELS.reference}$`));
    expect(textCount(built.slice(block, firstGroup))).toBe(0);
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
