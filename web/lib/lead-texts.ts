import type { LeadField } from '@website-check/scanner/lead';
import type { TextPage } from './legal-texts';

// Session C5: the texts of the lead form "Hilfe bei der Umsetzung anfragen" (/anfrage), a page without design. All are
// drafts (docs/content-drafts.md, "Session C5"). Owner decisions: the answer comes by e-mail (19.11.2026), the form links to
// the Datenschutzerklärung (brief of stage C, C5).

export const LEAD_PATH = '/anfrage';

export const LEAD_PAGE: TextPage & { description: string } = {
  path: LEAD_PATH,
  title: 'Hilfe bei der Umsetzung anfragen, Website-Check DE',
  description: 'Hilfe bei der Umsetzung anfragen: Schreiben Sie uns, welche Punkte aus Ihrem Prüfbericht wir für Sie umsetzen sollen. Die Antwort kommt per E-Mail.',
  heading: 'Hilfe bei der Umsetzung anfragen',
  lead: 'Sie möchten die Punkte aus Ihrem Bericht nicht selbst umsetzen? Schreiben Sie uns, worum es geht. Die Antwort kommt per E-Mail.',
  sections: [],
};

export const LEAD_TEXTS = {
  labels: { name: 'Name', email: 'E-Mail', website: 'Website', message: 'Nachricht', report: 'Bericht' } satisfies Record<LeadField | 'report', string>,
  placeholders: { name: 'Vor- und Nachname', email: 'name@ihre-website.de', website: 'ihre-website.de', message: 'Wobei sollen wir helfen?' } satisfies Record<LeadField, string>,
  /** The row of the report the visitor came from (no link: a click would leave the form). */
  report: 'Der Link zu Ihrem Bericht wird mitgeschickt.',
  submit: 'Anfrage senden',
  pending: 'Anfrage wird gesendet.',
  answer: 'Die Antwort kommt per E-Mail.',
  privacy: ['Wie wir Ihre Angaben verarbeiten, steht in der ', { href: '/datenschutz', text: 'Datenschutzerklärung' }, '.'] as const,
  noscript: 'Das Formular braucht JavaScript. Ohne JavaScript erreichen Sie uns per E-Mail, die Adresse steht im Impressum.',
  /** One message for every field with a problem, in the order of the form. */
  fields: {
    name: { empty: 'Bitte geben Sie Ihren Namen an.', 'too-long': 'Der Name ist zu lang (höchstens 100 Zeichen).', invalid: 'Der Name enthält Zeichen, die wir nicht annehmen können.' },
    email: {
      empty: 'Bitte geben Sie Ihre E-Mail-Adresse an, denn die Antwort kommt per E-Mail.',
      'too-long': 'Die E-Mail-Adresse ist zu lang (höchstens 254 Zeichen).',
      invalid: 'Bitte prüfen Sie Ihre E-Mail-Adresse, zum Beispiel name@ihre-website.de.',
    },
    website: { empty: '', 'too-long': 'Die Adresse der Website ist zu lang (höchstens 300 Zeichen).', invalid: 'Die Adresse der Website enthält Zeichen, die wir nicht annehmen können.' },
    message: {
      empty: 'Bitte schreiben Sie uns, wobei wir helfen sollen.',
      'too-long': 'Die Nachricht ist zu lang (höchstens 2.000 Zeichen).',
      invalid: 'Die Nachricht enthält Zeichen, die wir nicht annehmen können.',
    },
  } satisfies Record<LeadField, Record<'empty' | 'too-long' | 'invalid', string>>,
  rate: (when: string) => `Sie haben in kurzer Zeit mehrere Anfragen gesendet. Die nächste ist ${when} möglich.`,
  busy: (when: string) => `Heute sind schon sehr viele Anfragen eingegangen. Die nächste ist ${when} möglich. Sie erreichen uns auch per E-Mail, die Adresse steht im Impressum.`,
  /** A refused ALTCHA solution: each press of the button fetches a new challenge, so a second try needs no reload (the text stays). */
  verification: 'Die Anfrage ließ sich nicht senden. Bitte versuchen Sie es noch einmal.',
  ours: (when: string | null) => `Bei uns ist gerade ein Fehler aufgetreten. Bitte versuchen Sie es ${when ?? 'in einigen Minuten'} noch einmal.`,
  later: 'später',
  done: {
    heading: 'Danke, Ihre Anfrage ist angekommen.',
    text: 'Wir antworten Ihnen per E-Mail. Bis dahin müssen Sie nichts weiter tun.',
    toReport: 'Zurück zum Bericht',
    toHome: 'Zur Startseite',
  },
} as const;
