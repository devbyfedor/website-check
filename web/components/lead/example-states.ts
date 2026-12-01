import type { LeadValues } from '../../lib/lead-api';
import type { ShownLeadRefusal } from '../../lib/lead-view';
import { EXAMPLE_NOW, ID } from '../scan/example-states';

// Session C5: the states of the lead form as example pages for looking at them at both widths (`npm run preview:examples`,
// /beispiel/anfrage/<state>): the form as it opens from a report and without one, while a lead is sent, every kind of
// refusal, and the success. The values are invented. Built only with WC_EXAMPLES=1, never in production.

export interface LeadExample {
  slug: string;
  /** What the page shows, for the list in the report of the session. */
  what: string;
  values: LeadValues;
  shown?: ShownLeadRefusal;
  pending?: boolean;
  done?: boolean;
}

const EMPTY: LeadValues = { name: '', email: '', website: '', message: '', report: null };
/** Opened from the report of the invented shop of the reference: the website filled in from the report. */
const FROM_REPORT: LeadValues = { ...EMPTY, website: 'roesterei-muster.de', report: ID };
const FILLED: LeadValues = {
  name: 'Erika Beispiel',
  email: 'erika@roesterei-muster.de',
  website: 'roesterei-muster.de',
  message: 'Guten Tag,\nbitte binden Sie die Schriften lokal ein und stellen Sie das Einwilligungsbanner richtig ein.',
  report: ID,
};

export const LEAD_EXAMPLES: readonly LeadExample[] = [
  { slug: 'leer', what: 'opened without a report (from the address of the form)', values: EMPTY },
  { slug: 'aus-bericht', what: 'opened from a report: the website filled in, the row of the report', values: FROM_REPORT },
  { slug: 'wird-gesendet', what: 'while the challenge is solved and the lead is sent', values: FILLED, pending: true },
  {
    slug: 'angaben-pruefen',
    what: 'the fields refused (name empty, e-mail address not of its form, message empty)',
    values: { ...FROM_REPORT, email: 'erika(at)roesterei-muster' },
    shown: { refusal: { kind: 'fields', problems: [{ field: 'name', problem: 'empty' }, { field: 'email', problem: 'invalid' }, { field: 'message', problem: 'empty' }] }, at: EXAMPLE_NOW },
  },
  { slug: 'zu-lang', what: 'a message longer than 2,000 characters', values: { ...FILLED, message: 'Bitte helfen Sie mir. '.repeat(92) }, shown: { refusal: { kind: 'fields', problems: [{ field: 'message', problem: 'too-long' }] }, at: EXAMPLE_NOW } },
  { slug: 'zu-viele', what: "the visitor's limit of leads (429, next one in 40 minutes)", values: FILLED, shown: { refusal: { kind: 'rate', retryAfter: 2400 }, at: EXAMPLE_NOW } },
  { slug: 'ausgelastet', what: 'the cap of the day of all visitors (503 daily-limit)', values: FILLED, shown: { refusal: { kind: 'busy', retryAfter: 39_400 }, at: EXAMPLE_NOW } },
  { slug: 'sicherheitsaufgabe', what: 'the ALTCHA solution refused or not found', values: FILLED, shown: { refusal: { kind: 'verification' }, at: EXAMPLE_NOW } },
  { slug: 'fehler', what: 'our error or no connection', values: FILLED, shown: { refusal: { kind: 'ours', retryAfter: null }, at: EXAMPLE_NOW } },
  { slug: 'gesendet', what: 'the lead taken, opened from a report', values: FILLED, done: true },
  { slug: 'gesendet-ohne-bericht', what: 'the lead taken, without a report', values: { ...FILLED, report: null }, done: true },
];
