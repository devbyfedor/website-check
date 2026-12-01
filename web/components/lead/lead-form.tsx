'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { LeadField } from '@website-check/scanner/lead';
import { localProblems, sendLead, type LeadRefusal, type LeadValues } from '../../lib/lead-api';
import { LEAD_TEXTS as T } from '../../lib/lead-texts';
import { invalidFields, leadMessage, type ShownLeadRefusal } from '../../lib/lead-view';
import { fetchStatus, isScanId } from '../../lib/scan-api';
import b from '../bfsg/bfsg.module.css';
import s from '../home/scan-form.module.css';
import l from './lead-form.module.css';

/** How long the message stays empty before a new one, so the same message again is announced again (as the home form). */
const REANNOUNCE_MS = 60;

export interface LeadFormProps {
  /** The example pages only (npm run preview:examples, /beispiel/anfrage/<state>): the values, and the report they came from. */
  initialValues?: LeadValues;
  initialShown?: ShownLeadRefusal;
  /** The example page of the pending state only: the form as while a lead is sent. */
  initialPending?: boolean;
  /** The example page of the success only. */
  initialDone?: boolean;
  /** The example pages only: the time zone of the message, so building and running give the same text. */
  timeZone?: string;
}

const ID: Record<LeadField, string> = { name: 'anfrage-name', email: 'anfrage-email', website: 'anfrage-website', message: 'anfrage-nachricht' };
const ERROR_ID = 'anfrage-fehler';

