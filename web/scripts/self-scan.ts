// Our scanner on our own site (session B5 part 2, Fedor; the brief: "Our own site passes our own scanner with zero
// findings"): the production build with both Workers on plain `wrangler dev` (dev-local.ts, local Chrome, a fresh local
// D1, no Cloudflare account), a scan of the site's own address through the API, as the form starts it, and the report
// read back. Checked: every security header but HSTS counts (HSTS and HTTPS only after the deploy: a browser and our
// scanner ignore HSTS over http://), 0 third-party services, 0 violations of the accessibility checks, no system
// detected falsely, and since session C4 the three legal links found with no manual check left for them. Since session
// C6 an unknown address answers the German 404 page with status 404 and its CSP, and /methode and /agenturen exist. The
// report goes to local/self-scan/report.json.
//
//   npm run self-scan            builds web/ first
//   node web/scripts/self-scan.ts --no-build
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fetchAltchaPayload } from '@website-check/scanner/altcha-client';
import type { Report } from '@website-check/scanner/report';
import { pageCsp } from '../../worker/src/api/site-headers.ts';
import { ROOT } from './browser-setup.ts';
import { startDevSite } from './dev-local.ts';
import { inlineHashes } from './security-headers.ts';

const PORT = 8787;
const site = await startDevSite({ build: !process.argv.includes('--no-build'), self: true, port: PORT });
const target = `http://localhost:${PORT}/`;
const problems: string[] = [];
try {
  // Session C3: the start carries the solution of a production ALTCHA challenge, solved here as the page solves it.
  const altcha = await fetchAltchaPayload(site.origin);
  const started = await fetch(`${site.origin}/api/scans`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: target, altcha }) });
  const scan = (await started.json()) as { id?: string; error?: string };
  if (started.status !== 202 || typeof scan.id !== 'string') throw new Error(`the start answered ${started.status} ${JSON.stringify(scan)}`);
  console.log(`scan ${scan.id} of ${target} started`);
  let status = '';
  const until = Date.now() + 120_000;
  while (Date.now() < until) {
    const s = (await (await fetch(`${site.origin}/api/scans/${scan.id}`)).json()) as { status: string };
    status = s.status;
    if (status === 'done' || status === 'error') break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  if (status !== 'done') throw new Error(`the scan ended with ${status}`);
  const answer = await fetch(`${site.origin}/api/scans/${scan.id}/report`);
  const apiHeaders = Object.fromEntries(answer.headers.entries());
  const report = (await answer.json()) as Report;
  const dir = join(ROOT, 'local', 'self-scan');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);

  console.log(`\nReport: state ${report.state}, pages ${JSON.stringify(report.pages)}`);
  console.log('Security headers of the homepage:');
  for (const h of report.security?.headers ?? []) console.log(`  ${h.header}: ${h.status}${h.counts ? ', counts' : ', does not count'}`);
  const notCounted = (report.security?.headers ?? []).filter((h) => !h.counts);
  for (const h of notCounted) if (h.key !== 'hsts') problems.push(`${h.header} does not count (${h.status})`);
  console.log(`  counted ${report.security?.headersPresent} of ${report.security?.headersTotal}; HTTPS ${report.security?.https}, redirect ${report.security?.httpRedirect}`);
  console.log(`Third-party services: ${report.services.length} (counts ${report.counts.services})`);
  if (report.counts.services !== 0) problems.push(`${report.counts.services} third-party services: ${report.services.map((s) => s.name).join(', ')}`);
  // The six checks of axe-core run in the scan: a violation is a finding of the area accessibility.
  const a11y = report.sections.accessibility;
  const a11yFindings = report.findings.filter((f) => f.area === 'accessibility');
  const rows = report.measures.filter((m) => m.id === 'lowest-contrast' || m.id === 'images-described');
  console.log(`Accessibility: section ${a11y.status}; findings ${a11yFindings.map((f) => `${f.kind} ${f.textId}`).join(', ') || 'none'}; ${rows.map((m) => `${m.id} ${m.result}`).join(', ')}`);
  if (a11y.status !== 'checked') problems.push(`accessibility ${a11y.status}`);
  for (const f of a11yFindings) if (f.kind === 'finding') problems.push(`accessibility: ${f.textId}`);
  // Session C4 (merge condition): the three legal links of the footer are found, and no manual check is left for them.
  // The fields of the Impressum are printed: they are "nicht gefunden" while the owner file holds its placeholders.
  const legal = report.legal;
  if (legal === null) problems.push('no legal block in the report');
  else {
    const statement = legal.accessibilityStatement;
    console.log(
      `Legal links: Impressum ${legal.impressumLink?.href ?? 'not found'}, Datenschutz ${legal.datenschutzLink?.href ?? 'not found'}, ` +
        `Erklärung zur Barrierefreiheit ${statement === null ? 'not found' : `${statement.href ?? '(no address)'}, certain ${statement.certain}`}; ` +
        `the Impressum page ${legal.impressum.state}; its fields ${Object.entries(legal.fields).map(([k, f]) => `${k} ${f.status}`).join(', ')}`,
    );
    if (legal.impressumLink === null) problems.push('the Impressum link was not found');
    if (legal.datenschutzLink === null) problems.push('the Datenschutz link was not found');
    if (statement === null || !statement.certain) problems.push('the link to the Erklärung zur Barrierefreiheit was not found as certain');
    if (legal.impressum.state !== 'analyzed') problems.push(`the Impressum page: ${legal.impressum.state}`);
  }
  const LINK_TEXTS = /^legal-(impressum|datenschutz|accessibility-statement)-/;
  for (const f of report.findings) if (f.area === 'mandatory-information' && LINK_TEXTS.test(f.textId)) problems.push(`legal: ${f.kind} ${f.textId}`);
  const system = report.platform?.system ?? null;
  console.log(`System: ${system ?? 'not detected'} (section ${report.sections.platform.status})`);
  if (system !== null && system !== 'unknown') problems.push(`system detected falsely: ${system}`);
  console.log('Findings:');
  for (const f of report.findings) console.log(`  ${f.kind}${f.risk === null ? '' : ` (${f.risk})`}: ${f.textId}`);
  console.log(`Priorities: ${report.priorities.join(', ') || 'none'}`);
  console.log(`Headers of the API answer: ${['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'referrer-policy', 'permissions-policy', 'x-frame-options'].map((k) => `${k} ${apiHeaders[k] === undefined ? 'MISSING' : 'set'}`).join(', ')}`);
  for (const k of ['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'referrer-policy', 'permissions-policy', 'x-frame-options']) if (apiHeaders[k] === undefined) problems.push(`the API answer has no ${k}`);
  const home = await fetch(`${site.origin}/`);
  const pageHeaders = ['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'referrer-policy', 'permissions-policy', 'x-frame-options'].map((k) => [k, home.headers.get(k)] as const);
  console.log(`Headers of the home page through wrangler dev: ${pageHeaders.map(([k, v]) => `${k} ${v === null ? 'MISSING' : `${v.length} chars`}`).join(', ')}`);
  for (const [k, v] of pageHeaders) if (v === null) problems.push(`the home page has no ${k}`);
  if ((home.headers.get('content-security-policy') ?? '').includes(',')) problems.push('the home page has two CSPs (the rule /* and its own)');
  // Session C6: an unknown address, also below a folder, answers the German 404 page with status 404 (Workers Static
  // Assets, `not_found_handling: "404-page"`) and the headers of the rule /*, and (since C10a, from the API Worker) the CSP
  // of the 404 page, which allows exactly the inline scripts and styles of that page; the links of the header lead to the
  // pages of C6.
  for (const path of ['/gibt-es-nicht', '/ordner/gibt-es-nicht']) {
    const missing = await fetch(`${site.origin}${path}`);
    const html = await missing.text();
    const csp = missing.headers.get('content-security-policy');
    const title = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? null;
    console.log(`An unknown address ${path}: status ${missing.status}, title ${title ?? 'none'}, CSP ${csp === null ? 'MISSING' : `${csp.length} chars`}`);
    if (missing.status !== 404) problems.push(`${path} answered ${missing.status}, not 404`);
    if (title !== 'Seite nicht gefunden, Website-Check DE' || !/<html lang="de"/.test(html)) problems.push(`${path}: not the German 404 page`);
    if (csp === null || csp !== pageCsp(inlineHashes(html))) problems.push(`${path}: the CSP is not the one of the 404 page`);
    for (const [k] of pageHeaders) if (missing.headers.get(k) === null) problems.push(`${path} has no ${k}`);
    if (!html.includes('href="/methode"') || !html.includes('href="/agenturen"')) problems.push(`${path}: the header does not link to /methode and /agenturen`);
  }
  for (const path of ['/methode', '/agenturen']) {
    const page = await fetch(`${site.origin}${path}`);
    const html = await page.text();
    console.log(`${path}: status ${page.status}, CSP ${page.headers.get('content-security-policy') === pageCsp(inlineHashes(html)) ? 'its own' : 'WRONG'}`);
    if (page.status !== 200) problems.push(`${path} answered ${page.status}`);
    if (page.headers.get('content-security-policy') !== pageCsp(inlineHashes(html))) problems.push(`${path}: the CSP is not its own`);
  }
} catch (error) {
  problems.push(String(error));
} finally {
  await site.stop();
}
console.log(problems.length ? `\nProblems (${problems.length}):\n  ${problems.join('\n  ')}` : '\nProblems: 0');
if (problems.length) process.exitCode = 1;
