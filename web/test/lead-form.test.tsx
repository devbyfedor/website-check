import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Report } from '@website-check/scanner/report';
import { LEAD_EXAMPLES } from '../components/lead/example-states';
import { LeadForm } from '../components/lead/lead-form';
import { HelpBlock } from '../components/report/help-block';
import example from '../components/report/example-report.json';
import { metadata as leadPageMetadata } from '../app/anfrage/page';
import { leadRefusalOf, localProblems } from '../lib/lead-api';
import { LEAD_PAGE, LEAD_TEXTS } from '../lib/lead-texts';
import { invalidFields, leadMessage } from '../lib/lead-view';
import { LEAD_FORM_PRINTED, leadFormLink } from '../lib/report-detail-texts';

// Session C5: the lead form (/anfrage) without a browser: what it says for every refusal, how it reads the answers of the
// API, what it renders in each state, and that the help button of a report leads to it with the report's id. The checks
// in a browser (keyboard, axe, contrast, the real API through wrangler dev) are npm run a11y and the integration test
// worker/test/integration/lead-dev.test.ts.

const ROOT = join(import.meta.dirname, '..', '..');
const AT = Date.UTC(2026, 10, 24, 13, 3, 20);
const ZONE = 'Europe/Berlin';

describe('the messages of the lead form', () => {
  it('names every field with a problem, in the order of the form, and marks those fields', () => {
    const refusal = { kind: 'fields' as const, problems: [{ field: 'message' as const, problem: 'empty' as const }, { field: 'name' as const, problem: 'empty' as const }, { field: 'email' as const, problem: 'invalid' as const }] };
    expect(leadMessage({ refusal, at: AT }, ZONE)).toBe('Bitte geben Sie Ihren Namen an. Bitte prüfen Sie Ihre E-Mail-Adresse, zum Beispiel name@ihre-website.de. Bitte schreiben Sie uns, wobei wir helfen sollen.');
    expect(invalidFields(refusal)).toEqual(['name', 'email', 'message']);
  });

  it('says when a lead is possible again after a limit, in the visitor’s time', () => {
    expect(leadMessage({ refusal: { kind: 'rate', retryAfter: 2400 }, at: AT }, ZONE)).toBe('Sie haben in kurzer Zeit mehrere Anfragen gesendet. Die nächste ist ab 14:44 Uhr möglich.');
    expect(leadMessage({ refusal: { kind: 'busy', retryAfter: 39_400 }, at: AT }, ZONE)).toBe('Heute sind schon sehr viele Anfragen eingegangen. Die nächste ist morgen ab 01:00 Uhr möglich. Sie erreichen uns auch per E-Mail, die Adresse steht im Impressum.');
    expect(leadMessage({ refusal: { kind: 'ours', retryAfter: null }, at: AT }, ZONE)).toBe('Bei uns ist gerade ein Fehler aufgetreten. Bitte versuchen Sie es in einigen Minuten noch einmal.');
    expect(leadMessage({ refusal: { kind: 'verification' }, at: AT }, ZONE)).toBe('Die Anfrage ließ sich nicht senden. Bitte versuchen Sie es noch einmal.');
    expect(invalidFields({ kind: 'rate', retryAfter: 1 })).toEqual([]);
  });

  it('reads the answers of the API', () => {
    expect(leadRefusalOf(400, null, { error: 'invalid-lead', problems: [{ field: 'email', problem: 'invalid' }, { field: 'report', problem: 'invalid' }, { field: 'x', problem: 'y' }] })).toEqual({ kind: 'fields', problems: [{ field: 'email', problem: 'invalid' }] });
    expect(leadRefusalOf(400, null, { error: 'invalid-lead', problems: [{ field: 'report', problem: 'invalid' }] })).toEqual({ kind: 'ours', retryAfter: null });
    expect(leadRefusalOf(429, '120', { error: 'rate-limited', limit: 'leads' })).toEqual({ kind: 'rate', retryAfter: 120 });
    expect(leadRefusalOf(503, null, { error: 'daily-limit', retryAfterSeconds: 600 })).toEqual({ kind: 'busy', retryAfter: 600 });
    expect(leadRefusalOf(403, null, { error: 'verification-failed' })).toEqual({ kind: 'verification' });
    expect(leadRefusalOf(503, '60', { error: 'queue-unavailable' })).toEqual({ kind: 'ours', retryAfter: 60 });
    expect(leadRefusalOf(500, null, 'kaputt')).toEqual({ kind: 'ours', retryAfter: null });
  });

  it('checks the fields in the browser by the rules of the API before anything is sent', () => {
    expect(localProblems({ name: '', email: 'erika', website: '', message: 'Hallo', report: null })).toEqual([{ field: 'name', problem: 'empty' }, { field: 'email', problem: 'invalid' }]);
    expect(localProblems({ name: 'Erika', email: 'erika@beispiel.example', website: '', message: 'Hallo', report: null })).toBeNull();
  });
});

