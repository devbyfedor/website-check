# Website-Check DE

A free, German-language quick check of a business website: it loads the homepage and the Impressum in a real browser and reports what can cost money (third-party services before consent, missing mandatory information, common accessibility barriers, basic security), with steps to fix each point for the system the site runs on.

**Live:** https://website-check.devbyfedor-dev.workers.dev

![The home page: a drawing of a website with four numbered layers and the form to start a check](docs/readme/home.png)

*The home page at 1440 px.*

![The top of an example report: the measures with target and actual value, and the three things to fix first, marked on a plan of the homepage](docs/readme/report.png)

*The top of the example report at 1440 px. The shop "roesterei-muster.de" and every value are invented (the example of the design reference). The example page also carries a button of a later stage ("An Entwickler weitergeben"); it is hidden in this picture, as it is on the live report.*

## What it checks

Only the homepage and the Impressum (the provider information German law requires on every business website), each loaded once, without a single click:

1. **Third-party services before consent.** Every request of the page is recorded. The check never clicks, so every request to another company's server happened before the visitor could agree to anything. Each service has a risk class kept as data (`scanner/data/third-party-services.json`), and every class has a source in `docs/rules-sources.md` (a court ruling, guidance of the German data protection authorities, official documentation). A service without a source is only a grey zone, never a finding.
2. **Mandatory information.** Links to the Impressum and the privacy policy; in the Impressum the postal address, the e-mail address, the commercial register entry and the VAT ID; a link to an accessibility statement.
3. **Accessibility.** Seven axe-core rules for the six most common errors: text contrast, images without alternative text, form fields without a label, empty links, empty buttons, a missing or invalid page language.
4. **Basic security.** HTTPS, the redirect from http:// to https://, and five headers: Strict-Transport-Security, Content-Security-Policy, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.
5. **The system.** WordPress (with WooCommerce), Shopify, Shopware, Wix or Jimdo, otherwise "unbekannt"; the fix steps open on the detected system (signals in `docs/cms-fingerprints.md`).

The report shows the measures against their targets, the three things to fix first marked on a plan of the homepage, a timeline of the first three seconds with the moment the consent banner appears, the list of third-party services for the privacy policy (with a copy button), and the fix steps. A separate page asks three questions to tell whether the German accessibility law (BFSG) applies to a business at all.

## What it does not do

- It is no legal advice and no full audit. Every report ends with "Automatische Schnellprüfung. Keine Rechtsberatung und kein vollständiges Audit." (automatic quick check, no legal advice, no full audit).
- It sees only the homepage and the Impressum: no crawl of the whole site, no clicks, no consent, no forms, no logins. Scripts that wait for a first click are not seen.
- Seven accessibility rules are not a WCAG audit.
- No AI at runtime: findings and their explanations are fixed texts in this repository.
- No accounts, no monitoring, no payments.

## Principles

- **An honest report, without scaremongering.** A finding is a technical fact plus the general risk, never a threat. The report says openly when a law does not apply, for example the BFSG for micro-enterprises that provide services.
- **Unsure means "bitte manuell prüfen"** ("please check by hand"). A field the scanner cannot find, or a check it cannot decide, is "nicht gefunden, bitte manuell prüfen", never "missing" and never a violation.
- **Zero requests to other hosts from our own pages.** The fonts are self-hosted, the bot protection runs on our own Workers. Our scanner on our own live address: 0 third-party services, 5 of 5 security headers, 0 findings (`docs/measurements/c10.md`).
- **No cookies, no analytics.** IP addresses are never stored as they are: the visitor limits use a keyed hash (HMAC-SHA-256) over a random salt that changes every day. Reports and enquiries are deleted after 30 days.

## How it is built

Everything runs on Cloudflare's free tier; the budget is zero.

