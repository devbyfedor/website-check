import { describe, expect, it } from 'vitest';
import { LEAD_LIMITS, leadFieldProblem, normalizeLeadValue, parseLead } from '../src/lead.ts';
import { executeArgs, formatLeads, leadsQuery, rowsOf, terminalText, type LeadRow } from '../src/local/leads.ts';
import { chatsOf, devVar, fetchChats } from '../src/local/telegram-chat-id.ts';

/**
 * Session C5: the rules of the fields of the lead form (shared by the page and the API Worker), `npm run leads` (prints the
 * leads as text, reads only) and `npm run telegram:chat-id` (never prints the token). No network, no D1.
 */

const VALID = { name: 'Erika Beispiel', email: 'erika@beispiel.example', website: '', message: 'Hallo', report: null };

describe('the fields of a lead', () => {
  it('takes a valid lead, trims it, keeps the line breaks of the message as LF', () => {
    expect(parseLead({ ...VALID, name: '  Erika Beispiel ', message: 'Zeile 1\r\nZeile 2\rZeile 3\n\tEingerückt  ' })).toEqual({
      ok: true,
      lead: { name: 'Erika Beispiel', email: 'erika@beispiel.example', website: '', message: 'Zeile 1\nZeile 2\nZeile 3\n\tEingerückt', report: null },
    });
    expect(parseLead({ ...VALID, website: 'https://www.müller-bäckerei.de/', report: 'abcdefghijklmnopqrstuvwxyz' })).toMatchObject({ ok: true, lead: { website: 'https://www.müller-bäckerei.de/', report: 'abcdefghijklmnopqrstuvwxyz' } });
  });

  it('needs name, e-mail and message; the website is optional', () => {
    expect(parseLead({})).toEqual({ ok: false, problems: [{ field: 'name', problem: 'empty' }, { field: 'email', problem: 'empty' }, { field: 'message', problem: 'empty' }] });
  });

  it('counts characters, not UTF-16 units, and refuses what is longer than the limit', () => {
    expect(LEAD_LIMITS).toEqual({ name: { max: 100, required: true }, email: { max: 254, required: true }, website: { max: 300, required: false }, message: { max: 2000, required: true } });
    expect(leadFieldProblem('message', '😀'.repeat(2000))).toBeNull();
    expect(leadFieldProblem('message', '😀'.repeat(2001))).toEqual({ field: 'message', problem: 'too-long' });
    expect(leadFieldProblem('name', 'x'.repeat(101))).toEqual({ field: 'name', problem: 'too-long' });
    // Far beyond the limit: refused before it is normalized.
    expect(parseLead({ ...VALID, message: 'x'.repeat(100_000) })).toEqual({ ok: false, problems: [{ field: 'message', problem: 'too-long' }] });
  });

  it('refuses control characters, direction marks, separators and broken UTF-16 in every field; line breaks and tabs only in the message', () => {
    for (const bad of ['\u0000', '\u0007', '\u001b[2J', '\u007f', '\u0085', '\u061c', '\u200e', '\u200f', '\u2028', '\u2029', '\u202a', '\u202e', '\u2066', '\u2069', '\ud800', 'a\udc00b']) {
      for (const field of ['name', 'email', 'website', 'message'] as const) {
        const value = field === 'email' ? `erika${bad}@beispiel.example` : `Text ${bad} Text`;
        expect(leadFieldProblem(field, value), `${field} ${JSON.stringify(bad)}`).toEqual({ field, problem: 'invalid' });
      }
    }
    expect(leadFieldProblem('name', 'Erika\tBeispiel')).toEqual({ field: 'name', problem: 'invalid' });
    expect(leadFieldProblem('website', 'a\nb')).toEqual({ field: 'website', problem: 'invalid' });
    expect(leadFieldProblem('message', 'a\n\tb 😀 ä')).toBeNull();
    expect(normalizeLeadValue('name', ' a\r\nb ')).toBe('a\r\nb');
  });

  it('takes the usual forms of an e-mail address and refuses others', () => {
    for (const ok of ['erika@beispiel.example', 'e.b+anfrage@sub.beispiel.de', 'erika@müller.de']) expect(leadFieldProblem('email', ok), ok).toBeNull();
    for (const bad of ['erika', 'erika@', '@beispiel.de', 'erika@beispiel', 'erika @beispiel.de', 'erika@@beispiel.de', 'erika@beispiel..de', 'erika(at)beispiel.de']) {
      expect(leadFieldProblem('email', bad), bad).toEqual({ field: 'email', problem: 'invalid' });
    }
  });

  it('a field of another type is invalid; the report must be the id of a scan or null', () => {
    expect(parseLead({ ...VALID, name: ['Erika'], report: 'abc' })).toEqual({ ok: false, problems: [{ field: 'name', problem: 'invalid' }, { field: 'report', problem: 'invalid' }] });
    expect(parseLead({ ...VALID, report: 42 })).toEqual({ ok: false, problems: [{ field: 'report', problem: 'invalid' }] });
    expect(parseLead(null)).toMatchObject({ ok: false });
  });
});

const ROW: LeadRow = { id: 7, created_at: Date.UTC(2026, 11, 1, 9, 15), scan_id: 'abcdefghijklmnopqrstuvwxyz', name: 'Erika Beispiel', email: 'erika@beispiel.example', website: 'beispiel.example', message: 'Zeile 1\nZeile 2' };

