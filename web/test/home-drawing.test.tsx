import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HomeDrawing } from '../components/home/home-drawing';
import { LayerProvider } from '../components/home/layers';
import s from '../components/home/home-drawing.module.css';

// The home drawing must draw the same elements in the same order and with the same delays as the
// reference (design/README.md, rule 1: animation timings). npm run motion compares the running
// animations in a browser; this test catches a changed delay or a lost element without one.
// Session C5: the app gives the home drawing its delays as classes of home-drawing.module.css (the reference
// writes them inline); the test reads the delay of each class from that file.

const ROOT = join(import.meta.dirname, '..', '..');
const reference = readFileSync(join(ROOT, 'design', 'reference', 'start.html'), 'utf8');
const css = readFileSync(join(ROOT, 'web', 'components', 'home', 'home-drawing.module.css'), 'utf8');

// The delay of every class "at…" of the CSS module, by the class name the module gives it at run time.
const CLASS_DELAYS = new Map(
  [...css.matchAll(/\.(at\w+) \{\s*animation-delay: ([\d.]+)s;\s*\}/g)].map((m) => [(s as Record<string, string>)[m[1]!]!, m[2]!]),
);

function drawing(html: string): string {
  const start = html.indexOf('<svg viewBox="0 0 600 450"');
  return html.slice(start, html.indexOf('</svg>', start));
}

// Every element with an animation delay, in document order: its tag, the attributes that place it,
// and the delay in seconds.
function timeline(svg: string, classDelays: Map<string, string> = new Map()): string[] {
  const out: string[] = [];
  for (const m of svg.matchAll(/<(path|circle|text|g)\b([^>]*)>/g)) {
    const attrs = m[2]!;
    const classes = /\sclass="([^"]*)"/.exec(attrs)?.[1]?.split(/\s+/) ?? [];
    const fromClass = classes.map((c) => classDelays.get(c)).filter((d) => d !== undefined);
    if (fromClass.length > 1) throw new Error(`two delay classes: ${attrs}`);
    const delay = /animation-delay:\s*([\d.]+)s/.exec(attrs)?.[1] ?? fromClass[0];
    if (!delay) continue;
    const place = ['d', 'cx', 'cy', 'x', 'y']
      .map((a) => new RegExp(`\\s${a}="([^"]*)"`).exec(attrs)?.[1])
      .filter(Boolean)
      .join(' ');
    out.push(`${m[1]} ${place} @${Number(delay)}s`);
  }
  return out;
}

describe('home drawing', () => {
  const app = renderToStaticMarkup(
    <LayerProvider>
      <HomeDrawing />
    </LayerProvider>,
  );

  it('animates the same 25 elements in the order and with the delays of the reference', () => {
    const expected = timeline(drawing(reference));
    expect(expected).toHaveLength(25);
    expect(timeline(drawing(app), CLASS_DELAYS)).toEqual(expected);
  });

  it('has no inline style in the drawing (session C5: the delays are classes, the CSP needs no hash for them)', () => {
    expect(CLASS_DELAYS.size).toBe(24);
    expect(drawing(app)).not.toMatch(/\sstyle="/);
  });

  it('has the paths, shapes and texts of the reference', () => {
    const shapes = (svg: string) => [...svg.matchAll(/<(path|circle|rect|text)\b[^>]*?\s(?:d|cx|x)="([^"]*)"/g)].map((m) => `${m[1]} ${m[2]}`);
    const texts = (svg: string) => [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]!.trim());
    expect(shapes(drawing(app))).toEqual(shapes(drawing(reference)));
    expect(texts(drawing(app))).toEqual(texts(drawing(reference)));
  });
});