- **`web/`**: Next.js as a static export (TypeScript, Tailwind CSS v4), served as Workers Static Assets, without server-side rendering.
- **The API Worker** (`worker/wrangler.jsonc`): runs first for every request (the redirect from http:// to https://), the API, the enquiry form, the D1 database and two crons (hourly and daily cleanup). It carries no browser code.
- **The scan Worker** (`worker/wrangler.scanner.jsonc`): only a Durable Object in the EU jurisdiction (SQLite-backed). It accepts a start, keeps the queue and the day's budget of browser time, and runs the checks in its alarm with **Cloudflare Browser Run**: one browser at a time, up to three checks as tabs of it, the Impressum in a second tab, the browser closed as soon as no check runs.
- **D1**, in the EU jurisdiction (created and checked by `docs/deploy.md`, step 3).
- **ALTCHA** (open-source proof of work, MIT licence) protects the start of a check and the enquiry form instead of a third-party captcha, which would load a script from another host. The widget comes from our own assets; challenges are created and verified in our Workers with an HMAC key; a challenge is valid for five minutes, and its solution is accepted once.
- **A CSP from hashes.** The build writes `_headers` with one Content-Security-Policy per page made of the SHA-256 hashes of that page's inline scripts and styles (`'unsafe-hashes'` only for style attributes); no `'unsafe-inline'`, no `'unsafe-eval'`.
- **`scanner/`**: plain TypeScript, shared by the local runner (Playwright) and the scan Worker. Capture and analysis are separate: a capture adapter returns a plain object, and the analyzers are pure functions, tested without a browser.
- **Checks after every deploy** (`docs/deploy.md`, step 8): `npm run smoke` sends plain GET requests (every page with the five headers and exactly one CSP that names every inline script and style, the redirect from http://, the challenge); `npm run smoke:browser` opens every page in Chrome stable (0 CSP violations, 0 errors, 0 requests to other hosts, the scripts of the home page running).

## Numbers

Each with its source in `docs/`.

- **Tests:** 2,031 unit tests in 102 files (`npm test`, no browser, no network; `docs/progress.md`, session P1) and 167 integration tests against local fixture pages (scanner 93, worker 70, web 4; `docs/progress.md`, the last full run in session C11).
- **A blind check without false legal findings** (`docs/measurements/c8.md`): ten of the 30 real test sites that no earlier manual check had used (the rules of the Impressum were tuned on the other 20); two reviewers who saw only the raw page data, never the scanner's result. The scanner's 16 third-party findings on them: all 16 confirmed, **0 false positives**. Impressum fields found: 33, 0 wrong. Links to the Impressum and the privacy policy: 20 of 20. On all 30 sites the Impressum templates missed 3 of the 100 fields present (3.0 %); a missed field shows "bitte manuell prüfen".
- **Accessibility against Lighthouse** (`docs/measurements/c8.md`): on the same ten sites, the same number of elements and the same elements on **70 of 70** pairs of rule and site. Against pa11y's engine (HTML_CodeSniffer) on all 30 sites the counts differ: 349 of the 357 differing elements have a cause reproduced on a test page or read from the engines' code (what each engine tests), 8 are explained only in part.
- **A CSP error found on production, and how it is caught now** (`docs/measurements/c10.md`, `docs/measurements/c10a.md`): after the first deploy, the live home page carried two CSP policies in one header, its own and the one of the catch-all rule of `_headers`. A browser enforces both, so 7 of its 9 inline scripts were blocked, React never started, and the form could not start a check. Local `wrangler dev` sent one policy, and no check opened a browser against Cloudflare. The first checks on the live address found it before the site was announced. The fix: one CSP per page and no header removed in `_headers` (the 404 page gets its CSP from the API Worker). Since then `npm run smoke` counts the policies of every page (exactly one expected) and `npm run smoke:browser` runs every page in Chrome stable. In a lab on Cloudflare both new checks failed on the old build (2 policies on `/`, 7 CSP violations) and passed on the fix (13 of 13 and 11 of 11).

## How it was made

Built with Claude Code, Anthropic's AI coding agent, in sessions of one to two hours against a written brief (`docs/brief.md`, `docs/brief-c.md`) and an approved design reference (`design/`). Product decisions, the approval of the design, the review and acceptance of every session, logins and deploys are the project owner's. What each session did, with its numbers: `docs/progress.md`; the decisions with their dates and reasons: `docs/decisions.md`. The German texts are drafts, proofread by AI and not yet by a native speaker (`docs/content-drafts.md`).

## Run it locally

Needs Node.js 26 (26.13.1 is pinned in `.nvmrc`; `engine-strict` refuses another major version). From the repository root:

```sh
npm ci
npx playwright install --no-shell chromium   # once: the browser of the integration tests and local scans
npm test                                     # unit tests, no browser, no network
npm run typecheck
npm run preview:examples                     # the pages with example data on http://127.0.0.1:3000/ (report: /bericht/beispiel)
npm run dev:local                            # both Workers on plain wrangler dev on http://127.0.0.1:8787/
```

`npm run dev:local` needs no Cloudflare account: a local D1 database, the local browser of wrangler, and three fixture sites to enter in the form (it prints their addresses). Every command of the project is listed in `CLAUDE.md`. Deploying to a Cloudflare account: `docs/deploy.md`.

## Contact

Through the form on the site: https://website-check.devbyfedor-dev.workers.dev/anfrage

## Licence

No open-source licence: all rights reserved by the project owner.
