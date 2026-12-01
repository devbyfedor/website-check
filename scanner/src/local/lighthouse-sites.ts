import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { chromium } from 'playwright';
import { AXE_RULES } from '../a11y/types.ts';
import { CAPTURE_SETTINGS, desktopChromeUserAgent } from '../capture/settings.ts';
import { describeRejection } from '../security/ssrf.ts';
import { createLocalGuard } from './node-resolver.ts';
import { parseSitesFile } from './sites-file.ts';

/**
 * Session C8 (brief of stage C): Lighthouse's accessibility audits of our seven axe rules on chosen sites of
 * `local/sites.txt`, one page load per site, for the comparison with the scanner's results of the same sites.
 * `node scanner/src/local/lighthouse-sites.ts --only 03,06 --out local/c8`; results in <out>/results/lighthouse-site-03.json.
 *
 * Lighthouse 13.6.0 (its own axe-core 4.14.0) in the Playwright Chromium, headless, only the audits of our rules
 * (so only its accessibility gatherer runs), desktop at 1440 × 900 like the scan, no throttling, the scan's user agent
 * and German as the language. Lighthouse loads the page and runs axe; it clicks nothing. The address passes the same
 * SSRF guard as a scan first. Local only.
 */

const AUDITS = [...AXE_RULES];

interface Item {
  selector: string | null;
  snippet: string | null;
  nodeLabel: string | null;
  path: string | null;
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      sites: { type: 'string', default: 'local/sites.txt' },
      out: { type: 'string', default: 'local' },
      only: { type: 'string' },
    },
  });
  if (values.only === undefined) throw new Error('name the sites with --only (one page load per site)');
  const only = new Set(values.only.split(',').map((n) => n.trim().padStart(2, '0')));
  const { sites, errors } = parseSitesFile(await readFile(resolve(values.sites), 'utf8'));
  if (errors.length > 0) throw new Error(`Problems in ${values.sites}:\n${errors.join('\n')}`);
  const selected = sites.filter((s) => only.has(s.number));
  const outDir = resolve(values.out, 'results');
  await mkdir(outDir, { recursive: true });
  const require = createRequire(import.meta.url);
  const lighthouseVersion = (JSON.parse(await readFile(require.resolve('lighthouse/package.json'), 'utf8')) as { version: string }).version;
  const chrome = await chromeLauncher.launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--lang=de-DE', `--accept-lang=${CAPTURE_SETTINGS.acceptLanguage}`],
  });
  const guard = createLocalGuard();
  try {
    const version = (await (await fetch(`http://127.0.0.1:${chrome.port}/json/version`)).json()) as { Browser: string };
    const browserVersion = version.Browser.replace(/^[^/]*\//, '');
    console.log(`Lighthouse ${lighthouseVersion}, ${version.Browser}, ${selected.length} site(s)`);
    for (const site of selected) {
      const verdict = await guard.check(site.url);
      if (!verdict.allowed) {
        console.log(`${site.label}: refused by the SSRF guard (${describeRejection(verdict)})`);
        continue;
      }
      const started = performance.now();
      const config = {
        extends: 'lighthouse:default',
        settings: {
          onlyAudits: AUDITS,
          formFactor: 'desktop',
          screenEmulation: { mobile: false, width: CAPTURE_SETTINGS.viewport.width, height: CAPTURE_SETTINGS.viewport.height, deviceScaleFactor: 1, disabled: false },
          throttlingMethod: 'provided',
          emulatedUserAgent: desktopChromeUserAgent(browserVersion),
          maxWaitForLoad: 30_000,
        },
      };
      const result = await lighthouse(site.url, { port: chrome.port, output: 'json', logLevel: 'error' }, config as never);
      const lhr = result?.lhr;
      if (lhr === undefined) {
        console.log(`${site.label}: no result`);
        continue;
      }
      const audits = Object.fromEntries(
        AUDITS.map((id) => {
          const a = lhr.audits[id];
          const items = ((a?.details as { items?: { node?: Record<string, unknown> }[] } | undefined)?.items ?? []).map(
            (it): Item => ({
              selector: (it.node?.['selector'] as string | undefined) ?? null,
              snippet: (it.node?.['snippet'] as string | undefined) ?? null,
              nodeLabel: (it.node?.['nodeLabel'] as string | undefined) ?? null,
              path: (it.node?.['path'] as string | undefined) ?? null,
            }),
          );
          return [id, { score: a?.score ?? null, scoreDisplayMode: a?.scoreDisplayMode ?? null, errorMessage: a?.errorMessage ?? null, items }];
        }),
      );
      const file = { label: site.label, lighthouseVersion, browser: version.Browser, requestedUrl: lhr.requestedUrl, finalDisplayedUrl: lhr.finalDisplayedUrl, runWarnings: lhr.runWarnings, ms: Math.round(performance.now() - started), audits };
      await writeFile(resolve(outDir, `lighthouse-site-${site.number}.json`), `${JSON.stringify(file, null, 2)}\n`);
      const line = AUDITS.map((id) => {
        const a = audits[id]!;
        return `${id} ${a.scoreDisplayMode === 'notApplicable' ? 'n/a' : a.items.length}`;
      }).join(', ');
      console.log(`${site.label}: ${file.ms} ms; ${line}${lhr.runWarnings.length ? `; ${lhr.runWarnings.length} warning(s)` : ''}`);
    }
  } finally {
    await chrome.kill();
  }
}

await main();
