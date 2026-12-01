import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HomeScreen } from '../components/home/home-screen';
import { HOME_DECIDED_TEXTS } from '../scripts/image-diff';

// Session C8 (Fedor, 01.12.2026): the second sentence of the introduction of the home page is softer than the
// reference's (a draft, docs/content-drafts.md). npm run visual and motion put the decided paragraph into the reference
// (HOME_DECIDED_TEXTS); this test keeps the page, the reference and that list in step.

const ROOT = join(import.meta.dirname, '..', '..');
const reference = readFileSync(join(ROOT, 'design', 'reference', 'start.html'), 'utf8');

describe('the introduction of the home page', () => {
  const html = renderToStaticMarkup(<HomeScreen />);

  it('shows the decided paragraph instead of the reference one, which stands once in the reference', () => {
    for (const t of HOME_DECIDED_TEXTS) {
      expect(reference.split(t.reference)).toHaveLength(2);
      expect(html).toContain(t.decided);
      expect(html).not.toContain(t.reference);
    }
  });

  it('changes only the second sentence', () => {
    const [t] = HOME_DECIDED_TEXTS;
    const first = 'Wir prüfen Startseite und Impressum wie ein echter Besucher und zeigen auf dem Plan, wo etwas nicht stimmt. ';
    expect(t.reference.startsWith(first)).toBe(true);
    expect(t.decided.startsWith(first)).toBe(true);
    expect(t.decided.slice(first.length)).toBe('Zu den häufigsten Funden gibt es eine Anleitung für Ihr System.');
    expect(html).not.toContain('Zu jedem Fund');
  });
});