describe('the lead form as it renders', () => {
  const html = (props: Parameters<typeof LeadForm>[0]) => renderToStaticMarkup(<LeadForm {...props} />);

  it('has a label for every field, the button, the regions of status and message, and the link to the Datenschutzerklärung', () => {
    const page = html({});
    for (const [id, label] of [['anfrage-name', 'Name'], ['anfrage-email', 'E-Mail'], ['anfrage-website', 'Website'], ['anfrage-nachricht', 'Nachricht']]) {
      expect(page).toContain(`<label for="${id}">${label}</label>`);
      expect(page).toContain(`id="${id}"`);
    }
    expect(page).toContain('type="email"');
    expect(page).toContain('autoComplete="email"');
    expect(page).toContain('<button type="submit"');
    expect(page).toContain('>Anfrage senden</button>');
    expect(page).toContain('role="status"');
    expect(page).toContain('role="alert"');
    expect(page).toContain('Die Antwort kommt per E-Mail.');
    expect(page).toContain('<a href="/datenschutz">Datenschutzerklärung</a>');
    // Without a report there is no row of it; no style attribute (the CSP of the page has no hash for one).
    expect(page).not.toContain(LEAD_TEXTS.report);
    expect(page).not.toMatch(/\sstyle="/);
    expect(page).toContain('<noscript>');
    // Review of C5: never a native GET with the fields, and the button works only once the script runs.
    expect(page).toMatch(/<form [^>]*method="post"/);
    expect(page).toMatch(/<button type="submit" [^>]*disabled=""/);
  });

  it('shows the row of the report and the website from the report, and marks the fields of a refusal', () => {
    const fromReport = LEAD_EXAMPLES.find((e) => e.slug === 'angaben-pruefen')!;
    const page = html({ initialValues: fromReport.values, initialShown: fromReport.shown!, timeZone: ZONE });
    expect(page).toContain(LEAD_TEXTS.report);
    expect(page).toContain('value="roesterei-muster.de"');
    expect(page.match(/aria-invalid="true"/g)).toHaveLength(3);
    expect(page.match(/aria-describedby="anfrage-fehler"/g)).toHaveLength(4);
    expect(page).toContain('Bitte geben Sie Ihren Namen an.');
  });

  it('after a lead: the box with its heading and the way back to the report (or home)', () => {
    const done = LEAD_EXAMPLES.find((e) => e.slug === 'gesendet')!;
    const page = html({ initialValues: done.values, initialDone: true });
    expect(page).toContain('Danke, Ihre Anfrage ist angekommen.');
    expect(page).toContain(`href="/bericht?id=${done.values.report}"`);
    expect(page).not.toContain('<form');
    expect(html({ initialValues: { ...done.values, report: null }, initialDone: true })).toContain('href="/">Zur Startseite</a>');
  });

  it('every example state renders, the pending one with its status and the button aria-disabled', () => {
    for (const e of LEAD_EXAMPLES) expect(html({ initialValues: e.values, ...(e.shown ? { initialShown: e.shown } : {}), ...(e.pending ? { initialPending: true } : {}), ...(e.done ? { initialDone: true } : {}), timeZone: ZONE }), e.slug).not.toBe('');
    const pending = html({ initialValues: LEAD_EXAMPLES.find((e) => e.slug === 'wird-gesendet')!.values, initialPending: true });
    expect(pending).toContain('aria-disabled="true"');
    expect(pending).toContain('Anfrage wird gesendet.');
  });
});

describe('the help button of a report leads to the form with the report', () => {
  it('links /anfrage?bericht=<id>, and a printed report shows the address of the form', () => {
    const report = example as unknown as Report;
    const block = renderToStaticMarkup(<HelpBlock report={report} />);
    expect(block).toContain(`href="/anfrage?bericht=${report.id}"`);
    expect(leadFormLink(report.id)).toBe(`/anfrage?bericht=${report.id}`);
    expect(block).toContain(LEAD_FORM_PRINTED);
    expect(LEAD_FORM_PRINTED).toBe('Anfrage über das Formular: website-check.devbyfedor-dev.workers.dev/anfrage');
  });

  it('the form is never indexed (session C7, Fedor): robots noindex, nofollow, besides its title and description', () => {
    expect(leadPageMetadata).toEqual({ title: LEAD_PAGE.title, description: LEAD_PAGE.description, robots: { index: false, follow: false } });
  });
});

describe('the texts of the form', () => {
  // Every string value of the texts (the functions are checked with their placeholder below).
  const strings = (value: unknown): string[] =>
    typeof value === 'string' ? (value === '' ? [] : [value]) : typeof value === 'object' && value !== null ? Object.values(value).flatMap(strings) : [];
  const texts = [LEAD_PAGE.title, LEAD_PAGE.description, LEAD_PAGE.heading, LEAD_PAGE.lead, LEAD_FORM_PRINTED, ...strings(LEAD_TEXTS)];

  it('hold no forbidden word and never "fehlt"', () => {
    for (const t of texts) expect(t).not.toMatch(/Sie verstoßen gegen|illegal|rechtswidrig|Abmahngefahr|abmahnsicher|rechtssicher|garantiert|DSGVO-konform|fehlt/);
  });

  it('are drafts in docs/content-drafts.md ("Session C5"), word for word', () => {
    const drafts = readFileSync(join(ROOT, 'docs', 'content-drafts.md'), 'utf8');
    const section = drafts.slice(drafts.indexOf('## Session C5'));
    const fixed = [...texts, LEAD_TEXTS.rate('{wann}'), LEAD_TEXTS.busy('{wann}'), LEAD_TEXTS.ours('{wann}')];
    expect(fixed.filter((t) => !section.includes(t))).toEqual([]);
  });
});