// Session C5: the lead form "Hilfe bei der Umsetzung anfragen" (brief of stage C, C5), a page without design, built from the
// title block of the home page: Name, E-Mail, Website (filled in from the report the visitor came from, `?bericht=<id>`),
// the row of the report, the message, and the button "Anfrage senden". As on the home page: `noValidate` (the fields are
// checked by the rules of the API, @website-check/scanner/lead), "Anfrage wird gesendet." in a status region while the
// ALTCHA challenge is solved and the lead is sent, the button aria-disabled meanwhile, and one message in a region with
// role="alert" (there from the first paint), tied to the fields it is about (aria-invalid, aria-describedby), the focus in
// the first of them. After a lead is taken, the form gives way to a box (the box "Website prüfen" of bfsg.html) whose
// heading gets the focus. What the visitor writes is shown only in the fields themselves, never as HTML.
export function LeadForm({ initialValues, initialShown, initialPending, initialDone, timeZone }: LeadFormProps = {}) {
  const [report, setReport] = useState<string | null>(initialValues?.report ?? null);
  const [busy, setBusy] = useState(initialPending ?? false);
  const [done, setDone] = useState(initialDone ?? false);
  const [shown, setShown] = useState<ShownLeadRefusal | null>(initialShown ?? null);
  const nameField = useRef<HTMLInputElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const websiteField = useRef<HTMLInputElement>(null);
  const messageField = useRef<HTMLTextAreaElement>(null);
  const focusField = (field: LeadField) => ({ name: nameField, email: emailField, website: websiteField, message: messageField })[field].current?.focus();
  const heading = useRef<HTMLHeadingElement>(null);
  const timer = useRef<number | undefined>(undefined);
  // Review of C5: until the page's script runs, the button is disabled, so a visitor without JavaScript (or before the
  // script has loaded) cannot send the form natively; `method="post"` keeps the fields out of any address even then.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  // The report the visitor came from: its id from the address (`?bericht=…`), its address for the field "Website".
  useEffect(() => {
    if (initialValues !== undefined) return;
    const id = new URLSearchParams(window.location.search).get('bericht');
    if (id === null || !isScanId(id)) return;
    // Review of C5: the row "Der Link zu Ihrem Bericht wird mitgeschickt." only for a report the API knows (a report
    // deleted after 30 days, or an id that never existed, is not sent, and D1 would not keep it).
    void fetchStatus(id).then((answer) => {
      if (!answer.ok) return;
      setReport(id);
      const host = answer.value.displayHost;
      const field = websiteField.current;
      if (host !== null && field !== null && field.value.trim() === '') field.value = host;
    });
    // Once, on the first paint.
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (done && initialDone === undefined) heading.current?.focus();
  }, [done, initialDone]);

  const show = (refusal: LeadRefusal) => {
    setShown(null);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setShown({ refusal, at: Date.now() });
      const first = invalidFields(refusal)[0];
      if (first !== undefined) focusField(first);
    }, REANNOUNCE_MS);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const value = (name: string): string => String(data.get(name) ?? '');
    const values: LeadValues = { name: value('name'), email: value('email'), website: value('website'), message: value('message'), report };
    const problems = localProblems(values);
    if (problems !== null && problems.length > 0) {
      show({ kind: 'fields', problems });
      return;
    }
    setBusy(true);
    void sendLead(values).then((answer) => {
      setBusy(false);
      if (answer.ok) {
        setShown(null);
        setDone(true);
      } else {
        show(answer.refusal);
      }
    });
  };

  if (done) {
    return (
      <div className={`${b.check} max-w-[548px]`}>
        <h2 ref={heading} tabIndex={-1} className="m-0 font-head text-[26px] font-semibold">
          {T.done.heading}
        </h2>
        <p className="m-0 text-[16px] leading-[1.5] text-chalk-muted">{T.done.text}</p>
        <a className={b.btnb} href={report !== null ? `/bericht?id=${report}` : '/'}>
          {report !== null ? T.done.toReport : T.done.toHome}
        </a>
      </div>
    );
  }

  const message = shown === null ? '' : leadMessage(shown, timeZone);
  const invalid = shown === null ? [] : invalidFields(shown.refusal);
  const marks = (field: LeadField) => ({
    ...(shown !== null ? { 'aria-describedby': ERROR_ID } : {}),
    ...(invalid.includes(field) ? { 'aria-invalid': true } : {}),
  });
  const initial = (field: LeadField) => (initialValues !== undefined ? { defaultValue: initialValues[field] } : {});
  const label = (field: LeadField) => (
    <div className={field === 'message' ? `${s.tbl} ${l.top}` : s.tbl}>
      <label htmlFor={ID[field]}>{T.labels[field]}</label>
    </div>
  );
  return (
    <form className="flex w-full max-w-[640px] flex-col" method="post" noValidate onSubmit={onSubmit}>
      <div className={s.tb}>
        {label('name')}
        <div className={s.tbv}>
          <input ref={nameField} id={ID.name} name="name" className={s.fieldb} type="text" autoComplete="name" placeholder={T.placeholders.name} {...initial('name')} {...marks('name')} />
        </div>
        {label('email')}
        <div className={s.tbv}>
          <input ref={emailField} id={ID.email} name="email" className={s.fieldb} type="email" autoComplete="email" placeholder={T.placeholders.email} {...initial('email')} {...marks('email')} />
        </div>
        {label('website')}
        <div className={s.tbv}>
          <input ref={websiteField} id={ID.website} name="website" className={s.fieldb} type="text" inputMode="url" autoComplete="url" placeholder={T.placeholders.website} {...initial('website')} {...marks('website')} />
        </div>
        {report !== null ? (
          <>
            <div className={s.tbl}>{T.labels.report}</div>
            <div className={s.tbv}>{T.report}</div>
          </>
        ) : null}
        {label('message')}
        <div className={s.tbv}>
          {/* Chrome scrolls a focused text area only as far as its caret: at 390 px its lower part and its focus ring would
              stay below the window after Tab (npm run a11y). The whole box, with the scroll margin of every control. */}
          <textarea ref={messageField} id={ID.message} name="message" className={l.area} rows={6} placeholder={T.placeholders.message} onFocus={(event) => event.currentTarget.scrollIntoView({ block: 'nearest' })} {...initial('message')} {...marks('message')} />
        </div>
      </div>
      <button type="submit" className={s.btnb} disabled={!ready && initialValues === undefined} {...(busy ? { 'aria-disabled': true } : {})}>
        {T.submit}
      </button>
      <p id="anfrage-status" role="status" className={busy ? 'm-0 mt-4 text-[16px] leading-[1.5] text-pencil-light' : 'm-0'}>
        {busy ? T.pending : ''}
      </p>
      {/* Empty (and without height) until a lead is refused; there from the first paint, so its text is announced. */}
      <p id={ERROR_ID} role="alert" className={message === '' ? 'm-0' : 'm-0 mt-4 text-[16px] leading-[1.5] text-pencil-light'}>
        {message}
      </p>
      <p className="m-0 mt-4 text-[16px] leading-[1.5] text-chalk-muted">
        {T.answer} {T.privacy[0]}
        <a href={T.privacy[1].href}>{T.privacy[1].text}</a>
        {T.privacy[2]}
      </p>
      <noscript>
        <p className="m-0 mt-4 text-[16px] leading-[1.5] text-pencil-light">{T.noscript}</p>
      </noscript>
    </form>
  );
}
