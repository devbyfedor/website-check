import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { validateReport, type Report } from '@website-check/scanner';
import { EXAMPLE_REPORT_STATES } from '../components/report/example-report-states';
import { ReportScreen } from '../components/report/report-screen';
import { isCoveredSystem } from '../lib/fix-coverage';
import { detectedSystem, findingCards, serviceRows } from '../lib/report-detail-view';
import { headFacts, measureRows, systemText } from '../lib/report-view';
import { summaryOf } from '../lib/scan-view';

/**
 * Session P2 (Fedor's decision of 03.12.2026): the STRATO Homepage-Baukasten is named in the line "System" of the report,
 * but it is no sixth system with steps of its own: no tab, no "erkannt", no sentence "Zu jedem gibt es eine Anleitung für
 * …" on the scan screen; its cards show what they show for "unbekannt". The example state `strato` is an invented site.
 */

const strato = (): Report => {
  const shown = EXAMPLE_REPORT_STATES.find((s) => s.slug === 'strato')?.show();
  if (shown === undefined || !('report' in shown)) throw new Error('no state strato');
  return shown.report;
};
const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('the STRATO Homepage-Baukasten in the report (session P2)', () => {
  it('the example state is a STRATO site and passes the validator', () => {
    const r = strato();
    expect(validateReport(r)).toEqual([]);
    expect(r.platform).toEqual({ system: 'strato', woocommerce: false, shopwareVersion: null, shop: null });
  });

  it('the line "System" names the builder (a draft)', () => {
    const r = strato();
    expect(systemText(r.platform)).toBe('STRATO Homepage-Baukasten');
    expect(headFacts(r).find((f) => f.label === 'System')?.value).toBe('STRATO Homepage-Baukasten');
  });

  it('no tab of its own and none "erkannt": the card of Google Fonts shows the five tabs as for "unbekannt"', () => {
    const r = strato();
    expect(isCoveredSystem('strato')).toBe(false);
    expect(detectedSystem(r)).toBeNull();
    const card = findingCards(r).find((c) => c.fix.kind === 'systems');
    expect(card?.fix).toMatchObject({ kind: 'systems', detected: null, selected: 'wordpress' });
    const unknown = structuredClone(r);
    unknown.platform = { ...r.platform!, system: 'unknown' };
    expect(findingCards(r).map((c) => c.fix)).toEqual(findingCards(unknown).map((c) => c.fix));
    const html = text(renderToStaticMarkup(<ReportScreen report={r} timeZone="Europe/Berlin" />));
    expect(html).toContain('STRATO Homepage-Baukasten');
    expect(html).not.toContain('erkannt');
    expect(html.match(/STRATO/g)).toHaveLength(1);
  });

  it('the scan screen says nothing about instructions for it, also when every finding has steps for WordPress', () => {
    const r = strato();
    expect(summaryOf(r)).not.toMatch(/Anleitung/);
    const all = structuredClone(r);
    all.findings = all.findings.map((f) => (f.kind === 'finding' ? { ...f, fixTextId: 'fix-google-fonts' } : f));
    expect(summaryOf(all)).not.toMatch(/Anleitung/);
    all.platform = { ...r.platform!, system: 'wordpress' };
    expect(summaryOf(all)).toMatch(/Anleitung für WordPress/);
  });

  it('the hosts of the builder and of CM4all stay unknown services, the row "Fremde Dienste" follows the finding of Google Fonts', () => {
    const r = strato();
    const names = serviceRows(r).map((s) => [typeof s.name === 'string' ? s.name : s.name.map((p) => (typeof p === 'string' ? p : p.page)).join(''), s.small, s.tag.text]);
    expect(names.filter((n) => n[1] === 'unbekannter Dienst').map((n) => `${n[0]} ${n[2]}`).sort()).toEqual(['cm4all.net Graubereich', 'strato-editor.com Graubereich']);
    expect(measureRows(r).find((m) => m.id === 'third-party-before-consent')?.result.label).toBe('nicht erfüllt');
  });
});