describe('npm run leads', () => {
  it('only reads: one SELECT of the new leads from a number on', () => {
    expect(leadsQuery(1)).toBe("SELECT id, created_at, scan_id, notice_error, name, email, website, message FROM leads WHERE status = 'new' AND id >= 1 ORDER BY id");
    expect(leadsQuery(12.7)).toContain('id >= 12 ');
    expect(leadsQuery(-3)).toContain('id >= 1 ');
    expect(leadsQuery(1)).not.toMatch(/\b(UPDATE|DELETE|INSERT|DROP|ALTER|REPLACE)\b/i);
    expect(executeArgs('SELECT 1', null)).toEqual(['d1', 'execute', 'website-check', '-c', 'worker/wrangler.jsonc', '--remote', '--json', '--command', 'SELECT 1']);
    expect(executeArgs('SELECT 1', 'C:/tmp/wc')).toContain('--persist-to');
  });

  it('prints a lead as plain text with the link of its report', () => {
    expect(formatLeads([ROW])).toBe(
      [
        'Lead #7, 01.12.2026, 10:15 (Berlin)',
        '  Name:     Erika Beispiel',
        '  E-mail:   erika@beispiel.example',
        '  Website:  beispiel.example',
        '  Report:   https://website-check.devbyfedor-dev.workers.dev/bericht?id=abcdefghijklmnopqrstuvwxyz',
        '  Message:',
        '    Zeile 1',
        '    Zeile 2',
        '',
        '1 new lead (read only, nothing changed).',
      ].join('\n'),
    );
    expect(formatLeads([])).toBe('No new leads.');
    expect(formatLeads([{ ...ROW, scan_id: null, website: '' }])).toContain('  Website:  (empty)\n  Message:');
    // Review of C5: a notification that did not go out is shown with the lead.
    expect(formatLeads([{ ...ROW, notice_error: 'refused' }])).toContain('/bericht?id=abcdefghijklmnopqrstuvwxyz\n  Telegram: not sent (refused)\n  Message:');
    expect(formatLeads([{ ...ROW, notice_error: null }])).not.toContain('Telegram');
  });

  it('takes out what could change the terminal (escape sequences, direction marks, broken UTF-16), also from a row that bypassed the API', () => {
    const hostile = formatLeads([{ ...ROW, name: 'Erika\u001b]0;Titel\u0007\u001b[2J', message: 'a\u202eb\r\nc\u0000', website: 'x\ud800y' }]);
    expect(hostile).not.toMatch(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/);
    expect(hostile).toContain('  Name:     Erika]0;Titel[2J');
    expect(hostile).toContain('    ab\n    c');
    expect(hostile).toContain('x\ufffdy');
    expect(terminalText('a\nb\tc')).toBe('a b c');
  });

  it("reads the rows of wrangler's JSON", () => {
    expect(rowsOf(`[{"results":[${JSON.stringify(ROW)}],"success":true,"meta":{}}]`)).toEqual([ROW]);
    expect(rowsOf('[{"results":[],"success":true}]')).toEqual([]);
    expect(() => rowsOf('error')).toThrow();
  });
});

describe('npm run telegram:chat-id', () => {
  const TOKEN = '123456789:AAbbCCddEEffGGhhIIjjKKllMMnnOOppQQr';

  it('reads the token of worker/.dev.vars', () => {
    expect(devVar(`# Kommentar\nRATE_LIMIT_SECRET=abc\nTELEGRAM_BOT_TOKEN="${TOKEN}"\n`, 'TELEGRAM_BOT_TOKEN')).toBe(TOKEN);
    expect(devVar('TELEGRAM_BOT_TOKEN=\n', 'TELEGRAM_BOT_TOKEN')).toBeNull();
    expect(devVar('RATE_LIMIT_SECRET=abc', 'TELEGRAM_BOT_TOKEN')).toBeNull();
  });

  it('finds the chats of the updates, each once', () => {
    const body = { ok: true, result: [{ message: { chat: { id: 42, type: 'private' } } }, { message: { chat: { id: 42, type: 'private' } } }, { my_chat_member: { chat: { id: -100123, type: 'group' } } }, { message: { chat: { id: 'x' } } }] };
    expect(chatsOf(body)).toEqual([{ id: '42', type: 'private' }, { id: '-100123', type: 'group' }]);
    expect(chatsOf({ ok: true, result: [] })).toEqual([]);
  });

  it('never puts the token into its answer, also when the Bot API refuses it or does not answer', async () => {
    const answers = [
      (async () => new Response(JSON.stringify({ ok: false, error_code: 401, description: 'Unauthorized' }), { status: 401 })) as unknown as typeof fetch,
      (async () => {
        throw new TypeError(`fetch failed: https://api.telegram.org/bot${TOKEN}/getUpdates`);
      }) as unknown as typeof fetch,
    ];
    for (const fetchFn of answers) {
      const result = await fetchChats(TOKEN, fetchFn);
      expect(result.ok).toBe(false);
      expect(JSON.stringify(result)).not.toContain(TOKEN.split(':')[1]);
    }
    expect(await fetchChats(TOKEN, (async () => new Response(JSON.stringify({ ok: true, result: [{ message: { chat: { id: 5, type: 'private' } } }] }))) as unknown as typeof fetch)).toEqual({ ok: true, chats: [{ id: '5', type: 'private' }] });
  });
});
