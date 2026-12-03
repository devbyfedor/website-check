# Progress

## Current state

**26.11.2026:** stages A and B are finished and merged into `main` (B5 part 2 in 8ff4ae9, in session C0); session C0 (full cards, stable integration tests) is merged too. Stage C began with session C1: the measurements on Cloudflare before the launch (`docs/measurements/c1.md`) and the cleanup of the temp folders of the tests, merged into `main`; C2 (the fixes after C1) is merged too. Since C3 stage C runs by its own brief, `docs/brief-c.md` (on `main`); C3 (ALTCHA on the start, the pending state of the form, the visitor limits) is merged into `main` (27.11.2026). C4 (the legal pages as drafts, the owner file, the retention) and C6 ("So prüfen wir", "Für Agenturen", the 404 page) are merged into `main` (cb46a66 on 30.11.2026, 5269464 on 01.12.2026). C5 (the lead form, the API of leads, the Telegram notification, `npm run leads`; the address of the site is `website-check.devbyfedor-dev.workers.dev`) is on the branch `c5-leads`, not merged until Fedor has looked at the form and its states. The paragraph below describes stage A.

After stage A a review found 102 points (Fedor, 23.11.2026: the polishing by the review comes first, then B1). Session fix-a1 fixed the four most serious ones about the honesty of the report, session fix-a2 (24.11.2026) the findings 18 to 24, session fix-a3 (24.11.2026) the findings 5, 6, 7, 14, 15, 16 and 71 to 74 about the Impressum and the legal links, session fix-a4 (24.11.2026) the findings 4 and 8 to 13 about limits and heavy pages with the small findings 25, 51, 54 and 61, session fix-a5 (24.11.2026) the findings 31, 32, 42, 44, 46, 47, 49, 50, 80, 89 to 91, 93 and 100 about privacy, the browser budget and the queue; all five are merged into `main`; the others follow in the sixth and last polishing session. Stage A, sessions A1 to A5 are merged into `main` (A5 in five parts, merged after part 5 on 23.11.2026). A5 runs in three parts on branch `a5-api` (Fedor, 22.11.2026): part 1, the SSRF protection, and part 2, the report schema, D1, the API, the cache and the rate limit, are done and not merged; part 3 builds the queue in the Durable Object, the Impressum tab on Cloudflare, the quick check, the end-to-end check and the merge. A4 added the mandatory information (Impressum and Datenschutz links, the Impressum in a second tab, its fields by templates, the Erklärung zur Barrierefreiheit) and system detection, locally; the Cloudflare adapter gets the second tab in A5. Part 3 was not merged (Worker CPU above 8 ms on 3 of 50 API requests); part 4 (23.11.2026) split the API Worker from the scan Worker and measured again: still not merged, the start of a new scan costs up to 19 ms (section "A5 part 4" below); part 5 (23.11.2026) moved the whole start into the queue object (Fedor's answer (a)): every API request at most 5 ms, merged (section "A5 part 5" below). Before the first push the history of all branches was rewritten twice to remove personal details about the owner (21.11.2026 and 22.11.2026, sections "History cleanup before the first push" and "Second history cleanup" below); commit hashes changed, nothing else. Fedor chose the plan after A2 (21.11.2026): the checks run in a Durable Object in the EU jurisdiction with strategy (a), the Worker only accepts the job and passes it on. A3 added the accessibility checks (pinned axe-core) and the security checks. Session A2 (measurement on Cloudflare) ran on branch `a2-cloudflare` in three parts (Fedor's decisions of 21.11.2026):
- Part 1 (done): the Cloudflare capture adapter in `worker/` with both strategies, and a check on three sites of whether consent tools behave the same with the Cloudflare browser as with the local run (banner, third-party requests before consent, browser location, Worker CPU and wall time).
- Part 2 (done): the capture moves into a Durable Object in the EU jurisdiction; the Worker only checks the token and passes the job on. The scanner recognises blocked pages (a web host's check page such as "Einen Moment bitte") and gives no findings for them. Check on Cloudflare: browser location from the Durable Object, the three sites of part 1 with both strategies, the blocked page recognised as blocked, CPU of the Worker and of the Durable Object.
- Part 3 (done): banner probe fixes, the measurement on 12 sites, `docs/measurements/a2.md` with the plan recommendation, the merge into `main`, and deleting the lab Worker.

Why three parts (Fedor, 21.11.2026): "Cloudflare did not stop any request" in part 1 is no proof. By the Workers limits page the free plan has only an allowance for occasional overruns of the 10 ms CPU limit; with constant overruns requests fail with error 1102. Part 1 measured 13 to 183 ms per page, so a capture in a plain Worker on the free plan does not fit. A Durable Object has 30 seconds of CPU per request by the limits table and is available on the free plan with SQLite storage only; part 2 checks whether the capture fits there before the 12-site measurement is planned on top of it.

## A1: project setup and the first check, locally (20.11.2026)

- Step 1: repository initialised. First commit on `main` contains only `design/` and `docs/brief.md`.
- Step 2: `.gitignore`, `.gitattributes`, `CLAUDE.md`, `docs/progress.md`, `docs/decisions.md`, `docs/backlog.md`.
- Step 3: npm workspaces `scanner/` and `worker/`, TypeScript 6.0.3 strict, Vitest 5.1.1, Node 24.15.0 pinned.
- Step 4: rules data for third-party services: 95 services with 224 host patterns (precedent 1, consent-required 17, usually-consent 14, grey-zone 47, not-flagged 16) and 132 sources in `docs/rules-sources.md`. A research pass with 12 helpers opened every source twice (research plus an independent attempt to refute it); none was rejected, uncertain classes went to grey-zone. Consent tool data: 21 tools with banner selectors.
- Steps 5 to 7: local Playwright capture adapter (Chromium, de-DE, Europe/Berlin, 1440 x 900, normal Chrome user agent, no interaction, network quiet or at most 15 s, banner probe), third-party analyzer, local runner (`npm run scan:local`) and explain tool (`npm run explain`).
- Step 8: 30 test sites in `local/sites.txt` (git-ignored): 12 online shops (4 Shopify, 4 WooCommerce, 4 Shopware), 12 small service businesses (3 craftsmen, 3 restaurants or inns, 3 practices, 3 agencies; 8 on WordPress, 4 on other systems), 6 sites on Wix (3) and Jimdo (3). All 30 are businesses in Bavaria. Research helpers proposed 62 candidates, each with one homepage fetch to confirm the system; a second helper checked each candidate and rejected 8 (a homepage with injected gambling spam, a chain with five stores, a shop that is not independent, a site without a shop, an owner that could not be verified, a hobby offer, an outdated Jimdo copy of another site, a second site on the same Jimdo free domain).
- Change of the test set (Fedor's decision, 20.11.2026): the first run had only 3 Google Fonts findings, the merge condition needs 5 checked findings. Two sites were therefore replaced on purpose by sites of the same group that link a Google Fonts stylesheet: one shop (a reserve candidate from the first research) and one craft business (from a second search: 48 homepages fetched once each, 6 candidates, all confirmed by a second reviewer). The replaced sites were the last ones of their group without any Google Fonts evidence. The mix stays 12 / 12 / 6, all in Bavaria. Because these two sites were chosen for Google Fonts, the share of sites with Google Fonts in this set (5 of 30) is not representative.

### Step 9: local run over the 30 sites

20.11.2026, Chromium 159, from Germany, homepage only, one visit per site (28 sites from the first run, the 2 replacement sites captured later the same day). Aggregated numbers, anonymous labels only.

- Captures: 30 of 30, no failures, no retries.
- Capture time per page: median 5.9 s, max 15.1 s. 22 pages stopped on a quiet network, 8 at the 15 s limit.
- Requests per page: median 74, max 471. Third-party requests per page: median 23, max 308.
- Consent banner seen on 19 of 30 sites, median 1.9 s after the start (shopware 3, generic heuristic 5, shopify 2, borlabs-cookie 2, complianz 2, usercentrics 2, wix 2, cookieyes 1). The manual check found at least 4 visible banners that were missed on the current set: two banners of the Shopify consent app Pandectes, which draws in a shadow root, one Cookie Notice bar lower than the heuristic's minimum height, and one Borlabs box that appeared only after the capture had ended (a Consentmo banner on a replaced site was missed too). Fixes are in `docs/backlog.md`. Banner timing never decides a finding.
- Sites with at least one finding: 11. With hints only: 13. With neither: 6. Sites with a finding that starts before the banner is visible: 6.
- Sites per risk class: precedent 5, consent-required 9, usually-consent 4, grey-zone hints 22, not-flagged 10. Unknown third parties on 17 sites.
- Most frequent services (sites): Google Tag Manager 8, Google Analytics 6, Google Fonts 5, reCAPTCHA 4, Shopify CDN 4, Shopify telemetry 4, Google Ads 3, Jimdo assets 3, Wix media 3, Wix platform 3, CCM19 2, Usercentrics 2, WordPress emoji 2, YouTube (privacy mode) 2.
- Consent signals: on both Usercentrics sites the tool reported no consent at the end of the visit, so it did not consent on its own.

### Step 9: manual check of Google Fonts

Done by hand in the saved captures (`npm run explain`, saved HTML, screenshots) and again by independent reviewers who tried to refute each result (9 reviews). No site was visited again for the check.

- 5 sites have a Google Fonts finding. All 5 are true positives, 0 false positives. In all five the requests were made in the top-level document, got a response, and came from the site itself: form fonts of a newsletter app the shop installed (style element injected at runtime), the custom-fonts link of a Shopify theme, the font list of a newsletter plugin, the font link of a site builder page, and the site's own WebFont configuration. On all five a consent banner was still open in the final screenshot, so no consent had been given.
- Google Fonts loaded inside Google's own embeds are attributed to those embeds and not reported as the site's Google Fonts: on 4 sites only inside YouTube (privacy mode) and reCAPTCHA iframes, and on one of the 5 sites three more requests inside the Google Maps and reCAPTCHA iframes next to the site's own Google Fonts. Checked: 0 wrong attributions.
- One site references Google-hosted emoji images that load only when scrolled into view; the scan never scrolls, so there is no request and no finding (a false negative by design, see backlog).
- Change after the check: an embedded product now owns only requests to its own provider (Google Maps loading Google Fonts). Google Fonts loaded by an app of another provider stay a Google Fonts finding, with the initiator in the evidence. Re-analysis of the saved captures (`npm run scan:local -- --reanalyze`, no new visits) confirmed the numbers.

### Merge condition A1

- `npm test` passes completely: 117 of 117 unit tests. The Playwright integration test (`npm run test:integration`): 10 of 10. `npm run typecheck`: no errors.
- At least 27 of 30 sites give a capture: 30 of 30, no failures.
- 0 false positives in the manual check of 5 sites: 5 Google Fonts findings checked, 0 false positives (plus 5 related cases of Google Fonts inside embeds, 0 wrong attributions).
- `git ls-files local` is empty: yes.

Result: merged into `main` with `git merge --no-ff`.

## A2 part 1: Cloudflare adapter and the consent check on three sites (21.11.2026)

Branch `a2-cloudflare`, not merged (part 2 merges). The session took about 1 hour 10 minutes. Browser time on Cloudflare: 40.6 s (0.68 browser minutes) by Cloudflare's own counter (`usedBrowserTimeSeconds`), the same as the two sessions in the history (31.3 s and 9.3 s, both closed normally). The limit for the step was 3 minutes.

### What was built

- Cloudflare capture adapter in `worker/src/capture/` with the Browser Run binding and `@cloudflare/puppeteer` 2.0.1 (Chrome 152, the same as Browser Run). It returns the same `Capture` as the local adapter (`adapter: cloudflare-browser-run`, new optional field `strategy`).
  - Strategy (a) `cdp-events`: request events through the browser protocol, like the local adapter.
  - Strategy (b) `resource-timing`: its own tab without network events; all requests come from one Resource Timing call in the page; status, headers and redirects of the main document from document interception.
- Same visitor as the local run: `de-DE`, `Europe/Berlin`, 1440 x 900 window and screen, desktop Chrome user agent on Windows with the same client hints and `navigator.platform` `Win32`, focus emulation. The values are shared in `scanner/src/capture/settings.ts`, the protocol commands copied from Playwright in `worker/src/capture/emulation.ts`.
- Lab endpoint `worker/src/lab/` behind a token from `worker/.dev.vars` (open session, trace page, capture, close, limits), driver `npm run lab:cloudflare`, local fixture site, capture comparison, filter for `wrangler tail`.
- Debugged on plain `wrangler dev` with the local Chrome against the fixture site, 0 Cloudflare minutes: strategy (a) gave the same 13 requests as the local adapter; the fixture server got the same `Accept-Language`, client hints and user agent from all three; inside a cross-site iframe all three saw `Europe/Berlin`, `de-DE` and `Win32`; 300 images (more than the browser's buffer of 250) were all captured by both strategies.
- An independent review before the run found 4 important and 4 minor problems; all were fixed before the run (time zone and language missing in out-of-process iframes in strategy a, left-over tabs after a terminated request, a browser budget per script run instead of per step, dev switches, host checks, timeout wording, platform).
- Lab Worker `website-check-lab` deployed to workers.dev (allowed by Fedor for the CPU measurement): only the measurement endpoint, Workers Logs off, no preview URLs, token secret set from `.dev.vars`. It is deleted after part 2.
- `npm test`: 170 of 170. `npm run test:integration`: 10 of 10. `npm run typecheck`: no errors. `git ls-files local` is empty; the token is in no tracked file and nowhere in the git history.

### Result on Cloudflare (Worker and browser both on Cloudflare)

- Where the browser runs: both sessions `loc=NL`, `colo=AMS` (Amsterdam), not Germany. Inside the page the emulation held: Windows user agent, `de-DE`, `Europe/Berlin`, `Win32`, 1440 x 900, focus.
- Sites: three sites with three different consent tools where the local run sees the banner. Each with both strategies, then at once locally.
- One more site, chosen first, does not let the Cloudflare browser in: its web host answers with a bot check page ("Einen Moment bitte …", HTTP 200) and the check did not pass; locally the site loads normally. It was replaced by one of the three sites above in a second, short browser session. Our classifier counted the check page as a captured page (gap, see backlog).
- Banner: seen on Cloudflare in 6 of 6 captures of the three sites, with the same tool as locally. It became visible earlier than locally (0.7 to 1.7 s on Cloudflare, 1.4 to 2.1 s locally). Usercentrics loaded the same German GDPR settings as locally and reported no consent at the end (`allAccepted: false`) on Cloudflare too.
- Third-party requests before consent: the set of third-party hosts is the same as locally in 6 of 6 captures (0 hosts only on Cloudflare, 0 only locally). Strategy (b) has exactly the local number of third-party requests (60, 33, 0). Strategy (a) has more on two sites, checked one by one: one more on one site, three more on the other. All of them are CORS preflight requests (`OPTIONS`) to the same hosts right before requests that the local run has too (a consent API, a telemetry host). Puppeteer reports preflights as their own requests, Playwright does not: a difference of the adapters, not of the sites. The third site has 11 more first-party entries in (a), all `data:` images and one SVG fragment that Playwright does not report.
- Findings: strategy (a) has the same findings as locally on all three sites. Strategy (b) has one finding less on one site (a tag manager request becomes a hint), because the page cannot see the HTTP status of cross-origin resources.
- Completeness (requests by host and path, compared with the local capture made right after): (a) 97.9 %, 99.7 %, 100 %; (b) 97.9 %, 99.0 %, 100 % (Site 10, Site 04, Site 14). Strategy (b) misses requests inside iframes and requests still open at the end.
- Worker CPU time per page (from `wrangler tail`): (a) 93 ms, 183 ms, 34 ms; (b) 21 ms, 20 ms, 13 ms (Site 10, Site 04, Site 14). The blocked check page of the replaced site cost 14 ms and 13 ms. Opening the browser 8 and 5 ms, trace page 28 and 16 ms, closing 3 and 2 ms. No capture stayed within the 10 ms of the free plan, also not strategy (b), but Cloudflare did not stop any request (every outcome `ok`, no `exceededCpu`). Even the blocked page with 2 requests costs 13 ms in (b), so most of (b) is a fixed cost of connecting and preparing the tab.
- Worker wall time per page: (a) 3.4 s, 6.8 s, 3.8 s; (b) 4.5 s, 8.3 s, 4.3 s. Network events handled by the Worker in (a): 429, 918, 249; in (b) 2 to 4 events plus 11 to 26 in-page polls.
- Other: one of the three sites had 5 findings in the A1 run on 20.11.2026; on 21.11.2026 it has none, locally and on Cloudflare alike. The other sites match their A1 captures and the integration test passes, so the site itself changed. It was one of the 5 checked Google Fonts sites of A1.

Answer to the main question of part 1: on the three sites that let it in, the Cloudflare browser saw the same banners and the same third-party hosts before consent as the local run from Germany, although it runs in the Netherlands. No site showed trackers that run only for the Cloudflare browser. One of four sites blocks the Cloudflare browser entirely.

## A2 part 2: capture in a Durable Object, blocked pages (21.11.2026)

Branch `a2-cloudflare`, not merged (part 3 merges).

### What the documentation says (checked 21.11.2026, every statement re-checked by a second reader: 138 of 138 confirmed)

- Cloudflare's guide "Deploy a Browser Run Worker with Durable Objects" (developers.cloudflare.com/browser-run/how-to/browser-run-with-do/): the Durable Object launches the browser with `puppeteer.launch`, keeps it in memory between requests, reuses it while it is connected, closes it with an alarm after 60 s without use; SQLite class through `new_sqlite_classes`; the Worker passes the request to one object with `fetch`.
- Durable Objects on the free plan: SQLite storage only; "CPU per request: 30 seconds (default)", reset by every incoming HTTP request; no wall-time limit while the caller is connected; 100,000 requests and 13,000 GB-s per day (durable-objects/platform/limits/ and /pricing/). The same limits page also says "Workers limits also apply", and the Workers free plan has 10 ms, so the docs do not settle the free CPU limit of a Durable Object; the experiment below does.
- Workers limits page: "Each isolate has some built-in flexibility to allow for cases where your Worker infrequently runs over the configured limit. If your Worker starts hitting the limit consistently, its execution will be terminated", with error 1102 and the outcome `exceededCpu`.
- Jurisdiction `eu` (durable-objects/reference/data-location/): the object "only runs and stores data" in the EU; created with `namespace.jurisdiction("eu")`; no plan restriction is documented. It says nothing about where a browser started from such an object runs; the Browser Run FAQ says only "close to the incoming request".
- Quick Actions (browser-run/quick-actions/ and the API reference of every endpoint): none returns the requests the page made (no request list, no HAR, no status or timing of subresources; the only request options block or allow requests). Several endpoints (`/content`, `/snapshot`, `/links`, …) return the status and headers of the main document in `meta`. So Quick Actions cannot capture third-party requests; as Fedor decided, they are not measured (plan B is out for the capture).

### Step 1: CPU in the Durable Object without a browser

The lab Worker (redeployed) passes `/lab/cpu` to the Durable Object `LabBrowser` in the EU jurisdiction, which runs a fixed number of xorshift steps (the clocks stand still during computation, so the load is a number of steps). CPU and wall time from `wrangler tail`:

- 1.1 billion steps: Durable Object CPU 4,964 ms, wall 5,162 ms, outcome `ok` (1.6 s on the laptop: Cloudflare ran this loop about 3 times slower).
- 330 million steps, three times in a row: CPU 1,485 ms, 1,494 ms and 596 ms, outcome `ok` each time.
- The Worker in front of it: CPU 0 to 1 ms on all six requests. Outcome `ok` on the first two; `canceled` on the three requests of the loop, although the client got the full answer (HTTP 200, the right checksum). `canceled` is not a CPU stop (that is `exceededCpu`); the driver process exits right after reading the answer, which may close the connection before the Worker's event ends (a guess, checked again in step 4).

Result: a Durable Object on the free plan ran 1.5 s and 5 s of CPU in one request without being stopped, 150 to 500 times the 10 ms of a Worker.

### Step 2: capture inside the Durable Object

- `worker/src/lab/`: the Worker (`createLabGate`) checks the token and passes the request on unchanged in URL and body, without the authorization header, to the Durable Object `LabBrowser` in `LAB_BROWSER.jurisdiction("eu")`; the answer goes back unparsed. The object (`createLabRoutes`) runs the same routes as in part 1 (limits, session, trace, capture, close) plus `/lab/cpu`. As in Cloudflare's guide it keeps the browser in memory and reuses it while it is connected; an alarm closes a browser that got no job for 30 s, the browser's own idle timeout is 10 s. Local `wrangler dev` has no jurisdictions, so only there (dev switch and loopback address) the plain namespace is used.
- Both strategies unchanged, same `Capture` format. Strategy (a) now sends a harmless command every 3 s while it waits, so the kept browser is not closed as idle on a page that runs to the 15 s limit.
- Debugged on plain `wrangler dev` with the local Chrome against the fixture site, 0 Cloudflare minutes: the same requests as in part 1 (strategy a 13 of 13, strategy b 9 of 13, 300 of 300 images in both), the same language, time zone and platform in a cross-site iframe.

### Step 3: blocked pages

- `scanner/src/capture/failure.ts`: a check page of a web host with HTTP 200 (or 503) is `blocked` (rule and reason in `docs/decisions.md`): almost empty page and either a whole "please wait" title or a sentence that the request or the browser is being checked. Both adapters pass title, text, links and the number of requests.
- `scanner/src/analyzers/capture.ts`: `analyzeCapture` is the one entry point of the analysis; a blocked or failed capture gives its state and no analysis, so no findings. Saved captures are decided again (`recheckCapture`); the local runner, the comparison and `explain` use it.
- Tests on synthetic samples only (no real names): 9 check pages recognised, 11 normal pages kept, among them a homepage with a "Bitte warten" phrase, a thank-you page, a Kfz page titled "Sicherheitsprüfung & HU …" and a redirect page; a blocked capture with a tracker request gives no findings, the same requests on a normal page give the finding.
- On all 72 saved captures (A1 and A2), no site visited: exactly the 2 Cloudflare captures of the blocked site from part 1 change to `blocked`, the other 70 stay as they were.
- An independent review of steps 2 and 3 before the run found 2 important and 6 minor problems; all were fixed before the run (the title rule was too broad, no browser cap per run, idle closing in strategy a, labels without the run, titles on the console, `explain` and old result files).

### Step 4: check on Cloudflare (one browser session, 21.11.2026, 13:17 to 13:18)

- Browser session: 32.9 s by Cloudflare's history (open to close, `NormalClosure`), one session for the trace page and 8 pages; every page reused the kept browser (no reconnect, no left-over tab). The limit for the step was 2 minutes.
- Where things run: the Durable Object reports the jurisdiction `eu` and `colo=MXP` (Milan) for its own request to the trace page (its `loc` shows `DE`; what `loc` means for a request made by an object is not documented). The browser it started: `loc=IT`, `colo=MXP`. Part 1 (browser started from a plain Worker) had `loc=NL`, `colo=AMS`. So the browser runs in the EU, but not in Germany, and the place can change between sessions. Inside the page the emulation held: Windows user agent, `de-DE`, `Europe/Berlin`, `Win32`, 1440 x 900, focus.
- The three sites of part 1, both strategies, compared with the part 1 capture of the same site and strategy: the set of third-party hosts is the same in 6 of 6 (0 only now, 0 only then), the findings are the same in 6 of 6, the banner is the same tool in 6 of 6. Request counts: exactly as in part 1 on two of the sites, 297 and 299 instead of 301 and 306 on the third (dynamic requests, same hosts).
- The blocked site of part 1 was not blocked this time: from Milan its web host let the browser in, and both strategies captured the real homepage (90 and 108 requests). The scanner therefore correctly treated both captures as normal pages. Recognition of the check page was shown on the two saved captures of part 1 (both `blocked`, no findings). Compared with the local capture made right after: strategy (a) has the same third-party hosts and the same 2 findings; strategy (b) shows both only as hints (the known hidden status) and has 3 hosts more and 1 less, among them `www.google.it`: Google chose the Italian domain for the browser in Italy.
- CPU and wall time from `wrangler tail`, outcome `ok` on all 28 events (14 of the Worker, 14 of the Durable Object, including one small CPU request that checked the log stream):
  - Worker: 0 ms CPU on every request (trace, 8 pages, open, close, limits).
  - Durable Object per page: strategy (b) 17, 12, 17, 10 ms CPU, wall 3.6, 4.1, 5.7, 4.0 s; strategy (a) 93, 65, 204, 45 ms CPU, wall 2.7, 3.1, 5.6, 3.4 s (Site 10, Site 06, Site 04, Site 14). Trace page 19 ms, opening the browser 8 ms, closing 1 ms.
  - The Durable Object was never stopped; its largest page (204 ms) is below 1 % of the 30 s per request.
- Worker outcome `canceled` from step 1 did not appear: this time one driver process sent all requests over one connection, which fits the guess that the short-lived driver process closed the connection early.

### Merge condition of part 2 (no merge in this part)

- `npm test` passes completely: 208 of 208 unit tests. `npm run test:integration`: 10 of 10. `npm run typecheck`: no errors.
- CPU of the Worker on every request at most 8 ms: yes, 0 ms on all 14 Worker events of the run (and 0 to 1 ms in step 1).
- The Durable Object never stopped: yes, outcome `ok` on all 14 object events of the run and all 5 of step 1.
- At most 2 browser minutes for step 4: 32.9 s. Browser time of the day: 73.5 s of 600 (part 1 40.6 s plus 32.9 s); Cloudflare's `usedBrowserTimeSeconds` lags and still showed 40.6 s right after the close.
- Blocked page recognised as blocked: not possible live, because the site did not block the browser this time; recognised on the 2 saved check pages of part 1.
- `git ls-files local` is empty; no token in any tracked file.

Session time: about 45 minutes (12:37 to 13:22). Browser minutes in this session: 0.55 (32.9 s), all in step 4; steps 1 to 3 used none.

## A2 part 3: banners, 12 sites through the Durable Object, report, merge (21.11.2026)

Fedor's changes to the plan of part 3 (21.11.2026, before the start):
- Strategy (b) is not measured on the 12 sites: it lost findings twice (one finding on one site in part 1, two findings on another site in part 2 became hints), and its CPU saving is not needed inside a Durable Object. The report uses its numbers from parts 1 and 2.
- Google's domains of different countries (for example `google.it` and `google.de`) belong to one service in the scanner: the Cloudflare browser runs sometimes in the Netherlands, sometimes in Italy.
- The A2 report says how many full checks per day the free plan allows and which limit runs out first.
- Answers before the start: (1) yes, the capture stays in the Durable Object with 30 s CPU per request on the free plan (three confirmations, see `docs/decisions.md`); (2) the site that blocked the browser in part 1 is one of the 12 sites, once in the common run, not repeated.

### Step 1: banners (about 15 minutes, 13:45 to 14:00; limit 45)

- Why banners were missed (saved screenshots of A1 plus one debug visit of five homepages, no interaction): two Shopify consent dialogs (Pandectes) and one top bar of a site builder's consent banner are drawn inside an open shadow root whose host element has no size, so the probe saw only an empty host; a Cookie Notice bar (70 px, classes `cn-bottom bootstrap`) sat below the lowest probe point and did not match the narrow selector. The Borlabs box of A1 loads lazily and appeared after the capture had ended.
- Fix in `scanner/src/consent/probe-script.ts` (shared by both adapters): the heuristic follows a hit into open shadow roots and back out through the host, reads `aria-label`, checks two more points 3 % from the top and bottom edge, and accepts bars from 36 px; a bar lower than 100 px must mention cookies or consent outside its links and buttons. Cookie Notice is found by `#cookie-notice`.
- Tests: five fixture pages in the Playwright integration test (shadow dialog, shadow top bar, 40 px bottom bar, Cookie Notice bar, and a page of look-alikes under the probe points: header and footer bar with a cookie link, a small settings box, a reopener with an aria-label, a newsletter popup, a hidden bar). With the old probe the five tests fail, with the new one they pass; without the rule for low bars the look-alike test fails.
- Check on the 30 sites: a new local run (homepages only, into `local/a2/banner-run/`, the A1 captures stay as they were), then six independent reviewers looked at the 30 new screenshots without knowing the scanner's result. A banner is visible on 23 screenshots and the probe recognised 23 of 23 (before: 19 detected); no banner is visible on 7 and the probe reported none (false banners: 0). Reasons for the 7: two sites show only a small button to reopen the cookie settings, one page showed only a loading spinner when the network went quiet, one consent tool was in the page but did not show its box within the capture, three sites have no banner.
- After the review fixes (low bars), all 8 banners found by the generic heuristic on the 30 sites are higher than 200 px, so the new rule does not change the check.

### Step 2: Google country domains

- `scanner/data/google-domains.json`: Google's 186 country search domains (https://www.google.com/supported_domains). Matching and the grouping of unknown hosts map a host on any of them to the same host on google.com; the rules data names only google.com. The comparison of captures uses the same mapping.
- Re-analysis of the saved captures without visiting any site: 0 of 30 sites change in the A1 set (which has requests to `www.google.de`) and 0 of 30 in the new local set.

### Step 3: the measurement on Cloudflare (14:17 to 14:21)

- Lab Worker redeployed with the new probe (allowed by the session message). An independent review of steps 1 and 2 before the run found 5 real problems (2 important in the capture comparison: a real POST taken for a CORS preflight, `data:` URLs counted as missing locally; 3 minor: footer bars with a cookie link, a look-alike test that did not test what it said, `explain` without the Google mapping); all were fixed before the run.
- Session 1: trace page and 12 sites (Site 10, 23, 06, 04, 14, 13, 03, 11, 19, 26, 28, 30), strategy (a), through the Durable Object. The 12 are 5 shops, 4 service businesses and 3 site builders. 57.5 s of browser time. Browser `loc=IT`, `colo=MXP`; object jurisdiction `eu`.
- No page ran to the 15 s limit on Cloudflare, so session 2 captured two more pages (18.4 s): one stopped at 15,031 ms, the browser lived to the end, the next page reported `reconnected: false`, the session closed normally.
- Right after each session the same sites were captured locally.
- Per site numbers and the plan comparison: `docs/measurements/a2.md`. In short: Worker CPU 0 to 1 ms; Durable Object CPU per page median 43 ms, max 334 ms; object wall median 3.5 s, max 11.6 s (15.3 s on the 15 s page); 48 of 48 events `ok`; one site blocked by its own Cloudflare protection (no findings); banner the same as locally on 11 of 11 sites that let the browser in; completeness median 99.0 %, minimum 91.7 %, without 17 CORS preflights and 56 `data:`/`blob:` URLs; findings the same on 10 of 11.
- One site has one finding more on Cloudflare: the analytics tag sent Google signals requests (`stats.g.doubleclick.net`, `www.google.it/ads/ga-audiences`) to the browser in Italy (2 of 3 Cloudflare captures), never in 5 local captures from Germany. The requests are real, but depend on the country of the browser.
- Browser time: 75.8 s for the step (limit 3 minutes); 149.4 s of the day's 600 s (parts 1 and 2 used 73.5 s).

### Step 4: report

- `docs/measurements/a2.md`: per-site numbers, plans A, B, C and the Durable Object compared, recommendation, capacity of the free plan (first limit: Browser Run's 10 minutes per day, about 60 full checks of homepage and Impressum per day at the measured mean, 79 at the median, 19 in the worst case), paid options only as a note.

### Merge condition of A2

- `npm test` passes completely: 221 of 221 unit tests. Also `npm run test:integration` 15 of 15 and `npm run typecheck` without errors.
- No secrets in git: the lab token is in no tracked file, in no commit of any branch and in no commit message (checked with the value from `worker/.dev.vars`, not printed).
- No addresses or names of the test sites in git: none of the 32 domains of `local/sites.txt` and `local/sites-v1.txt`, and none of their names without the ending, in the tracked files, in any commit or in any commit message. `git ls-files local` is empty.

Result: merged into `main` with `git merge --no-ff` (merge commit 56a9455; it was 0dca8ef before the history cleanup of 21.11.2026 and cc34dbc before the second one of 22.11.2026); this record follows in a second merge.

### Step 5: lab Worker deleted

- `npx wrangler delete -c worker/wrangler.lab.jsonc`: "Successfully deleted website-check-lab" (with a warning that wrangler could not check for Container applications, which the lab never used).
- Check: the workers.dev address answers HTTP 404 with Cloudflare error 1042 (no Worker there), and the API answers "This Worker does not exist on your account" (code 10007). `LAB_TOKEN` is removed from the local `worker/.dev.vars`.

Session time: about 45 minutes (13:45 to about 14:30). Browser time in this session: 75.8 s (1.3 browser minutes), all in step 3; steps 1, 2 and 4 used none. Browser time of the day: 149.4 s of 600.

## A3: accessibility and security checks (21.11.2026)

Branch `a3-a11y-security`. Session time: about 1 hour 15 minutes (14:35 to about 15:50). Browser time on Cloudflare: 52.6 s (0.88 browser minutes), all in step 6; browser time of the day 202 s of 600 (A2 used 149.4 s).

Fedor's answers before the start (in `docs/decisions.md`): the plan is the Durable Object in the EU jurisdiction with strategy (a), which changes the architecture section of the brief (noted there); findings that depend on the country of the visit stay findings, the country is stored with every capture and named in the report (the field in the report schema is a backlog item for A5); the lab Worker may be deployed again for the Cloudflare check.

### What was built

- Step 2, axe-core: `axe-core` 4.14.1 pinned in `scanner/` and `worker/` (`@axe-core/playwright` 4.14.0 with the same axe-core for the reference). `scanner/src/a11y/`: the seven rules (`color-contrast`, `image-alt`, `label`, `link-name`, `button-name`, `html-has-lang`, `html-lang-valid`) on the top-level document, `iframes: false`, `preload: false`; a reporter in the page groups with axe's own `aggregateResult` and returns counts per rule (violations, incomplete, passes) and at most 5 examples (selector path, HTML up to 200 characters, contrast values), the lowest contrast and the frames of the page. Both adapters inject the same source after the page snapshot, only on a captured page, within the 20 s hard limit (at most 8 s); the Worker bundles `axe.min.js` as a text module. Analyzer `analyzeAccessibility`: the six error types of the brief, "bitte manuell prüfen" for undecided elements (also next to violations), "nicht geprüft" when axe did not run, a rule threw, or the content sits in frames.
- Step 3, security without a browser: `scanner/src/security/http-probe.ts` checks the redirect from http:// to https:// with `fetch` and manual redirects (at most 5, 10 s, ports 80 and 443, the Durable Object's host check on every hop), in parallel with the page load; HTTPS and the five headers come from the main document the browser loaded. Analyzer `analyzeSecurity` with the header rules of the standards (HSTS only on HTTPS, CSP and referrer by meta tag count, Permissions-Policy parsed as a structured field, report-only and Feature-Policy apart, "bitte manuell prüfen" when the meta tags are unknown).
- Step 4, fixture pages: 15 pages in `scanner/fixtures/a11y/` (a page with errors and one without for every rule, plus a mixed homepage with an open shadow root and a hidden menu), expected counts in `expected.json`, written by a helper and confirmed by an independent helper with plain `axe.run`. 36 German draft texts in `docs/content-drafts.md`, every one "Status: Entwurf"; an independent review found 22 problems, all fixed.
- Step 5, local run of 30 sites and the comparison with a standard axe-core run on 5 sites (`npm run scan:local -- --axe-reference ...`): numbers in `docs/measurements/a3.md`.
- Step 6, Cloudflare: the lab Worker deployed again, 5 sites through the Durable Object with all checks, then deleted.
- An independent review before the Cloudflare run (3 reviewers, every finding checked by a skeptic) confirmed 6 problems (11 rejected); all 6 were fixed before the run (undecided elements next to violations, frameset pages, rule errors inside axe, Permissions-Policy parsing, unknown meta tags, addresses in error texts of the summary).

### Numbers

- Local run of the 30 sites: 30 of 30 captured, axe `ok` on 30 of 30, time for axe per page median 0.19 s, max 0.47 s. Violations on 25 of 30 pages; text contrast on 22 sites (191 elements), empty links on 11 (66), images without alternative text on 2 (28), empty buttons on 2 (7), form fields without labels on 1 (8), page language on 1 (1). HTTPS and the redirect from http to https on 30 of 30. Headers present: HSTS 20, CSP 7, X-Content-Type-Options 14, Referrer-Policy 5, Permissions-Policy 0 of 30; per site median 1 of 5.
- Comparison with the standard run on 5 sites (Site 03, 06, 10, 14, 26). The five sites have five different systems. In the first run 4 of 5 the same; on one site, a page still loading at the 15 s limit, one image appeared between our run and the standard run (our second run gave the standard count). After the change to a comparison on a stable page (ours, standard, ours again, until our two runs agree), a new visit of the 5 homepages: 5 of 5 sites the same on every rule (35 of 35 rule results, 73 violations), also the first five selectors; incomplete counts the same on 4 of 5 (one site: 56 and 57, carousel; not part of the condition).
- Cloudflare: browser in Vienna (`loc=AT`), object in the EU jurisdiction. Worker CPU 0 ms on every page request (1 ms on one limits request). Durable Object CPU per page 61 to 458 ms. 20 of 20 events `ok`. axe adds 0.68 to 1.65 s of browser time per page, mean 1.05 s. Session 52.6 s. Capacity of the free plan with axe on the homepage: about 54 full checks per day at the mean (A2: 60), 71 at the median, 16 in the worst case.

### Merge condition of A3

- `npm test` passes completely, with the fixture pages: 282 of 282 unit tests (among them the check of the fixture manifest); the fixture pages in Chromium (`npm run test:integration`): 37 of 37, all 15 pages equal to `expected.json` and to the standard run; `npm run typecheck`: no errors.
- On 5 sites the number of violations per rule equals the standard run exactly: yes, 5 of 5 sites, 35 of 35 rule results (second comparison on a stable page; the first comparison had 4 of 5, with the cause shown above).
- On Cloudflare the Worker's CPU at most 8 ms on every request: yes, at most 1 ms. The Durable Object never cut off: yes, 10 of 10 object events `ok`. At most 1.5 browser minutes for the whole step: 52.6 s.
- No token, addresses or names of the sites in git: the lab token is in no tracked file, no commit of any branch and no commit message (checked with the value, not printed); none of the 32 domains of `local/sites.txt` and `local/sites-v1.txt`, nor their names without the ending, in the tracked files, any commit or any commit message; `git ls-files local` is empty.

Result: every point holds; merged into `main` with `git merge --no-ff`.

### Lab Worker deleted

- `npx wrangler delete -c worker/wrangler.lab.jsonc`: "Successfully deleted website-check-lab". Check: its workers.dev address answers HTTP 404 with error 1042, the API answers "This Worker does not exist on your account" (code 10007). `LAB_TOKEN` is removed from the local `worker/.dev.vars`.

## History cleanup before the first push (21.11.2026)

Branch `history-cleanup`. A short service session at Fedor's request, no new functions: the repository becomes public, so personal details about the owner had to leave every file and every commit before the first push. Session time: about 20 minutes (17:28 to about 17:50). No browser, no site visited.

- Backup first: `git bundle` with HEAD and all four branches in `local/backup/` (git-ignored). `git bundle verify`: complete history; a clone of the bundle has 47 commits and 4 merges, `git fsck --full` without errors. The map of old to new commit hashes lies next to it.
- Search: all 287 file versions of all commits and all 47 commit messages, in English, German and Russian. A keyword search, then 8 independent readers read all 10,392 unique text lines of the history, and a ninth checked the raw files for what they missed. Result: 6 wordings in 5 files, in 31 file versions; none in commit messages, file names or code.
- Rewrite: `git filter-repo` 2.47.0 (in a temporary Python environment outside the repository) with literal text replacements of these lines only. First on a clone of the bundle, then the same command on the repository: both gave the same commit hashes.

Checks:
- Search after the rewrite: 0 places in the 47 commits of all branches, 0 in the commit messages, 0 in the working copy.
- 47 commits and 4 merges before, 47 and 4 after. Every commit compared with its old version: author, committer, e-mail addresses, dates with time zone, message and parents are the same, and every file equals the old file with only the replacements applied: 0 differences.
- The last commit of `main` differs from the old one by 7 lines in 5 files, exactly the replaced lines.
- `npm test`: 282 of 282 tests. `npm run typecheck`: no errors.
- No branch, tag, stash or other reference leads to the old history: the 4 branches are on the new history; no tags, no stash, no replace refs; reflogs empty; `ORIG_HEAD` removed. Of the 47 old commits 0 are still in the repository, of the 31 old file versions with the details 0. The old history exists only in the bundle in `local/backup/`.

Normal commits after the rewrite: the brief says that the agent works in the Code mode of the Claude app, not in VS Code; `docs/decisions.md` records the rewrite; the hash of the A2 merge commit above is updated to the new history (no other commit hash is named in the repository).

Result: every check holds; merged into `main` with `git merge --no-ff`.

## Second history cleanup before the first push (22.11.2026)

Branch `history-cleanup-2`. A second short service session at Fedor's request, no new functions, A4 not started. Fedor's answers: the reason behind the report format leaves the brief and `CLAUDE.md` while the rule itself stays; the whole history is searched again for personal details about the owner; project rules stay (zero budget, Windows, the laptop's specs). Session time: about 30 minutes (13:50 to about 14:20). No browser, no site visited.

- Backup first: a second `git bundle` with HEAD and all five branches in `local/backup/`, next to the first one (git-ignored). `git bundle verify`: complete history; a clone of the bundle has 51 commits and 5 merges, `git fsck --full` without errors. Both bundles stay until Fedor has checked `main` on GitHub. The map of old to new commit hashes of this rewrite lies next to them.
- Search: all 290 file versions of all 51 commits and all 51 commit messages, in English, German and Russian. A keyword search, then 6 independent readers read all 10,687 unique text lines of the history (2,043 of prose and commit messages, 8,644 of code, data and HTML); the lock file and Google's domain list (1,435 generated lines) by keyword search only. Result: 4 wordings in 3 files (`CLAUDE.md`, `docs/brief.md`, `docs/decisions.md`), in 23 file versions; none in commit messages, file names or code. Places that are project rules and not personal details stay.
- Rewrite: `git filter-repo` 2.47.0 (in a temporary Python environment outside the repository) with literal text replacements of these lines only; every rule stays, only the personal part of the line changes. First on a clone of the new bundle, then the same command on the repository: both gave the same commit hashes.

Checks:
- Search after the rewrite: 0 places in the 51 commits of all branches, 0 in the commit messages, 0 in file names, 0 in the working copy.
- 51 commits and 5 merges before, 51 and 5 after. Every commit compared with its old version: author, committer, e-mail addresses, dates with time zone, message and parents are the same, and every file equals the old file with only the replacements applied: 0 differences (32 changed lines in 23 file versions).
- The last commit of `main` differs from the old one by 6 lines in 3 files, exactly the replaced lines.
- `npm test`: 282 of 282 tests. `npm run typecheck`: no errors. `git fsck --full`: no errors.
- No branch, tag, stash or other reference leads to the old history: the 5 branches are on the new history; no tags, no stash, no replace refs; reflogs empty. Of the 51 old commits 0 are still in the repository, of the 23 old file versions with the details 0. During the search the old `main` of the first bundle was fetched into the repository once for a comparison (a temporary ref, deleted at once); the rewrite's cleanup removed those objects too: of its 47 commits and 31 file versions with details 0 are in the repository, and the left-over `FETCH_HEAD` was removed. The old history exists only in the two bundles in `local/backup/`.

Normal commits after the rewrite: `docs/decisions.md` records the second rewrite; the hash of the A2 merge commit above is updated to the new history (no other commit hash is named in the repository).

Result: every check holds; merged into `main` with `git merge --no-ff`.

## A4: mandatory information and system detection (22.11.2026)

Branch `a4-impressum`. Session time: about 1 hour 30 minutes (14:24 to about 15:55). No Cloudflare, no deploy, nothing pushed. Local browser only: one run of the 30 sites (15:01 to 15:07), then only re-analysis of the saved captures.

Fedor's answers before the start (in `docs/decisions.md`): axe on the homepage only; the comparison with axe on an unchanged page is the right method; the design's "Soll nach Gesetz und Richtlinie" stays (checked again with the German texts in stage C, `docs/backlog.md`); the sentence about the native speaker stays; "postal address" stays.

### What was done

- Step 1: the two history backups and the hash maps are deleted from `local/backup/` (two bundles, four commit and ref maps, two lists of the old commits and messages; the folder is gone). `main` equals `origin/main` (cd6687b).
- Step 2: branch `a4-impressum` from `main`.
- Step 3, links: the page snapshot marks footer links and keeps legal links beyond the 1,500-link cap; `scanner/src/legal/links.ts` finds the Impressum, Datenschutz and Erklärung zur Barrierefreiheit links by German and English texts (exact text first, then footer, then document order; by address only as a whole path word for a link without text). No address is ever guessed: without a link the state is `no-link`, "nicht gefunden, bitte manuell prüfen".
- Step 4, second tab: the local adapter opens the Impressum in a second tab of the same browser context after the homepage (`captureImpressumTab`), waits for DOMContentLoaded and then only until the text is stable, reads text and links, closes the tab; no axe. Shared settings and the wait rule are in the core (`scanner/src/legal/impressum-capture.ts`) for the Cloudflare adapter in A5.
- Step 5, templates (`scanner/src/legal/fields.ts`): postal address, e-mail (plain, mailto, "[at]", "(at)", "{at}", "[ät]", " at ", "[dot]", "(dot)", " dot ", "[punkt]", Cloudflare protection), Handelsregister (HRA/HRB, number, court), USt-IdNr (DE plus 9 digits). Each field is found with its exact quote or "nicht gefunden, bitte manuell prüfen"; third-party blocks are skipped. Analyzer `analyzeLegal` with the states of the Impressum.
- Step 6, system detection: `scanner/src/platform/fingerprints.ts` and `analyzePlatform`; 80 signals (65 strong, 15 weak) of WordPress, WooCommerce, Shopify, Shopware 5 and 6, Wix and Jimdo, each documented with its source in `docs/cms-fingerprints.md` (research by three helpers, every source opened again by a skeptical reviewer: 95 of 96 claims confirmed, the one not confirmed is not used, three made weak on the reviewers' advice).
- Step 7, fixtures: 37 synthetic Impressum pages and 22 homepages with invented firms and `.example` domains (`scanner/fixtures/impressum/`, `scanner/fixtures/legal-links/`), written by one helper and confirmed by a second who extracted every field without seeing the expected values (0 differences); Chromium snapshots for `npm test`, compared again in the integration test.
- Step 8: local run of the 30 sites, manual check on two samples of ten (independent reviewers who saw only the saved data, never the scanner's result, and a judge for every difference), and an independent code review from three angles. Details and numbers: `docs/measurements/a4.md`.
- Fixes during the session, each with a test on invented text: four from the first local run (a court address and a course venue taken for the operator's address, two operator addresses missed), one from the second sample (an agency's service page "Digitale Barrierefreiheit" taken for an accessibility statement: a link that names only the topic is now "bitte manuell prüfen"), and 16 from the code review (among them mailto links of agencies, social handles as e-mails, chamber blocks, years as house numbers, article titles as Impressum links, one-page sites, exponential backtracking of the town pattern). After every fix the 30 saved captures were analysed again without visits.

### Numbers

- Local run, 30 sites: 30 of 30 captured. Impressum link 30 of 30 (footer 26), Datenschutz 30 of 30; Erklärung zur Barrierefreiheit found 1, plus 2 links that name only the topic (manual check). Second tab opened 30 times.
- Browser time the Impressum adds (local, tab open to close): median 1.2 s, mean 1.3 s, max 4.3 s; all 30 stopped on stable text. Estimate for the free plan with A3's homepage numbers: about 78 full checks per day instead of 54 (to be measured on Cloudflare in A5).
- Fields found (of 30 Impressum texts): address 29, e-mail 30, Handelsregister 13, USt-IdNr 25; 97 of 97 quotes are exact parts of the page text or link addresses.
- System on the 30 sites: WordPress 12 (WooCommerce 4), Shopify 4, Shopware 4, Wix 3, Jimdo 3, unbekannt 4: the mix noted when the sites were chosen.
- Fields the scanner did not find although they are on the page (for the Claude API question of stage D): 2 of 66 on the 20 checked Impressum pages (3 %), both Handelsregister entries (one without "HRA"/"HRB", one under a heading that names an authority); none was shown only as an image. On the first sample before the fixes: 4 of 33.

### Merge condition of A4

- `npm test` passes completely, with the synthetic Impressum pages: 403 of 403 unit tests (37 Impressum and 22 link fixture pages, the manifest and snapshot checks among them). Also `npm run test:integration` 43 of 43 (the second tab in Chromium, the fixture snapshots) and `npm run typecheck` without errors.
- On 10 sites every found field checked by hand, 0 wrong: yes. First sample (Site 02, 05, 08, 11, 14, 17, 20, 23, 26, 29, picked by rule before the run): 31 Impressum fields found, 0 wrong (30 the same as the reviewer, 1 the same address in the form of another line of the page, judged right); 20 links found, 0 wrong. The first pass before the fixes had 1 wrong field (a court address) on this sample. Second sample with the final scanner (Site 01 … 28): 33 fields found, 0 wrong; 20 links, 0 wrong.
- System right on 10 of 10: yes, 10 of 10 on the first sample, also 10 of 10 on the second.
- No addresses, site names or data of real Impressum pages in git: 0 hits for 171 search strings (the 32 domains and names of `local/sites.txt` and `local/sites-v1.txt`, the 97 found values of the 30 sites and the reviewers' values) in the 256 tracked files, in the added lines of every commit of the branch and in their messages (checked again right before the merge). `git ls-files local` is empty.

Result: every point holds; merged into `main` with `git merge --no-ff`.

## A5 part 1: SSRF protection (22.11.2026)

Branch `a5-api` from `main`, not merged (part 3 merges). Session time: about 1 hour (23:06 to about 00:05). No Cloudflare, no deploy, nothing pushed, no browser minutes. No test site was visited: the only contact with the 30 sites was name resolution.

Fedor's answers to the A4 questions are in `docs/decisions.md` (owner decisions of 22.11.2026), the two texts as drafts in `docs/content-drafts.md` (`legal-impressum-no-link`, `legal-accessibility-statement-uncertain`).

### What was built

- `scanner/src/security/address.ts`: IPv4 in every notation the URL standard accepts (decimal, octal, hex, shortened, trailing dot), IPv6 with `::` and an IPv4 tail, the non-public ranges of the IANA registries for IPv4 and IPv6, every IPv6 form with an IPv4 inside refused, special-use and single-label host names.
- `scanner/src/security/ssrf.ts`: the URL guard (http or https, ports 80 and 443, no user name or password, the host or every A and AAAA record public, names resolved once per scan) and `safeFetch` (each redirect checked before it is requested, at most 5, one 10 s limit for DNS, hops and body, at most 2 MB, only `Accept`, `Accept-Language` and the user agent sent). Name resolution: the operating system's resolver on the laptop (`scanner/src/local/node-resolver.ts`), DNS over HTTPS in the Worker (`scanner/src/security/doh.ts`).
- `scanner/src/security/navigation-guard.ts`, shared by both adapters: the browser protocol pauses every document request of the main frame before it is sent and lets it go only after the guard accepted it, so the first address, every HTTP redirect, meta refresh and script navigations are checked inside the browser; the sixth redirect or navigation is refused.
- Local Playwright adapter: the address is checked before a browser context opens; the guard sits on the homepage and on the Impressum tab; the http redirect check uses the same guard. Cloudflare adapter: the same for strategy (a) and strategy (b). A refused capture has the new failure reason `not-allowed` and no findings.
- After an independent review (no bypass found in the address rules, `safeFetch` or the dev exemption; two navigation paths outside the page's own requests): windows opened by the page itself are refused (locally by Chrome's popup blocker, which Playwright switches off by default; in the Cloudflare adapter by a guard on the browser target that fails the top-level document of any page the scanner did not create); speculation-rules prerendering is switched off; the address of the document the data was read from must pass the guard too; the time limit of the http redirect check covers name resolution. Before the fix a popup reached 127.0.0.1 in both adapters (tests failed with 1 hit); afterwards 0.
- Lab Worker: the old host regex is replaced by the guard. Its dev mode now exempts only exact fixture origins (`LAB_DEV_ORIGINS`), no longer every local address.
- Decisions with reasons in `docs/decisions.md` (A5 part 1), open points in `docs/backlog.md` (subresources and iframes are not checked, DNS rebinding, states for B2, the Impressum tab of the Cloudflare adapter in part 3).

### Numbers

- `npm test`: 516 of 516 (403 before). The SSRF suite `scanner/test/ssrf.test.ts` has 108 cases: URL rules 10, IPv4 notations 11, IPv4 ranges 22, IPv6 27 (12 of them IPv4 inside IPv6), host names 14, names that resolve to internal addresses 10, `safeFetch` 8 (redirect to 127.0.0.1, redirect to a name with a private address, sixth redirect, body over 2 MB by length and by stream, time limit without an answer, with a stalled body and with slow DNS), DNS over HTTPS 3, navigation guard 3 (prerendering off before interception, the read document checked). Plus 3 new cases of the http redirect check in `scanner/test/security.test.ts` (among them the time limit with a slow resolver).
- `npm run test:integration`: 59 of 59 in Chromium (Playwright), among them 15 SSRF cases: a normal page loads; control with every address exempt: the redirect does reach the internal page (1 hit); HTTP redirect to 127.0.0.1, decimal notation after an allowed hop, meta refresh, script navigation in hex notation: each refused, 0 hits on the internal page; sixth redirect refused; Impressum link to 127.0.0.1 refused while the homepage stays captured; six internal or non-http addresses refused before any browser context; a prerendered page that navigates to 127.0.0.1 once activated, three kinds of windows opened by script (`window.open`, with `noopener`, a script click on a `target=_blank` link) and a same-origin iframe that navigates the top document: 0 hits; control with Playwright's default launch flags: the popup does reach the internal page. Plus one case of the http redirect check against the real fixture server (redirect to localhost not followed, 0 hits).
- Cloudflare adapter on plain `wrangler dev` (local workerd and local Chrome, no account, no browser minutes): 19 of 19 in `worker/test/integration/ssrf-dev.test.ts`, run by `npm run test:integration` too. A normal page loads with both strategies; control: an image from 127.0.0.1 reaches the server (subresources are not checked); HTTP redirect, decimal redirect, meta refresh and script navigation to 127.0.0.1 refused by strategy (a), by strategy (b) the HTTP redirect, the meta refresh, the script navigation and the top navigation from an iframe; the same iframe case, the prerender case and five popup cases (three kinds in strategy a, two in strategy b) with 0 hits; the sixth redirect refused; four internal job addresses answered with HTTP 400; 0 hits on the internal page in every case. No workerd or Chrome process was left after the run.
- `npm run typecheck`: no errors.
- The guard on the 30 test sites, by name resolution only (no visit): 93 addresses (the requested addresses, and from the saved A4 captures the final addresses, the http redirect hops and the Impressum addresses), 93 allowed, 0 refused. Time of the guard per site with the operating system's resolver: median 109 ms, max 1.6 s (first lookup). In the 30 saved captures no main document came with a redirect.
- DNS over HTTPS against the real resolver with a neutral name: `example.com` gave two A and two AAAA records (259 ms); a public name that points to 127.0.0.1 was refused after resolving.
- `git ls-files local` is empty.

## A5 part 2: report schema, D1, API, cache, rate limit (23.11.2026)

Branch `a5-api`, not merged (part 3 merges). Session time: about 1 hour (00:07 to about 01:05). No Cloudflare account, no deploy, nothing pushed, no browser minutes, no site visited. Local D1 only (wrangler's local runtime). The only network use was DNS over HTTPS for `example.com` in one local `wrangler dev` check.

Fedor's answer before the start (in `docs/decisions.md`): in version 1 subresources and frames inside the page are not checked by the SSRF guard; the main document and each of its navigations are; looked at again after the measurement in part 3.

### What was built

- Step 1, report schema v1: `scanner/schema/report.v1.schema.json` (JSON Schema 2020-12), types in `scanner/src/report/types.ts`, the builder `buildReport` (capture in, report and D1 host rows out), a validator for exactly the keywords the file uses (`validate.ts`, checked against Ajv in the tests), `normalizeSiteAddress` and punycode for the display host. States `complete`, `quick` (with the notice "Die vollständige Prüfung ist morgen wieder möglich."), `blocked`, `not-allowed`, `failed`; the country and data center of the visit. `docs/report-schema.md` maps every element of `design/reference/bericht.html` to a field and lists what is missing. `npm run report:check` builds and validates reports from saved captures without visiting any site.
- Step 2, D1: `worker/migrations/0001_initial.sql` with `sites`, `scans` (creation date for the retention rule, the report as text), `findings`, `network_requests` (one row per host), `leads` (table only), `rate_salts`, `rate_events`; `worker/wrangler.jsonc` with the D1 binding (placeholder id, logs off); `worker/src/db/store.ts`. Rows written measured on the local D1, budget in `docs/d1.md`.
- Step 3, API (`worker/src/api/`): `POST /api/scans` (normalized address, 400 for every address the SSRF rules refuse, also after DNS; the scan of the same address from the last 24 hours; 5 new scans per hour per visitor; a queued scan with a random 128-bit id), `GET /api/scans/{id}`, `GET /api/scans/{id}/report` (the stored text, never parsed; 409 until done). Every answer: `X-Robots-Tag: noindex, nofollow, noarchive`, `Cache-Control: no-store`. The queue itself (`dispatch`) comes in part 3; until then a scan stays queued.
- Step 4, tests on the local D1 (`getPlatformProxy`, in memory, fake name resolver).

### Numbers

- `npm test`: 657 of 657 (516 before). New: report schema and builder 42, address and punycode 45, SSRF host names 6, API 42, D1 budget 2, Worker entry 1 (the old 501 test replaced), and the purity check of the 4 new core files. Among them: the cache (other spellings of the same address, 24 hours, reuse only of complete and blocked scans, a queued scan joined for 10 minutes, two visitors at the same moment get one scan); the rate limit (sixth scan 429 with `Retry-After` 3,300 s after five scans in five minutes, allowed again after the hour, IPv6 counted by /56, IPv4-mapped IPv6 as IPv4, a cached answer and a refused address take no slot, two starts at the same moment take one slot, no raw IP and no secret in any of the 7 tables, a new salt the next day and the old one deleted, no scan without the secret, the hourly cleanup without traffic); 17 refused addresses with HTTP 400 and 0 rows written (among them 127.0.0.1, `0x7f000001`, 169.254.169.254, `[::1]`, port 8080, `javascript:`, a name that resolves to 127.0.0.1, a name with one private address); a resolver failure 503; a 2 KB body limit also for a body without a length header (read stopped after fewer than 10 chunks); the report returned byte for byte (300,000 umlauts, odd spacing); 2,000 ids without a repeat; 17 reports (3 valid, 14 changed on purpose) on which our validator and Ajv agree.
- `npm run typecheck`: no errors. `npm run test:integration` after the review fixes (the URL guard changed): 59 of 59 in Chromium and 19 of 19 on plain `wrangler dev`, fixture pages only.
- Migration with the real tool: `wrangler d1 migrations apply website-check --local` ran 9 commands, all tables and indexes present.
- Local `wrangler dev` with the local D1 (workerd, no account): `http://127.0.0.1/` and `localhost:3000` 400; `example.com` 202 with a new id; `https://EXAMPLE.com/irgendwo` 200 with the same id (`cached: true`); status 200 (`queued`); report 409; afterwards 1 scan, 1 site, 1 rate event with a 32-character hash, 1 salt, 0 raw addresses; no workerd left. After the review fixes again with the secret from `worker/.dev.vars`: `http://10.0.0.1/` 400, `example.com` 202, `EXAMPLE.com/x` 200 cached, the cron handler (`--test-scheduled`) 200, no workerd left.
- Independent review (3 reviewers with different lenses, each finding checked by a skeptic who tried to refute it): 14 findings, 13 confirmed, 1 rejected as already recorded behaviour (the count starts again at 00:00 UTC). All 13 fixed, each with a test: service keys of very long domains broke the schema; services whose requests never got an answer were marked "data sent before consent" and "Graubereich"; the mandatory information counted as checked on a page whose text was not read; `beispiel.de..` got its own cache key and skipped the host-name rules; look-alike punycode domains were shown decoded; the rate-limit hash could be reversed from the database alone (event time matches the scan, salt in the same database), now keyed with a Worker secret; IPv6 by /64 gave a delegated /56 256 limits; salts and events outlived their time without traffic (hourly cron); `saveResult` threw on a retry; `createScan` could answer 500 in a race; the loser of a race paid a slot; the retention count included the cascade.
- Reports from the 30 saved captures of A4 (`npm run report:check`, no visit): 30 of 30 validate against the schema, all `complete`. Size median 13.7 KB, mean 14.6 KB, max 41 KB. Finding rows per scan median 7.5, max 23; host rows median 5, max 28; services median 3, max 17.
- D1 rows written per scan (measured, `docs/d1.md`): at the caps of the report (60 findings, 100 hosts) 334 rows including the later deletion by the retention rule; with 8 findings and 5 hosts 40 rows; the largest real capture 116. At 80 scans per day with 20 rows per scan kept free for part 3: 28,322 rows at the caps, 4,802 at the median, against Fedor's limit of 33,333 (a third of 100,000).
- `git ls-files local` is empty.

## A5 part 3: queue, Impressum tab, quick check, end to end on Cloudflare (23.11.2026)

Branch `a5-api`, **not merged**: one point of the merge condition failed (Worker CPU above 8 ms on 3 of 50 API requests). Session time: about 1 hour 40 minutes (18:14 to about 19:55). Browser time on Cloudflare: 36.1 s (0.6 browser minutes), one session; browser time of the day 36.1 s of 600. Lab Worker and lab D1 deployed with Fedor's permission and deleted at the end.

Fedor's answers before the start (in `docs/decisions.md`): an accessibility statement that was not found is "nicht gefunden, bitte manuell prüfen", never "fehlt"; the cost of element positions for "Feld B2" is measured, the field is not added; risk rule accepted with `usually-consent` services at medium risk (a test pins it); lab Worker and a separate lab D1 allowed for the end-to-end check, both deleted at the end, the real database is Fedor's.

### What was built

- Step 1, queue (`worker/src/queue/`): one Durable Object `ScanQueueObject` in the EU jurisdiction keeps the jobs and the day's counters; the Worker creates the scan in D1, hands it over and asks for the place in the queue while it waits (`queuePosition` in the status answer). Scans run in the object's alarm: at most 3 started per alarm run, up to 3 at the same time as tabs of one browser, one new browser at most every 20 s, the browser closed as soon as nothing needs it. Day caps per UTC day: 150 scans (then HTTP 503 `daily-limit` until 00:00 UTC), 80 full checks, and a full check only while the day's browser time plus 45 s stays within 540 s, with Cloudflare's own count checked before every launch; otherwise the quick check. Stuck jobs are retried once; the hourly cron ends scans stuck in D1 for 30 minutes. Reasons in `docs/decisions.md`.
- Step 2, Impressum tab of the Cloudflare adapter (`worker/src/capture/impressum.ts`): the same context, visitor settings, navigation guard, check of the read document, wait and snapshot as the local adapter; the homepage tab is closed first.
- Step 3, country of the visit: one trace tab per browser session (`Capture.visit`, report `visit.country` and `visit.colo`): 0.22 s of browser time per session on Cloudflare, once for all scans of the session.
- Step 4, quick check (`scanner/src/quick/`): homepage and Impressum fetched with `safeFetch` under the SSRF rules, read by a static HTML snapshot that follows the in-page snapshot; report `quick` with "Die vollständige Prüfung ist morgen wieder möglich."; third-party services and accessibility not checked. The HTML reader was written by a helper and then attacked by a second helper against the real Chromium on synthetic pages (no network): 12 defects found and fixed (9 differences, 3 CPU traps of up to 183 s on hostile 2 MB pages, now at most 0.3 s), 300 tests; on the 59 fixture pages of A4 the links match the browser on 57, the Impressum fields on 58 (the rest is script- or CSS-made and listed).
- The end-to-end lab Worker `worker/src/lab/e2e.ts` (real API and queue behind a token, an invented fixture page for windows, prerender and the Impressum) and the driver `npm run lab:e2e`.
- An independent review before the Cloudflare run (three lenses, every finding checked by a skeptic): 11 findings, 11 confirmed. Fixed before the run: a scan that started while the browser was opening ran with its own popup guard and the two guards closed each other's tabs; day counters lost updates with parallel scans (a test showed `full: 1` instead of 3); after the day cap every start still wrote D1 rows and got its slot back (now the isolate answers 503 without writes and the slot is kept); the dev switch on a real host (the Worker now refuses with 503); public hit routes of the lab counted forever (now only since the run); `alert()` froze a page until the hard limit (dialogs dismissed, as Playwright does); the "Feld B2" measurement could run into the hard limit; request records changed after the capture. Not fixed: the 50 subrequests per alarm run can be exceeded by a crafted site (backlog).

### Numbers (details in `docs/measurements/a5.md`)

- `npm test`: 1,000 of 1,000 (657 before part 3), among them the SSRF suite (108 cases), cache, rate limit, the queue (18), the scan job and API (12), the quick check (7) and the HTML reader (300). `npm run typecheck`: no errors. `npm run test:integration` after the last fix: 59 of 59 in Chromium (Playwright) and 21 of 21 on plain `wrangler dev` (two new Impressum cases: the text is read; a link to 127.0.0.1 is refused, 0 hits).
- End to end on Cloudflare: 6 of 6 reports valid (our validator and Ajv): Site 10, Site 14, Site 26 `complete` with the Impressum, the fixture page `complete`, two quick checks `quick`. Place in the queue 1, 1, 2, 3. Browser in Sweden (`SE`, ARN).
- Popup guard and prerender on the real Browser Run: 0 of 3 windows reached the server, the guard refused 3; the prerender page was fetched ahead once but never rendered (0 requests from it); controls prefetch, image and iframe 1 each.
- "Feld B2": 6 to 21 ms per page (mean 12.7 ms), about 0.1 % of a full check.
- Browser seconds per full check with the Impressum: 6.80, 6.00, 18.08 s (mean 10.29 s, median 6.80 s; one of the three ran to the 15 s limit); the Impressum adds 1.23 to 2.03 s; about 1 s per browser session for launch and trace. Free plan: about 52 full checks per day within the queue's 540 s at the mean (58 on the full 600 s), 79 at the median, 29 in the worst case.
- Worker CPU: 50 API events, median 1 ms, 3 above 8 ms (14 and 11 ms on starts of new scans, 9 ms on a start answered from the cache); all 62 Worker events `ok`. Durable Object: 27 of 27 events `ok`, at most 125 ms.

### Merge condition of A5

- `npm test` passes completely with SSRF, cache, rate limit and quick check tests: yes, 1,000 of 1,000.
- Three reports of the end-to-end check pass the schema: yes, 3 of 3.
- Worker CPU at most 8 ms on every request and the Durable Object never cut off: **no** for the CPU (3 of 50 API events: 14, 11, 9 ms); yes for the object (27 of 27 `ok`).
- At most 3 browser minutes in the session: yes, 36.1 s.
- No token, secrets, addresses or names of sites in git: yes (0 hits for 2 secrets and 64 site strings in 304 tracked files and the whole history; `git ls-files local` empty).

Result: not merged into `main`; everything is committed on `a5-api`.

### Lab deleted

Lab Worker deleted (workers.dev 404 with error 1042, API code 10007), lab D1 deleted (0 databases on the account), `LAB_TOKEN` removed from `worker/.dev.vars`.

## A5 part 4: the API Worker apart from the scan Worker, CPU per API request (23.11.2026)

Branch `a5-api`, **not merged**: the Worker CPU of the API is above 8 ms on 8 of 56 measured requests, all starts of new scans, 4 of them in warm instances. Session time: about 35 minutes (19:57 to about 20:32). Browser time on Cloudflare: 8.0 s (one session, Site 14), within the limit of 30 s; browser time of the day 44.1 s of 600. Lab Workers and lab D1 deployed with Fedor's permission and deleted at the end.

Fedor's answers before the start (in `docs/decisions.md`): the API Worker carries no Puppeteer, no axe-core and no rules data, the checks run in a separate Worker with the Durable Object; "Feld B2" stays and is built in the polishing session after the review; the quick check gets the windows-1252 fallback in the same session (both in `docs/backlog.md`).

### What was done

- Step 1, the split (commit 8784132): `scanner/src/api.ts` is a narrow entry `@website-check/scanner/api` (address rules, SSRF guard, DNS over HTTPS, normalized address) that the API imports instead of the whole scan core. The API Worker (`worker/wrangler.jsonc`, entry `worker/src/index.ts`) has the API, D1 and the cron, no browser binding, no axe text module, no `nodejs_compat`; the scan Worker (`worker/wrangler.scanner.jsonc`, entry `worker/src/scan-worker.ts`) has only the queue object with the browser, without a public address; the API reaches the object through a Durable Object binding with `script_name`. Bundle: 30.6 KiB instead of 2,011 KiB (dry run). The lab follows the same split (lab API Worker without Puppeteer, lab scan Worker with the production entry), the Browser Run limits are read by the queue object, the lab gate names the isolate and the request number in every answer, and `npm run lab:e2e:dev` starts both lab Workers in one local wrangler process. New test `worker/test/api-bundle.test.ts` (7 cases): the import graph of the API Worker and of the lab API Worker reaches no Puppeteer, axe-core, rules data, analyzers, public suffix list or Node built-in (with the old import it fails, checked), a control that the scan Worker does reach them, and the wrangler configs of both pairs agree. Checked locally before any deploy: on plain `wrangler dev` with both lab Workers the quick and the full check of the fixture page gave valid reports, the Impressum opened, the popup guard refused 3 windows.
- Step 2, the CPU measurement on Cloudflare (driver `npm run lab:cpu`, commit 9e985d4): four deploys of the lab API Worker, each followed by a round of 15 or 16 API requests that starts on a fresh instance; new scans were quick checks of example.com. Then a diagnosis round (`/lab/cost`, commit f83099c) with each operation of a start alone.
- Step 3, one end-to-end check with the browser: Site 14 through both lab Workers.
- Step 5, the lab deleted and checked (below).

### Numbers (details in `docs/measurements/a5.md`, part 4)

- API requests in the four rounds: 61, 56 matched with their tail event, all `ok`. Starts of new scans (16): 2 to 19 ms, median 9 ms, 8 above 8 ms. Every other API request (40): at most 5 ms. First requests of the 7 fresh instances: 15, 11, 7, 18, 12, 5 and 6 ms. Above 8 ms in warm instances: 19, 11, 10 and 10 ms (requests 2, 4, 5 and 8 of their instance).
- Diagnosis: an empty first request of a fresh instance 0 ms; six D1 reads in a row 2 to 4 ms; the DNS check of example.com 1 to 2 ms; a request to the queue object 0 ms; the visitor hash 0 ms. So the split removed the bundle (66 times smaller, startup 8 to 15 ms instead of 92 ms) but not the cost: a start makes about nine round trips (six to D1, two DNS-over-HTTPS queries, one to the queue object), and the measured CPU of the same code varies from 2 to 19 ms.
- End-to-end: Site 14 `complete`, homepage and Impressum checked, country `SE`; valid with our validator and with Ajv. Browser session 8.01 s by Cloudflare's history (`NormalClosure`). The start of this check cost 16 ms of Worker CPU.
- Queue object: 43 events, 42 `ok`, 1 `canceled` (0 ms CPU, no path; noted in the backlog), at most 414 ms CPU.
- `npm test`: 1,008 of 1,008 (1,000 before; 7 bundle and config cases, 1 purity case for the new entry). `npm run typecheck`: no errors. `npm run test:integration`: 59 of 59 in Chromium and 21 of 21 on plain `wrangler dev` (fixture pages only).

### Merge condition of A5 (session message of part 4)

- Worker CPU of the API at most 8 ms on every request, including the first requests of a fresh instance: **no**, 8 of 56 measured requests above 8 ms (10 to 19 ms), and not only first requests: 4 of them came in warm instances (19, 11, 10, 10 ms). With the end-to-end check 9 of 63. By the session message this is worse than "only the first requests of a fresh instance and at most 15 ms", so no merge.
- The end-to-end check gave a report that passes the schema: yes.
- `npm test` passes completely: yes, 1,008 of 1,008.
- No token, secrets, addresses or names of sites in git: yes. 67 search strings (the rate-limit secret, the lab D1 id, the account's workers.dev subdomain, the 60 hosts and names of `local/sites.txt` and `local/sites-v1.txt`) in the 313 tracked files, in the added lines of the commits of this session, in the whole history of all branches and in all commit messages: 0 hits, except the workers.dev subdomain in `docs/brief.md`, where Fedor named the future address of the site himself. The lab token of this session was deleted from `worker/.dev.vars` before the check, so it was searched as any 64-character hex string in the added lines of this session's commits: 0. `git ls-files local` is empty.

Result: not merged into `main`; everything is committed on `a5-api`.

### Lab deleted

Both lab Workers deleted (workers.dev 404 with error 1042; the API answers "does not exist on your account", code 10007, for both), the lab D1 deleted (`wrangler d1 list`: 0 databases on the account), `LAB_TOKEN` removed from `worker/.dev.vars`, the generated lab configs with the database id deleted. No workerd process left.

## A5 part 5: the start of a scan in the queue object, measurement, merge (23.11.2026)

Branch `a5-api`, **merged into `main`**. Session time: about 25 minutes (20:34 to about 21:00). Browser time on Cloudflare: 8.1 s (one session, Site 14), within the limit of 30 s; browser time of the day about 52 s of 600. Lab Workers and a lab D1 deployed with Fedor's permission and deleted at the end. No new functions.

Fedor's answer before the start (in `docs/decisions.md`): variant (a), the API Worker parses the request, normalizes the address and hands the whole start to the Durable Object (cache, DNS check, rate limit, D1 writes); `RATE_LIMIT_SECRET` belongs to the Worker with the Durable Object.

### What was done

- Step 1, the move (commit 2c38e8e): `worker/src/api/start.ts` holds the start as the queue object runs it (`POST /start`): the cache lookup, the day cap, the SSRF guard with DNS over HTTPS, the salt, the visitor hash with the secret, the rate-limit slot, the new scan in D1 and the hand-over to the object's own queue, in the order of A5 part 2 and 3. The API Worker (`router.ts`, `app.ts`) checks the content type and the body, normalizes the address (the address rules without DNS: a refused address gets 400 in the Worker), takes the visitor key and passes `{url, visitor}` on; the object's answer goes back unparsed with the API's headers; a failure of the object, or a status other than 200, 202, 400, 429 or 503, is 503 `queue-unavailable`. The object accepts only a normalized address, keeps one day gate for all starts, and replaces `/enqueue`. `RATE_LIMIT_SECRET` moved from the API Worker's environment to the scan Worker's. Status and report stay in the API Worker. Shared answers in `worker/src/api/answers.ts`. Tests: the API tests now run the router with the start behind it as the object runs it (`worker/test/api-local.ts`), and new cases check that a start in the API Worker touches no D1 (a binding that fails on any use), sends only the normalized address and the visitor key, refuses internal addresses before anything leaves the Worker, passes the object's answer and `Retry-After` on unchanged, answers 503 when the object fails, and that the object takes only the shape the Worker sends.
- Checked locally before any deploy (plain `wrangler dev` with both lab Workers, fixture page only): quick and full check of the fixture through the object, both reports valid, 3 windows refused; a second start of the finished full check answered from the cache; `http://127.0.0.1/` refused in the Worker; only 32-character hashes in the rate-limit table. No workerd left.
- The CPU driver (commit 64d1e08): rounds go to `local/a5/part5/`, and `--cache-site` starts the address of a site whose full check finished before (the cache path: answered from D1, the site not visited).
- Step 2, the measurement on Cloudflare: five rounds, each right after a deploy of the lab API Worker; new scans were quick checks of example.com.
- Step 3, one end-to-end check with the browser: Site 14 through both lab Workers.
- Step 5, the lab deleted and checked (below).

### Numbers (details in `docs/measurements/a5.md`, part 5)

- API requests in the five rounds: 69, all 69 matched with their tail event, all `ok`. CPU median 1 ms, max 5 ms, 0 above 8 ms (part 4: up to 19 ms, 8 of 56 above 8 ms).
- Starts of new scans: 20 (all HTTP 202): 0 to 5 ms, the two 5 ms as first requests of fresh instances. The cache path (Site 14's finished full check, `cached: true`): 4 ms as the first request of a fresh instance, 1 ms warm. First requests of the 10 fresh instances: 5, 4, 5, 1, 2, 2, 1, 4, 4, 2 ms. Status reads (22) at most 4 ms, reports (15) at most 1 ms, refused address at most 3 ms, unknown id at most 1 ms.
- End-to-end: Site 14 `complete`, homepage and Impressum checked, country `SE`; valid with our validator and with Ajv. Browser session 8.12 s by Cloudflare's history (`NormalClosure`). Its 8 API requests cost 0 ms each.
- Queue object: 48 events, 48 `ok`, 0 exceptions; `/start` median 3 ms, max 12 ms; alarm runs at most 30 ms; at most 187 ms (a `/position` request during the browser scan).
- `npm test`: 1,013 of 1,013 (1,008 before; the three tests of the old `/enqueue` client replaced by eight tests of the hand-over). `npm run typecheck`: no errors.

### Merge condition of A5 (session message of part 5)

- Worker CPU of the API at most 8 ms on every request, including starts, the cache path and the first requests of a fresh instance: yes, at most 5 ms over the 69 requests of the rounds, 0 ms over the 8 API requests of the end-to-end check.
- The Durable Object never cut off for CPU: yes, 48 of 48 events `ok`.
- The end-to-end check gave a report that passes the schema: yes (Site 14, both validators).
- `npm test` passes completely: yes, 1,013 of 1,013.
- No token, secrets, addresses or names of sites in git: yes. The rate-limit secret, the account's workers.dev subdomain and the hosts and names of `local/sites.txt` and `local/sites-v1.txt` in the tracked files, in the added lines of this session's commits, in the whole history of all branches and in all commit messages: 0 hits, except the workers.dev subdomain in `docs/brief.md`, where Fedor named the future address of the site himself. The lab token and the lab D1 id were deleted before the check, so the added lines of this session's commits were searched for any 64-character hex string and any UUID other than the placeholder: 0. `git ls-files local` is empty.

Result: merged into `main` with `git merge --no-ff`.

### Lab deleted

Both lab Workers deleted (workers.dev 404 with error 1042; the API answers "does not exist on your account", code 10007, for both), the lab D1 deleted (`wrangler d1 list`: 0 databases on the account), the lab token removed from `worker/.dev.vars`, the generated lab configs with the database id deleted. No workerd process left.

## fix-a1: the first polishing session after the review of stage A (23.11.2026)

Branch `fix-a1`, **merged into `main`**. Session time: about 30 minutes (22:53 to about 23:25). No Cloudflare, no browser minutes, no site visited: everything ran on the laptop (unit tests, the local Chromium against pages on 127.0.0.1, the saved captures).

Fedor's answer before the start: the polishing by the review comes first, then B1; the review of the German drafts is not awaited (stage C).

### What was done (review findings 1, 17, 2 and 3)

- Findings 1 and 17, requests without a known document. Every request of a capture now says whether its document is known (`frameKnown`). The Cloudflare adapter decides it at the end of the capture: an iframe whose address Puppeteer learned after its first requests gets that address, a CORS preflight the document of the request it belongs to, a request of a web worker the document that loaded the worker script; the rest stays unknown. A service is a finding only when a request with a known document reached it; seen only in requests without one it is a hint "bitte manuell prüfen" (`third-party-frame-unknown`, Stückliste tag `manual`, no risk, no fix text). Platform detection ignores such requests. Captures of the Cloudflare adapter saved before the field are read the same way.
- Finding 2, a capture that was cut off. The hard limit of a page, a crashed or a closed tab after the main document answered is a failed capture in both adapters (`timeout` or `other`), and `recheckCapture` fails any capture that stopped with an error. A browser lost during a capture makes the adapter throw: the scan ends as an error without a report. Neither is reused from the 24-hour cache.
- Finding 3, a page that looks like bot protection outside the exact rule. A text that says the browser is being checked counts with a redirect sentence too (`blocked`). A page with at most 1 500 characters of text, 3 links and 15 requests and without a link to an Impressum or a Datenschutzerklärung is "almost empty": the report keeps the state `complete`, gets the notice `report-page-almost-empty`, no Prüfmaß is `pass` (each becomes `manual`), and the missing Impressum link carries no risk (`legal-impressum-no-link-empty-page`). No new report state (the D1 schema lists the states).
- Three German draft texts for the new ids in `docs/content-drafts.md`, the decisions in `docs/decisions.md`, the open points in `docs/backlog.md`, the new values in `docs/report-schema.md`.

### Tests

- Each finding has tests built from the review's reproductions. Run against the code before the fix (sources of `main`, the new tests): 22 unit tests and 7 of the 8 tests of the Cloudflare adapter failed (the eighth is the control); with the fix all pass.
- Unit tests: `scanner/test/frame-unknown.test.ts` (9, findings 1 and 17 in the analyzers and the report), `scanner/test/honest-states.test.ts` (18, findings 2 and 3), `worker/test/capture-frames.test.ts` (6, where a request belongs), one case in `worker/test/scan-job.test.ts` (a cut-off capture and a lost browser are not reused from the cache).
- The Cloudflare adapter itself on the local Chromium (`worker/test/integration/cdp-capture.test.ts`, 8 tests, pages on 127.0.0.1): a preflight and a web worker inside a third-party iframe, the same two of the page itself, two iframes that answer at almost the same time with 25 ms between the Worker and the browser (8 captures), a tab that crashes, a page cut by the hard limit, a lost browser. The local adapter got the hard-limit case and a check that every request names its document (2 tests).

### Saved captures analysed again (no site visited)

- All 257 saved captures under `local/` (189 of real sites from A1 to A4, both adapters, 186 of them analysed as loaded pages and 3 blocked; 68 of our own fixture pages), reports built with the code before and after the fix.
- Reports that changed: 24, all of our own fixture pages (the 12 accessibility fixtures, each captured by both adapters). They are pages of 42 to 346 characters with at most one link and no Impressum link, so they are "almost empty" (finding 3): the notice appears, 2 to 3 Prüfmaße go from `pass` to `manual`, and the missing Impressum link loses its high risk (in 12 of them it leaves "Drei Dinge").
- Reports of real sites that changed: 0 of 189. No state changed in any of the 257 (no ordinary page became blocked or failed), and no list of services changed.
- Requests without a known document in the 54 analysed captures of the Cloudflare adapter: 197 of 6,706 (36 preflights), in 16 captures; 7 services were seen only in such requests, none of them with a risk class that gives a finding, so no report changed.
- `npm run scan:local -- --reanalyze`: the 32 third-party results are the same as before except for the new fields. `npm run report:check`: 30 of 30 reports valid, the summary identical.

### Merge condition of fix-a1 (session message)

- Findings 1, 2, 3 and 17 fixed, each with a test: yes (above).
- `npm test` and the integration tests pass completely: yes. `npm test` 1,048 of 1,048 (1,013 before); `npm run test:integration` 61 of 61 in Chromium (59 before) and 29 of 29 in the worker project (21 on plain `wrangler dev` as before, 8 new on the local Chromium). `npm run typecheck`: no errors.
- Every change in the reports of the saved captures is explained: yes, 24 changes, all by finding 3 on our own fixtures.
- No secrets, addresses or names of sites, no review file and no reproduction scripts in git: yes. 171 search strings (hosts and names of `local/sites.txt` and `local/sites-v1.txt`, the Impressum values found on the 30 sites) and the value in `worker/.dev.vars`: 0 hits in the 323 tracked files, in the added lines of this session's commits and in their messages. No tracked path and no tracked line names the review folder. `git ls-files local` is empty.

Result: merged into `main` with `git merge --no-ff`.

### Not done, on purpose

- The other findings of the review (the session message names four).
- A web worker started from a `blob:` or `data:` address stays without a document, also when the page itself started it (`docs/backlog.md`).
- What an almost empty page did show still counts (a third-party finding, the security headers): question for Fedor in the report of this session.
- The new report states are not designed: the tag `manual` and the notice `report-page-almost-empty` (`docs/report-schema.md`, items 15 and 16).

## fix-a2: the second polishing session after the review of stage A (24.11.2026)

Branch `fix-a2`, **merged into `main`**. Session time: about 1 hour (23:35 on 23.11.2026 to about 00:37 on 24.11.2026). No Cloudflare, no browser minutes, no site visited: everything ran on the laptop (unit tests, the local Chromium against pages on 127.0.0.1, the saved captures).

Fedor's answer before the start (in `docs/decisions.md`): an almost empty page shows no findings, only the notice and manual checks.

### What was done (the answer, and review findings 18 to 24)

- The answer: in the report of an almost empty page every item of the kind finding or hint is left out, nothing has a risk, "Drei Dinge" is empty, every checked Prüfmaß is `manual` without a value, no service of the Stückliste is "Einwilligung fehlt", and the block with the measured state of HTTPS and the headers is empty.
- Finding 18, "Seite ohne HTTPS": an address entered with http:// gets one plain request to its https:// address in every adapter (`Capture.httpsProbe`). A page that stayed on http:// is "ohne HTTPS" only when that connection was refused or https:// sent the visitor back to http://; when https:// answers, only the missing redirect is a finding; without a clear answer (an error page, a reset, a certificate error, another final host) it is "bitte manuell prüfen".
- Finding 19, "Keine Weiterleitung von http:// auf https://": the check reads the `Refresh` header and the first 64 KB of a page answered with 2xx. A meta refresh to https:// is a note without a risk; a script that may switch to https, a refresh to another http:// address and a page not read to the end of its head are manual checks; the text of the finding now states what the server answered.
- Finding 20, "Bilder mit Beschreibung": the script in the page splits the images that pass the axe rule into described ones and ones marked as decoration (`alt=""`, a presentation role). The Prüfmaß counts only described images; images marked as decoration are a manual check with their count. The counts of the axe rule itself stay those of a standard run.
- Finding 21, the quick check: a missing Impressum link is a manual check without a risk ("im HTML-Quelltext nicht gefunden"); a source without text and links leaves the mandatory information and the system "nicht geprüft".
- Finding 22: the table `scans` stores the mode of a scan (migration `0002_scan_mode.sql`), and the 24-hour cache reuses only full checks; a blocked quick check says in its notice that it was the quick check.
- Finding 23: axe (locally also the saved HTML and screenshot) is read only from a document the guard allows and that is still in the tab afterwards; otherwise the result is dropped, and a refused document fails the capture.
- Finding 24: the local adapter refuses windows the page opens itself with the same guard as the Cloudflare adapter.
- Five new German draft texts and three changed ones in `docs/content-drafts.md` (`security-https-available`, `security-http-redirect-in-page`, `a11y-image-alt-decorative`, `legal-impressum-no-link-quick`; `report-page-almost-empty`, `security-http-no-redirect` and the notes of three more), the decisions in `docs/decisions.md`, the open points in `docs/backlog.md`, the new values in `docs/report-schema.md`.
- An independent review of the branch before the merge (one helper with its own scripts, the reviewer's findings checked by running them) found no gap in the SSRF protection, no request past the time limit and no SQL mistake, and nine points about the honesty of the new results: seven were fixed before the merge, two belong to other findings of the review and are in `docs/backlog.md`.

### Tests

- Each finding and the answer have tests built from the review's reproductions. Run against the code before the fix (sources of `main`, the new tests as they were before the independent review): 39 unit tests and 13 tests in Chromium failed; with the fix all pass. One extra case of finding 24 (the shortest capture) passed before the fix too and stays as a guard.
- Unit tests: `scanner/test/honest-states.test.ts` (the answer, 5 new), `https-honest.test.ts` (17, findings 18 and 19), `images-described.test.ts` (6) with cases in `axe-script.test.ts` and `accessibility.test.ts` (finding 20), `quick-script-links.test.ts` (5, finding 21), `read-checked-document.test.ts` (6, finding 23), `worker/test/quick-honest.test.ts` (8, finding 22 with the real queue on the local D1, and finding 18 through the API).
- In the local Chromium (pages on 127.0.0.1): 8 image pages through the local adapter and the pinned axe-core, compared with a standard run (finding 20); 4 pages that open a window once the page has user activation, a control without the guard, and a page that moves to a prefetched internal page after the snapshot (findings 24 and 23, local adapter); the same last page through the Cloudflare adapter (finding 23).

### Saved captures analysed again (no site visited)

- All 257 saved captures under `local/` (189 of real sites, 68 of our own fixture pages), reports built with the code before and after the session; every single change was assigned to its cause by a script: 0 unexplained, and no state changed.
- Reports of real sites that changed: 70 of 189, all in one row only, the Prüfmaß "Bilder mit Beschreibung" (finding 20): the saved captures do not say how the passing images split, so 63 rows go from "erfüllt" with a count to "bitte manuell prüfen" without one, and 7 rows stay "nicht erfüllt" and lose the count. The other 119 have no accessibility data (111), no image that passes the rule (5), or are blocked (3). No finding, no risk and no "Drei Dinge" of a real site changed.
- Reports of our own fixture pages that changed: 68 of 68. All 68 were captured on http://127.0.0.1 and never asked https://, so "Seite ohne HTTPS" with a high risk becomes "bitte manuell prüfen" (finding 18), with "Drei Dinge" and the counts following. The 24 almost empty ones (the accessibility fixtures) lose their findings and hints and show every Prüfmaß as `manual` without a value (the answer). In 10 the images row changes as on the real sites (finding 20).
- Findings 19, 21 and 22 change no saved report: no saved capture has a redirect inside the page (the 75 saved checks of the redirect all found a redirect of the server), and no capture of the quick check is saved.
- `npm run scan:local -- --reanalyze`: the result files are identical to those before. `npm run report:check`: 30 of 30 reports valid.

### Merge condition of fix-a2 (session message)

- Findings 18 to 24 fixed, each with a test: yes (above).
- `npm test` and the integration tests pass completely: yes. `npm test` 1,096 of 1,096 (1,048 before); `npm run test:integration` 75 of 75 in Chromium (61 before) and 31 of 31 in the worker project (29 before). `npm run typecheck`: no errors.
- Every change in the reports of the saved captures is explained: yes, 138 changed reports, 0 unexplained changes.
- No secrets, addresses or names of sites, no review file and no reproduction scripts in git: yes. The hosts and names of `local/sites.txt` and `local/sites-v1.txt`, the Impressum values found on the 30 sites and the value in `worker/.dev.vars`: 0 hits in the 329 tracked files, in the added lines of this session's commits and in their messages. No tracked path and no tracked line names the review folder. `git ls-files local` is empty.

Result: merged into `main` with `git merge --no-ff`.

### Not done, on purpose

- The other findings of the review (the session message names seven).
- A redirect to https:// made by an external script, and the request of a speculation-rules prefetch itself (`docs/backlog.md`).
- The new report values are not designed (`docs/backlog.md`, `docs/report-schema.md`).

## fix-a3: the third polishing session after the review of stage A (24.11.2026)

Branch `fix-a3`, **merged into `main`**. Session time: about 45 minutes (01:00 to about 01:45). No Cloudflare, no deploy, nothing pushed. The local browser visited the 30 test sites once (homepage and Impressum, 01:00:52 to 01:06:02); everything else ran on saved captures and on pages on 127.0.0.1. Two helpers (Sonnet) did the blind manual check.

Fedor's answers before the start (in `docs/decisions.md`): "Bilder mit Beschreibung" follows axe; a new local run comes first; the list of services of an almost empty page stays with the tag "manuell prüfen".

### What was done

- Local run of the 30 sites into `local/fix-a3/` (git-ignored): 30 of 30 captured, the Impressum tab opened 30 times and read 30 times. Fields found: address 29, e-mail 30, Handelsregister 13, USt-IdNr 25 of 30, the same as in A4. For the first time the captures say how the images split: 407 of 437 images that the rule checked have a description; 111 images on 17 sites are marked as decoration.
- Answer 1: the row "Bilder mit Beschreibung" is "erfüllt" when no image lacks a description; images marked as decoration stay a separate manual check with their count and stay out of the numbers. On the new run: "erfüllt" on 27 sites, "nicht erfüllt" on 3.
- Finding 5, Impressum fields: every postcode with a town counts as an address, also when the template does not read its street. The first address without a label of someone else is the operator's; a later address in another place is not reported, and register entry, VAT id and e-mail count only up to the next address of another firm (an e-mail after it only on the site's own domain). The address of a court, a chamber, an authority or an insurer does not end the operator's part. More labels of third parties.
- Finding 6: the page behind the Impressum link is searched only with a sign of an Impressum (title, a sentence of a legal notice, the word outside the link texts); an error page with HTTP 200 and the homepage under another address are the state `failed`, "bitte manuell prüfen".
- Finding 7: a label that only contains "Impressum" counts only as a combined label of legal pages; a link of the site itself comes before a link to another site.
- Finding 14: a Datenschutz link to another site or to an anchor of the homepage is the manual check `legal-datenschutz-uncertain` (draft text), never "vorhanden"; compound words only from a list.
- Finding 15: an accessibility link is certain only as the name of the statement; "Informationen zur Barrierefreiheit", texts with more words and links to other sites are "Link gefunden, bitte prüfen".
- Finding 16: soft hyphens and zero-width characters are removed from the Impressum text and the link texts before anything is matched.
- Small findings 71 to 74, each within 15 minutes with tests: mailto links with a common text, quantities and sentences after five digits, register numbers and their quote, the label of a VAT id.
- Small finding 75 (system detection) is not done: the proposed rule turned 55 saved captures of correctly detected sites into "unbekannt". It was taken back and is in `docs/backlog.md` with what it needs.
- Decisions in `docs/decisions.md`, open points in `docs/backlog.md`, the new report value in `docs/report-schema.md`, the draft text in `docs/content-drafts.md`.

### Tests

- Each finding and the answer have tests built from the review's reproductions: `scanner/test/impressum-owner.test.ts` (68: findings 5, 16 and 71 to 74), `legal-links-honest.test.ts` (20: findings 7, 14, 15, 16), `impressum-page.test.ts` (8: finding 6), four new or changed cases in `images-described.test.ts` (answer 1), and in Chromium one case in `test/integration/legal.test.ts` (finding 6 through the local adapter) and the image pages of `a11y-security.test.ts`.
- Run against the code before the fix (sources of `main`, the new tests): 65 of these 104 unit tests failed, at least one for every finding (finding 5: 18, 6: 3, 7: 7, 14: 4, 15: 4, 16: 6, 71: 1, 72: 7, 73: 3, 74: 9, answer 1: 3) and 4 tests in Chromium (finding 6: 1, answer 1: 3); the other 39 are controls that must pass before and after. With the fix all pass.
- Three older tests were changed on purpose: two Impressum tabs of `legal.test.ts` got the title "Impressum" (a page without any sign of an Impressum is no longer searched), and the fixture with a mailto link under the text "E-Mail schreiben" is read with the firm's own domain (finding 71).

### Saved captures analysed again (no site visited)

- All 287 saved captures under `local/` (219 of real sites, among them the 30 new ones; 68 of our own fixture pages), reports built with the code of `main` and with the code of the branch; a script assigned every single change to its cause: 0 unexplained, no state changed.
- Reports of real sites that changed: 29 of 219. Reports of fixture pages: 0 of 68.
- Answer 1: 16 reports, all of the new run: the row of the images goes from "bitte manuell prüfen" to "erfüllt" with the same numbers.
- Finding 14: 8 captures of one site: the Datenschutz link was a link to another domain in a note of the newsletter form; now it is the site's own link.
- Finding 15: 5 captures of one site: a link "Informationen zur Barrierefreiheit" goes from "vorhanden" to "Link gefunden, bitte prüfen" (the row from `pass` to `manual`, one more manual check).
- Findings 5, 6, 7, 16 and 71 to 74 change no saved report: on the 60 saved Impressum pages every field and every link is the same as before, and all 60 pages still count as an Impressum.
- `npm run scan:local -- --reanalyze` on the new run: the result files differ from those before only by the new field of the links and by the one site of finding 15. `npm run report:check`: 30 of 30 reports valid.

### Blind manual check (new captures of the same 20 sites as in A4)

- Two helpers saw only the saved pages of 10 sites each (text, links, HTML, screenshots), never a result of the scanner, and wrote down the links and the operator's fields. Compared by a script with the scanner's result of the branch.
- Fields: 64 found by the scanner, 0 wrong (63 the same as the reviewer; 1 is the same address in the form of another line of the page, without the floor that the Impressum block adds, judged right). Links: 40 found (Impressum 20, Datenschutz 20), 40 the same, 0 wrong; no link to a statement on accessibility found by either side, and the 2 links that name only the topic are "bitte prüfen" for both. The second tab is the site's Impressum on 20 of 20 for both.
- Not found although on the page as text: 2 of 66 fields, both Handelsregister entries, the same two as in A4 (one without "HRA"/"HRB", one under a heading that names an authority).

### Merge condition of fix-a3 (session message)

- Findings 5, 6, 7, 14, 15 and 16 fixed, each with a test: yes (above).
- Manual check, 0 wrong fields and links: yes, 64 fields and 40 links, 0 wrong.
- `npm test` and the integration tests pass completely: yes. `npm test` 1,196 of 1,196 (1,096 before); `npm run test:integration` 76 of 76 in Chromium (75 before) and 31 of 31 in the worker project. `npm run typecheck`: no errors. One earlier run of `npm test` at the same time as the integration tests stopped two test files of the worker at their start (50 tests skipped, no test failed); alone it passed three times.
- Every change in the reports is explained: yes, 29 changed reports, 0 unexplained changes.
- No secrets, addresses or names of sites, no data of real Impressum pages, no review file and no reproduction scripts in git: yes. 180 search strings (hosts and names of `local/sites.txt` and `local/sites-v1.txt`, the Impressum values of the 30 sites from A4 and from the new run, the reviewers' values) and the value in `worker/.dev.vars`: 0 hits in the 334 tracked files, in the added lines of the branch's commits and in their messages. No tracked path and no tracked line names the review folder. `git ls-files local` is empty. The check found one real register number that had got into a control test of this session; it was replaced by an invented one and removed from the branch's history before the merge (the branch was never pushed).

Result: merged into `main` with `git merge --no-ff`.

### Not done, on purpose

- The other findings of the review, and finding 75 (`docs/backlog.md`).
- Forms of an operator address the template does not read (`docs/backlog.md`): such a page now gives "nicht gefunden, bitte manuell prüfen" for the address, not another address.
- The new report value `legal-datenschutz-uncertain` is not designed.

## fix-a4: the fourth polishing session after the review of stage A (24.11.2026)

Branch `fix-a4`, **merged into `main`**. Session time: about 2 hours 45 minutes (02:01 to about 04:45), longer than the one to two hours of a session: the measurement of the heavy pages ran twice, about 25 minutes each, and the new tests ran once more against the old sources. No Cloudflare, no deploy, nothing pushed, no site visited: everything ran on the laptop (unit tests, the local Chromium against pages on 127.0.0.1, the saved captures). Two helpers (Sonnet): one made the rate-limit change with its tests, one built and ran the measurement of the heavy pages.

Fedor's answers before the start (in `docs/decisions.md`): "Informationen zur Barrierefreiheit" stays "Link gefunden, bitte prüfen"; "DE" plus 9 digits under the label "Steuernummer" is a found USt-IdNr (the code already reads it so); finding 75 is a separate step of the last polishing session.

### What was done

- Findings 4, 10 and 11, limits: one module of limits for everything a page controls (`scanner/src/capture/limits.ts`): 2,000 requests and 500,000 characters of request addresses per page, 2,000 characters per address, 1,500 links (plus 100 legal ones) with 300,000 characters of addresses, 16,000 characters per header value, short bounds for titles, selectors and the accessibility result, 2 MB for a capture. The scripts in the page, both browser adapters and the HTML reader of the quick check use them, and every capture is brought within them once more before it is analysed. A page over the request limit is a failed capture with the new reason `page-limit`: the adapter keeps nothing more and closes the tab at once. A long address is kept cut, a link with an address over the limit is left out.
- Findings 12 and 13: the search for the text of a mailto link in the Impressum is linear and looks at no more than 50 such links; the trimming of the Permissions-Policy value is linear; a header value over the limit is not analysed and is "bitte manuell prüfen".
- Findings 8 and 9: the newest salt is kept when a start crosses midnight UTC, and the time for the limit is read after the name check; at most 15 scans per visitor per UTC day, by the same hash (new table `rate_daily`, migration `0003_rate_daily.sql`); the answer 429 says which limit it was.
- Small findings: 25 (one quick check makes at most 45 requests with the object's trace request; 52 to 53 before), 51 (an analysis that throws leaves its part "nicht geprüft", the others stand), 54 (values of the page go into the report only in the form of the schema; a report over 400,000 characters is made smaller, not thrown away), 61 (the new report field `truncated`).
- Backlog: in the quick check a page that declares no encoding and is not valid UTF-8 is read as windows-1252.
- What the report says at a limit: `failed` with the reason `page-limit` for a page over the request limit; `truncated.page` for a text, a list of links or a header read only up to a limit; `truncated.findings` and `truncated.services` for a list shorter than its count; a missing Impressum link without a risk when the scan did not read every link. Six German draft texts in `docs/content-drafts.md`, the decisions in `docs/decisions.md`, the open points in `docs/backlog.md`, the new values in `docs/report-schema.md`, the rows of the new table in `docs/d1.md`.

### Tests

- Each finding has tests built from the review's reproductions: `scanner/test/capture-limits.test.ts` (41: findings 4, 10, 11, 12, 13, 25, 51, 54, 61 and the encoding), `worker/test/rate-limit-day.test.ts` (17: findings 8 and 9), and the heavy pages of findings 4, 10 and 13 through both adapters in the local Chromium: `worker/test/integration/heavy-pages.test.ts` (10, the Cloudflare adapter) and `scanner/test/integration/heavy-pages.test.ts` (7, the local adapter), pages in `scanner/test/integration/heavy-pages.ts`.
- Run against the code before the fix (a separate checkout of `main` with the new test files; only the two new stand-alone modules were added so that the files load): 28 of the 41 unit tests failed, at least one for every finding (finding 4: 2, 10: 2, 11: 6, 12: 3, 13: 3, 25: 2, 51: 3, 54: 2, 61: 3, the encoding: 2); the other 13 are controls and tests of the new functions alone. Of the rate-limit tests 16 of 17 failed (the seventeenth is the control). The heavy pages: 10 of 10 failed in the Cloudflare adapter (the first by its assertion, the 13 s of requests ran past the 90 s of the test, and the eight after it timed out in the same browser) and 6 of 7 in the local adapter (captures of 30 to 303 MB as JSON; the seventh passes on the old code too). With the fix all pass.
- In that run on the old sources two tests of finding 25 used the real `fetch` for two invented host names (the old code does not know the new option). Both names do not exist (checked by a name lookup), so nothing was requested from any site.
- Four older tests were changed on purpose: three of the HTML reader that named the old encoding rule or the old text of the in-page script, and the "huge page" of `report.test.ts`, which is now a page within the limits of a capture (1,900 requests).

### The heavy pages, measured (step 8 of the session)

- One harness (git-ignored, under `local/`) took every page and every synthetic input of the reproduction scripts of these findings, with the review's headline numbers and with variants of its own, through the adapter the reproduction used: 743 cases, among them 172 pages through both browser adapters, 46 pages in parallel mixes, 33 quick checks and 491 synthetic captures or direct calls; 253 are the helper's own variants (pages that replace the methods the scripts use, floods from an iframe or a web worker, inputs exactly at the limits). Run twice on the code of the branch; 716 of 743 cases gave the same result both times.
- Capture as JSON over 2 MB: 0 in both runs. The largest capture an adapter produced: 969,774 characters (a page that failed with `page-limit`).
- Building and checking the report over 1 s of CPU, on the path of the product (page, capture, report): 0 in both runs. The slowest: 438 ms (1,802 requests to 1,800 unknown hosts).
- Reports with schema problems: 0. The crafted site of finding 25: 45 requests with the trace request (53 without the budget), an ordinary site 6.
- Over 1 s of CPU were only direct calls of single functions with inputs that no capture can hold any more (27 in each run: 100,000 and more requests, links with addresses of 100 KB and 1 MB, a title of 50 MB), and, in the runs under load, the HTML reader of the quick check on three or four synthetic pages of 2 MB (1.1 to 1.3 s; 0.2 to 0.7 s when measured alone). The HTML reader was not changed in this session except for links and the encoding.
- A flood of requests ends as `page-limit` in 0.4 to 2.6 s when the page is alone (the hard limit is 20 s) and in 7 to 10 s beside other floods. An ordinary page beside two floods in the same browser (three scans, as many as the queue runs) was captured as usual every time.

### Saved captures analysed again (no site visited)

- All 287 saved captures under `local/` (219 of real sites, 68 of our own fixture pages), reports built with the code of `main` and with the code of the branch; a script assigned every single change to its cause: 0 unexplained, no state changed.
- Every report changed in exactly one place, the new field `truncated` (finding 61): in 285 it says that nothing is cut; in 2 (both captures of one site, whose Impressum has more than 100,000 characters of text) it names `impressum-text`. No finding, no measure, no service and no link changed in any report.
- The limits themselves change no saved report: 240 request addresses in the saved captures are longer than 2,000 characters and are now analysed cut; the report showed them cut at 300 characters before and after.
- `npm run scan:local -- --reanalyze` on the run of fix-a3: the 32 result files are identical. `npm run report:check`: 30 of 30 reports valid.

### Merge condition of fix-a4 (session message)

- Findings 4, 8, 9, 10, 11, 12 and 13 fixed, each with a test: yes (above).
- Step 8 on every heavy page: yes, 0 captures over 2 MB and 0 reports over 1 s of CPU on the path of the product, in both runs of 743 cases.
- `npm test` and the integration tests pass completely, one after the other: yes. `npm test` 1,258 of 1,258 (1,196 before); `npm run test:integration` 83 of 83 in Chromium (76 before) and 41 of 41 in the worker project (31 before). `npm run typecheck`: no errors.
- Every change in the reports is explained: yes, 287 changed reports, all by the new field, 0 unexplained.
- No secrets, addresses or names of sites, no data of real Impressum pages, no review file and no reproduction scripts in git: yes. 180 search strings (hosts and names of `local/sites.txt` and `local/sites-v1.txt`, the Impressum values of the 30 sites, the reviewers' values) and the value in `worker/.dev.vars`: 0 hits in the 342 tracked files, in the added lines of the branch's commits and in their messages. No tracked path and no tracked line names the review folder or its scripts. `git ls-files local` is empty.

Result: merged into `main` with `git merge --no-ff`.

### Not done, on purpose, and what the measurement showed beside the condition

- The other findings of the review (among them 26, 55 and 57, which the measurement touched: a page can still give the scripts false values; two hosts that differ only in a quote sign get the same finding id).
- A page over the request limit gets a failed report, not a report from its first 2,000 requests (question for Fedor in the report of this session).
- A page that opened WebSocket connections in bursts kept its tab open for up to 38 s although the hard limit is 20 s (the helper's own variant, 2 of 3 runs). With four scans in one browser, three of them floods, the ordinary page failed with a timeout in 3 of 4 runs; the queue runs at most three. Both are in `docs/backlog.md`.
- A long address is kept cut without a mark in the report (the report shows addresses cut at 300 characters anyway).
- A page whose text and links cannot be read (it blocks the browser's script) still gives a `complete` report with the mandatory information "nicht geprüft" and no notice; that was so before this session.
- The new report values are not designed (`docs/report-schema.md`, item 17).

## fix-a5: the fifth polishing session after the review of stage A (24.11.2026)

Branch `fix-a5`, **merged into `main`**. Session time: about 50 minutes (13:19 to about 14:10). No Cloudflare, no deploy, nothing pushed, no site visited: everything ran on the laptop (unit tests, the local D1, the local Chromium against pages on 127.0.0.1, the saved captures). One helper (Sonnet) rewrote the docs for finding 93.

Fedor's answers before the start (in `docs/decisions.md`): a page with more than 2,000 requests stays "Prüfung abgebrochen" without findings (its look in B2); the daily limit of 15 stays until Turnstile; the CPU of the quick check's HTML reader is measured on Cloudflare before the launch (`docs/backlog.md`).

### What was done

- Privacy. Finding 90: page addresses in the stored report keep scheme, host and path; query, fragment, user name and password and a session id in the path are dropped. Kept on purpose: `family` and `display` of a Google Fonts stylesheet (the fix needs the font names) and the page selectors of a legal link on "/" or a script (`?page_id=7`), reasons in `docs/decisions.md`. Finding 91: the rate limit stores one row per visitor and UTC day with the visitor's state encrypted and padded (migration `0004_rate_state.sql`); no time of a visitor is stored in plain form, so nothing joins with the creation time of a scan; the entry of 23.11.2026 that said there was no link is corrected, and what still links (restores minute by minute, a day with a single visitor) is written down. Finding 89: every start counts against a start budget of 20 per hour and 60 per UTC day before the cache lookup; a start beyond it gets 429 `limit: starts` for any address and writes nothing.
- Finding 93: the tracked docs no longer carry findings about single sites; a label "Site NN" stays only next to plain numbers or in a list of a sample. The history is not rewritten.
- Browser budget. Finding 47: the browser closes as soon as no full check runs and the next waiting job would get the quick check. Finding 49: the time of a closed browser counts from its own launch. Finding 50: acquire and connect apart; a failed connection is tried once more, and a session that still cannot be connected counts with its keep-alive of 20 s. WebSocket item of the backlog: in the Cloudflare adapter a socket that Chromium refused before creating it counts against the request limit, and the unused `Log` domain is off.
- Queue and D1. Finding 32: a failed name lookup during a check (resolver error, the subrequests used up) is a failed check of our own, not `not-allowed`. Finding 80: "Unter http:// nicht erreichbar" and `unreachable` only for a failed connection, never for our own failure. Finding 42: a partial index of the scans in progress for the hourly cleanup (migration `0005_scans_in_progress.sql`). Finding 44: the report is written with two more tries; then the scan is our error, and an error D1 does not take is written by the queue's next alarm a minute later. Finding 46: the day cap is read from the queue's storage first; after it every start gets 503 without any D1 read or write. Finding 100: an exception of the Impressum tab fails only the Impressum.
- Finding 31: a unit test of the production queue object `ScanQueueObject` (stub of `cloudflare:workers`, fakes of Browser Run, the capture and the trace page; the start, the queue, the drain, the report and the local D1 are the real code).
- The decisions in `docs/decisions.md`, the open points in `docs/backlog.md`, the new tables and numbers in `docs/d1.md`.

### Tests

- New tests from the review's reproduction scripts: `scanner/test/page-address.test.ts` (90), `scanner/test/own-failures.test.ts` (32, 80), `worker/test/privacy-limits.test.ts` (89, 91, 46), `worker/test/queue-object.test.ts` (31, 46, 47, 49, 44, 50), `worker/test/queue-d1.test.ts` (44, 42); in the local Chromium a WebSocket flood page in `worker/test/integration/heavy-pages.test.ts` and two failing Impressum tabs in `worker/test/integration/cdp-capture.test.ts` (100).
- Run against the code of `main` (a separate worktree of `main` with the new test files; only the two new stand-alone modules and the stub of `cloudflare:workers` were added so that the files load): scanner 8 of 16 failed, worker 17 of 20, integration 3 of 4. Every finding has at least one failing test (90: 3, 32: 4, 80: 1, 89: 3, 91: 2, 46: 3, 47: 1, 49: 1, 50: 2, 44: 4, 42: 1, 100: 2, WebSocket: 1). The passing ones are controls, tests of the new module alone, and the basic run of the object for finding 31, which was a missing test and no defect. On `main` the review's cache probe got 50 of 50 answers, now 14; the six refused starts after the day cap wrote 8 rows each, now 0. With the fix all pass.
- Older tests changed on purpose: the rate-limit tests read the decrypted state instead of `rate_daily` and `rate_events` (the behaviour they check is unchanged); the budget test counts the new table and index rows, and a slot refused by the hour or the day now writes one row (the start counts); two tests of the http check and the quick check give a refused connection as Node's `fetch` reports it (with its cause); the integration case "closed port" uses a port that was really closed, because port 1 is refused by `fetch` itself (now a manual check, finding 80).

### Measured

- WebSocket flood page through the Cloudflare adapter on the local Chromium (the harness of fix-a4, one run each): before 39.3 s, `timeout`, 668,119 protocol messages (332,400 `Network.webSocketClosed` of sockets never created, as many `Log.entryAdded`); after 0.95 s, `page-limit`, 9,180 messages.
- D1 rows written per day at 80 scans and 80 cached answers: 28,642 at the caps of the report, 5,122 at the median, within Fedor's 33,333 (`docs/d1.md`). The hourly cleanup reads by the new index: 3,000 finished scans and one stuck, fewer than 10 rows read (3,000 before).

### Saved captures analysed again (no site visited)

- All 287 saved captures under `local/` (219 of real sites, 68 of our own fixture pages), reports built with the code of `main` and of the branch; a script assigned every changed value to its cause: 0 unexplained.
- Reports that changed: 180 (161 of real sites, 19 of fixture pages), all by finding 90: 990 request addresses and 407 initiator addresses of the evidence lost their query, 5 Impressum links, 5 Datenschutz links and 5 Impressum addresses their fragment. No state, finding, service or plan changed.
- Findings 32 and 80 change no saved report (no saved capture failed in a name lookup; a saved http check keeps its recorded outcome). `npm run report:check`: 30 of 30 reports valid.

### Merge condition of fix-a5 (session message)

- Findings 31, 32, 42, 44, 46, 47, 49, 50, 80, 89, 90, 91, 93 and 100 fixed, each except 93 with a test: yes (above).
- `npm test` and the integration tests pass completely, one after the other: yes. `npm test` 1,296 of 1,296 (1,258 before); `npm run test:integration` 83 of 83 in Chromium and 45 of 45 in the worker project (41 before). `npm run typecheck`: no errors.
- Every change in the reports is explained: yes, 180 changed reports, 1,412 changed values, 0 unexplained.
- No secrets, addresses or names of sites, no data of real Impressum pages, no review file and no reproduction scripts in git: yes. 180 search strings (hosts and names of `local/sites.txt` and `local/sites-v1.txt`, the Impressum values of the 30 sites, the reviewers' values) and the value in `worker/.dev.vars`: 0 hits in the 352 tracked files, in the added lines of the 11 commits of the branch and in their messages. No tracked path and no tracked line names the review folder or its scripts. `git ls-files local` is empty.

Result: merged into `main` with `git merge --no-ff`.

### Not done, on purpose

- The small findings about the honesty of the report, finding 75, "Feld B2" and the rest of the review: the sixth polishing session (Fedor).
- The local Playwright adapter can still keep one kind of page (a loop of large `data:` fetches) past 20 s; it is for development only and costs no browser minutes (`docs/backlog.md`).
- New values for B2: the answer 429 with `limit: starts`, and 503 `daily-limit` also for an address with a cached report.

## fix-a6: the sixth and last polishing session after the review of stage A (24.11.2026)

Branch `fix-a6`, **merged into `main`**; then the brief on `main` (a commit of its own). Session time: about 1 hour (14:12 to about 15:15). No Cloudflare, no deploy, nothing pushed. The local browser visited 5 of the 30 test sites once (homepage and Impressum, 14:37 to 14:38, for "Feld B2"); everything else ran on saved captures and on pages on 127.0.0.1. Two helpers (Sonnet): one deleted strategy (b) and the A2 lab in a separate worktree (its branch was merged into `fix-a6`), one did the blind check of the system detection.

Fedor's answers before the start (in `docs/decisions.md`, the review with Turnstile in `docs/backlog.md`): "heute ausgelastet" after the daily limit also for a cached report; 20 starts per hour and 60 per day per visitor with cached answers, until Turnstile; the slow page of the local adapter stays.

**Stage A is finished**: the six polishing sessions fixed the review's findings named for them; the rest is in `docs/backlog.md`, one line each.

### What was done

- Honesty of the report. Finding 26: axe runs in an isolated world of the main frame in both adapters, so a page cannot give it a false result. 63: first party are only the requested and the final address. 66: a main document that is not HTML is a failed check (`not-html`). 70: "Drei Dinge" by risk first. 77: a header that has no effect or weakens the protection does not count (Referrer-Policy weaker than the default, Permissions-Policy that allows everything, CSP without directives, HSTS with a repeated directive; a CSP meta element only in `<head>`). 79: the redirect is a manual check when the page ended on http://. 81: "Sicherheits-Header" is manual when a header is undecided. 83: a large iframe gives a manual check and no "erfüllt"; a noticeable frame with almost nothing checked makes the part "nicht geprüft".
- Small findings, each under 15 minutes with a test: 67 (the evidence of a confirmed finding shows a request that reached the service), 68 ("Kleinster Textkontrast" without a value is "nicht geprüft"; "Bilder mit Beschreibung" with "0 von 0" stays "erfüllt" by Fedor's answer of 24.11.2026, question in the report), 69 (reason and status of the manual redirect check), 82 (`scan.stopReason`).
- Finding 75 as a step of its own: one strong signal names the system only when it is a header, the generator or the final host; otherwise two pieces of strong evidence, every different file of the system that the site served counting once; only answered requests count; `csrfConfig`, `salesChannelId` and `/bundles/storefront/` are weak.
- "Feld B2": the axe run records the field (4 × 3 grid over the whole page) of every example element and, per other host, of the elements that load its files; the report gives each finding the field of its first example or element.
- Strings of the page (28, 52, 53, 58, 59): only web addresses in `evidence.via`; the e-mail quote of a link is the address, with `source`; link addresses http(s) without user name and password, null instead of shortened; every string well formed and without controls; the schema marks every such field as untrusted, and `docs/report-schema.md` has the rules for stage B in a section of its own.
- Finding 99: strategy (b) and the A2 lab deleted; the SSRF integration test runs on the production queue object, and the A3 check of the accessibility fixture pages on the Cloudflare adapter is a test (16 cases, the same counts with axe in the isolated world).
- Finding 97 in part: the two timing tests of the HTML reader on 2 MB pages took 1.0 to 2.3 s while the whole suite ran (0.33 to 0.54 s alone, the same with the reader of `main`); they now compare with an ordinary page of the same size and take the fastest of up to three tries.
- Decisions in `docs/decisions.md`, every finding of the review not fixed in stage A in `docs/backlog.md`, five German drafts in `docs/content-drafts.md`, the new values in `docs/report-schema.md`, the rule of the system in `docs/cms-fingerprints.md`.

### Tests

- New: `scanner/test/report-honesty-a6.test.ts` (30), `platform-honest.test.ts` (8), `untrusted-strings.test.ts` (30), `field-b2.test.ts` (3), `worker/test/lab-removed.test.ts` (2); in Chromium `scanner/test/integration/hostile-a6.test.ts` (7, local adapter) and 7 cases in `worker/test/integration/cdp-capture.test.ts` (Cloudflare adapter), pages in `scanner/test/integration/hostile-a6-pages.ts`.
- Run against the code of `main` (a separate worktree with the new test files): 65 of the 73 unit tests failed, at least one for every finding (26 in Chromium; 28: 6, 52: 4, 53: 1, 58: 1, 59: 16, 63: 2, 66: 4, 67: 1, 68: 1, 69: 5, 70: 1, 75: 8, 77: 6, 79: 1, 81: 1, 82: 1, 83: 2, 99: 2; "Feld B2": 2); the 8 that passed are controls. In Chromium 6 of 7 failed in each adapter: the four pages that try to fake axe (26), the CSP meta element in `<body>` (77) and "Feld B2"; the honest page passed (the control). With the fix all pass.
- Older tests changed on purpose: the referrer meta value `always` (= unsafe-url) no longer counts, a CSP meta element in `<body>` is not read, five platform cases have two files of the system instead of one, the e-mail quote of a mailto link is the address, the found fields carry `source`, the example of axe has a `field`, and the fake axe of the heavy page of fix-a4 no longer runs (both adapters now report the pinned axe-core).

### Blind check of the system (finding 75)

- One helper saw only the saved homepage of each of the latest 30 captures (HTML, headers, the requests with their status, screenshot), never a result of the scanner, and named the system with its evidence. Compared by a script with the scanner of the branch.
- Named by the scanner 26, different from the reviewer 0 (WooCommerce 4 of 4 the same, Shopware major version 4 of 4 the same). "unbekannt" 4, as before the change; the reviewer called all four "other". On all 287 saved captures no detected system changed.

### "Feld B2" on the test pages and on 5 sites

- A page with three elements at known places: the image without alt in A1, the grey text in B2, the iframe of another host in D3, through both adapters.
- Local run of 5 sites (into `local/fix-a6/`): 5 of 5 captured; axe examples with a field 42 of 42; accessibility findings with a field 5 of 5, manual checks 5 of 8; third-party findings 0 of 7 and hints 3 of 13 (a font or a script loaded from the head has no element with a box: `docs/backlog.md`); 5 of 5 reports valid.

### Saved captures analysed again (no site visited)

- All 287 saved captures (219 of real sites, 68 of our own fixture pages), reports built with the code of `main` and of the branch; a script assigned every changed value to its cause: 0 unexplained.
- Every report changed by the new field `scan.stopReason` (82). Besides: 81, 145 reports (111 of real sites, all captures without the meta tags of the page) go from "teilweise" or "nicht erfüllt" to "bitte manuell prüfen" for the headers; 52, `source` on 194 found fields of 60 reports; 28, 65 initiator addresses (`about:`, `blob:`) of 27 reports become null; 77, one site whose Referrer-Policy is `no-referrer-when-downgrade` (7 reports) has one counted header less; 58, 3 HTML snippets lose a zero-width space; 70, 23 reports of fixture pages put the missing Impressum link first in "Drei Dinge"; 68, 2 fixture pages without text get "Kleinster Textkontrast" "nicht geprüft".
- No state, finding id, service or system changed. `npm run scan:local -- --reanalyze` on the run of fix-a3: the fields and systems as before. `npm run report:check`: 30 of 30 reports valid.

### Merge condition of fix-a6 (session message)

- Findings 26, 28, 52, 53, 58, 59, 63, 66, 70, 75, 77, 79, 81, 83 and 99 fixed, each with a test: yes (above).
- Blind check of finding 75: yes, 26 named systems, 0 different from the reviewer; "unbekannt" 4, as before.
- `npm test` and the integration tests pass completely, one after the other: yes. `npm test` 1,326 of 1,326 (1,296 before); `npm run test:integration` 90 of 90 in Chromium (83 before) and 63 of 63 in the worker project (45 before). `npm run typecheck`: no errors. Before the timing tests were changed (finding 97), five full runs of `npm test` failed only in them (and once in a 5 s timeout of a D1 test); every file passed alone.
- Every change in the reports is explained: yes, 0 unexplained values.
- No secrets, addresses or names of sites, no data of real Impressum pages, no review file and no reproduction scripts in git: yes. 180 search strings and the value in `worker/.dev.vars`: 0 hits in the 350 tracked files, in the added lines of the 13 commits of the branch and in their messages. No tracked path and no tracked line names the review folder or its scripts. `git ls-files local` is empty.

Result: merged into `main` with `git merge --no-ff`.

### The brief (a commit of its own on `main`)

- `<architecture>`: `worker/` is two Workers (the API Worker without browser code, the scan Worker with only the queue object); the checks run in one Durable Object in the EU jurisdiction with strategy (a), which also runs the start, the queue and the scans in its alarm; a new block "Limits from the measurements" (Worker CPU, browser time and the day caps of 540 s, 80 full checks and 150 scans, subrequests, D1 rows, the limits per visitor, the limits of a page).
- `<stage_b>`: a line that every B session follows the section "Strings of the scanned page" of `docs/report-schema.md`.
- Unchanged: owner decisions, goals, the merge conditions of stage B, and the rest of the brief (also its log and the status line at the top).

### Not done, on purpose

- The findings of the review that no session named (`docs/backlog.md`, one line each).
- "Bilder mit Beschreibung" with "0 von 0" (finding 68, owner decision); the field of a finding about a font or a script from the head; the new report values are not designed.

## B1 part 1: app skeleton, fonts, header and footer, visual check, home page (24.11.2026)

Branch `b1-home`, **not merged** (the merge is part of B1 part 2, by the session message). Before the branch, a commit of its own on `main`: the status line of the brief ("Stage A: done (24.11.2026). Stage B: in progress") and two log entries. Session time: about 25 minutes (about 15:22 to 15:47). No Cloudflare, no deploy, nothing pushed, no test site visited, no helpers.

Fedor's answers to the three questions of fix-a6 are in `docs/decisions.md`: "Bilder mit Beschreibung" without images stays "erfüllt" and the report shows "keine Bilder" (the text is a draft in B3); a finding without a field shows no "Feld" label, and finding the elements that use a font is stage D (`docs/backlog.md`); the brief's status line and log are updated.

### What was done

- `web/` as the third workspace: Next.js 16.4.6 with static export, React 19.3.1, TypeScript strict (the base config with bundler resolution), Tailwind CSS 4.3.5 without preflight, the values of `design/tokens.css` as theme variables (`web/app/globals.css`), a unit test that compares every token with its variable.
- Fonts: Barlow 400, 500, 600 and Barlow Semi Condensed 500, 600 with `next/font/local`, latin WOFF2 files of Fontsource 5.3.0 in `web/fonts/` with the OFL license. The built page preloads them from its own host.
- Header and footer as shared components (width 1320 or 1240 px, a slot for the right side of the header).
- Home page in its final state as in `design/reference/start.html` with reduced motion: the drawing with every line drawn, layer 1 highlighted (`aria-pressed`), its note shown; the title block with the address field; the form sends nothing (submit button, `noValidate`). No motion and no layer switching yet.
- Commands: `npm run build:web`, `npm run visual` (builds, then compares; `-- --only start`, `--reference-only`, `--google-fonts`), `npm run preview` (builds, then serves `web/out` on http://127.0.0.1:3000/). `npm run typecheck` includes `web/` (with `next typegen`). Next.js telemetry is off for these commands.
- Decisions in `docs/decisions.md` (preflight, tokens, fonts, the rules of the visual check, the button, the final dash state, telemetry, header and footer), open points in `docs/backlog.md`.

### The reference at 390 px (step 5)

- `design/reference/start.html` at 390 px: no horizontal scrolling, no text outside the viewport, no cut-off text, no overlapping text boxes, by the layout check of `npm run visual` and by eye on the screenshot. Nothing is excluded from the comparison.
- Observation, no fault: the drawing is scaled to 326 of 600 units, so its texts are 5.4 to 7 px high at 390 px (the same in the app, since it is the same drawing).

### Numbers against the conditions of the session message

- Difference from the reference: start 1440 px 0.000 % (0 of 2,095,200 pixels), 390 px 0.000 % (0 of 1,112,280); the strict count without threshold and with anti-aliasing is 0 as well; both screenshots have the same size (1440 × 1455 and 390 × 2852). Before the drawn lines got the final dash state, the share was already 0.000 %, the strict count 0.09 % and 0.25 % (the corners of the drawing). Fitting took about 5 of the allowed 45 minutes.
- Requests of the built page to other hosts: 0 in the visual check at both widths. A separate run (5 s wait, scrolling, typing an address, Enter, hover) made 26 requests at both widths, all to 127.0.0.1; Enter left the address at "/". The built files contain no "googleapis" or "gstatic"; absolute addresses appear only as strings in code (SVG namespaces, links to documentation in the error messages of React and Next.js).
- The font files: the reference with the files from Google and with the files in `web/fonts/` gave 0 different pixels at both widths.
- `npm test`: 1,356 of 1,356 (1,326 before, 30 new in `web/`). `npm run build:web` passes. `npm run typecheck`: no errors. The integration tests were not run (no change in `scanner/` or `worker/`). `git ls-files local` is empty.

### Not done, on purpose (part 2)

- The drawing animation, the transitions, switching the layers, keyboard and focus, the full axe-core run, the merge into `main`.

## B1 part 2: drawing animation, layer buttons, keyboard and focus, axe (24.11.2026)

Branch `b1-home`, **not merged** (by the session message: Fedor looks at the animation first). Session time: about 25 minutes (about 15:50 to 16:15). No Cloudflare, no deploy, nothing pushed, no test site visited, no helpers.

Fedor's answers to the questions of part 1 (`docs/decisions.md`, `docs/backlog.md`): the small text of the drawing stays at 390 px as in the reference; "Website prüfen" is the submit button; the German 404 page is stage C.

### What was done

- The drawing animation with the CSS of the reference: lines drawn in 1.2 s with cubic-bezier(.6, 0, .2, 1), labels, callouts and notes appear in 0.45 s (opacity and scale), 25 elements with the delays of start.html (0.2 s to 3.3 s; the last one ends at 3.75 s). Reduced motion: the final state at once, no animation and no transition.
- The four layer buttons switch the filled callout and the note (transitions of 0.2 s and 0.25 s as in the reference), state in `aria-pressed`; layer 1 on load. The state is a small React context shared by the buttons and the drawing.
- Keyboard and focus need no code of their own: native links, buttons and the field, the focus ring of the reference (3 px cyan at an offset of 3 px). They are measured (below).
- The styles moved from one file into CSS modules next to the components (step 4 of the session message, see "How the home page is built").
- Two new checks with their own commands: `npm run motion` (the animation against the reference) and `npm run a11y` (keyboard, focus by pixels, axe-core; `-- --reference` for the reference); they share `web/scripts/browser-setup.ts` and `image-diff.ts` with `npm run visual`. A unit test compares the 25 animated elements, their delays, shapes and texts with start.html without a browser. CLAUDE.md lists the web commands.

### How the home page is built

- Shared by every page: `web/app/layout.tsx` (the blueprint sheet `.paper`, `lang="de"`, the fonts) and `web/app/globals.css` (the tokens, the base rules of the reference with the focus ring). Header (`web/components/site-header.tsx` with its module: logo mark, navigation, a slot for the right side, width 1320 or 1240 px) and footer (`site-footer.tsx`, the same two widths) go to the scan screen and the report as they are; the navigation of those pages differs and gets its variants in B2 to B4 (`docs/backlog.md`).
- The drawing frame: `web/components/blueprint/sketch-frame.tsx` draws the example web page (window, browser bar, dots, address bar, lock, hero with cross, heading, text line, three cards, footer line) that start.html and pruefung.html share, with the timing each page passes; `drawing.module.css` holds the line styles of both drawings. The scan screen (B2) uses both with its own timings and adds its plotter, red marks and footer texts. The plan in the report (bericht.html) is a different drawing (blue on white, another view box) and does not use it.
- The title block ("Schriftfeld"): on the home page the grid of label and value with the address field (`web/components/home/scan-form.tsx` and its module). The report has a title block of its own with other measures and colours (`.stb` in bericht.html: six fields on white, B4); only the idea of label and value is shared, no styles.
- Home only: `home-drawing.tsx` (the dimension line, the footer texts, callouts and notes, its own `draw` and `pop`), `layers.tsx` (context and buttons), `report-features.tsx` (the three cards). `web/app/page.tsx` puts them together.

### Numbers against the merge condition of B1

- Difference from the reference with reduced motion: start 1440 px 0.000 % (0 of 2,095,200 pixels), 390 px 0.000 % (0 of 1,112,280), the same before and after the styles moved into modules.
- Motion (`npm run motion`, both widths): 25 animations in the app and in the reference, 0 differences in target, keyframes, duration, delay, easing and fill, all started at the same moment (spread 0.0 ms). Frames of the drawing with every animation paused at the same time: at 0.6, 1.4, 2.5 and 3.45 s 0 different pixels at 1440 px (604 × 453) and at 390 px (326 × 246), also in the strict count. Layer switch: 6 transitions in both with the same properties and timings; frames 0.08 and 0.16 s after the click 0 different pixels (strict count: 1 pixel at 390 px, 0.16 s); the drawing after each of the four layers 0 pixels; `aria-pressed` the same as in the reference. Reduced motion: 0 animations on load and 0 after a switch, in both.
- axe-core 4.14.1 (the pinned version of the scanner), every rule on by default (91 rules: 41 passed, the others not applicable), per width in six states (layers 1 to 4, the address field focused, with motion after the drawing finished): 0 violations. Incomplete: color-contrast on 40 elements, because the background is the grid image; measured by pixels behind the text, all 40 have the required ratio against the usual background (lowest 4.89:1, callout "1"). The reference gives the same: 0 violations, the same 40 incomplete.
- Requests of the built page to other hosts: 0 in all three checks at both widths (loading, motion, clicks, keyboard, typing, sending the form); the built HTML and CSS contain no "googleapis", no "gstatic" and no absolute address.
- Keyboard: Tab reaches all 14 controls at both widths in document order (logo, three navigation links, four layer buttons, the field, "Website prüfen", the BFSG card, three footer links), the same 14 as in the reference. Every stop has :focus-visible; the ring covers at least 1.53 times the area of a 2 px line around the control at a contrast of at least 3:1 between focused and unfocused (median 5.69:1; on the white button "Website prüfen" 4,089 pixels at 1440 px for 2,676 needed; on the address field 6.59:1). Layer buttons by Space and Enter: `aria-pressed` and the note follow; Enter in the field and Enter or Space on the button keep the address at "/".
- `npm test`: 1,358 of 1,358 (2 new in `web/`). `npm run build:web` passes. `npm run typecheck`: no errors. Integration tests not run (no change in `scanner/` or `worker/`). `git ls-files local` is empty.

### Observations, no fault of the port (`docs/backlog.md`)

- Right after Tab the browser scrolls a control only until the control itself touches the edge of the window; the part of the ring outside it is then hidden at that edge (1440 px: layer buttons 3 and 4 and "Website prüfen"; 390 px: layer button 4). The reference behaves the same. Question to Fedor in the report.
- Where text crosses a 1 px line of the grid, the contrast at those pixels drops to 2.48:1 at the lowest, for 0.58 % (1440 px) and 0.80 % (390 px) of the background pixels behind text; the same on the reference.
- `package-lock.json` has an uncommitted change that was there before the session (`"peer": true` on five optional packages, written by npm 11); it is in no commit.

## B2 part 1: merge of B1, the scan screen with the example of the reference (24.11.2026)

Branch `b2-scan`, **not merged** (by the session message: Fedor looks first). `b1-home` is merged into `main` (05f9370, a real merge) after the checks of B1 ran again on the branch. Session time: about 45 minutes (about 16:35 to 17:20). No Cloudflare, no deploy, nothing pushed, no test site visited, no helpers.

Fedor's answers after B1 part 2 (`docs/decisions.md`): `scroll-margin: 8px` on the controls, a deviation from the CSS of the reference; the checks run on the branch right before a merge. Fedor's rule for the scan screen: no made-up progress run by a timer.

### What was done

- `package-lock.json` (step 1): npm 11.12.1, bundled with the pinned Node 24.15.0, writes `"peer": true` on five optional packages. From the committed file the first `npm install` gives a third variant (six bundled packages of `@tailwindcss/oxide-wasm32-wasi` marked extraneous); the second and every later run (four runs, and once more after `npm ci`) write exactly the uncommitted change and leave it unchanged. `npm ci` passes; version, resolved and integrity are the same for all 280 entries. Committed on `b1-home` as a commit of its own (e521bbd); after `npm install` the working tree stays clean.
- B1 checks on `b1-home` (step 2), then the merge: numbers below.
- `scroll-margin: 8px` on links, buttons and fields (step 4); `npm run a11y` counts a focus ring past the edge of the window right after Tab as an error (shown: without the margin it finds 4 cut rings on the home page and exits with 1).
- The reference at 390 px (step 5): `design/reference/pruefung.html` has no sideways scrolling, no text outside the window, no cut-off text and no overlapping text boxes, by the layout check of `npm run visual` and by eye; with motion, at 12 moments from 0.35 to 8 s, it does not scroll sideways at 390 or 1440 px. Nothing to report; the small text of the drawing is 5.4 px high at 390 px, as on the home page.
- The scan screen (step 6, `web/components/scan/`): `ScanScreen` with the header ("Prüfung abbrechen", the shared `HeaderAction`), the heading, the plotter (`SketchFrame` with the timings of pruefung.html, rail and carriage, code mark, footer texts, the red marks, the pen), the "Messprotokoll" (time bar, eight steps), "Fertig. Ihr Bericht ist gezeichnet." with "Bericht öffnen", and the footer; CSS modules with the keyframes and reduced-motion rules of the reference. The example of the reference (domain, steps, marks, summary, the times of its compressed run) is one module, `example-scan.ts`; its page `/pruefung/beispiel` is built only for the checks (`page.example.tsx`, `WC_EXAMPLES=1`); the production build has no such page and fails if "roesterei-muster" gets into `web/out` (shown: exit 1 with the page renamed to `page.tsx`). The form of the home page is unchanged.
- `npm run visual`, `motion` and `a11y` check the scan screen (step 7); they build with the example pages. `npm run preview:examples` serves that build. Unit tests: the 41 timed elements of pruefung.html with their delays and durations, the time bar, the shapes, the label of the drawing and every text of the page; only the example page imports the example data.

### Numbers against the conditions of the session message

B1, on `b1-home` before the merge:
- Home against start.html with reduced motion: 0.000 % at 1440 px (0 of 2,095,200) and 390 px (0 of 1,112,280). Motion: 25 of 25 animations without difference, frames at 4 moments and the layer switch 0 pixels. axe 0 violations. 14 of 14 controls by Tab with visible focus. 0 requests to other hosts. `npm test` 1,358 of 1,358, typecheck and `build:web` pass. Merged.

B2 part 1, final run on `b2-scan` (all checks one after the other on the last code):
- Scan screen against pruefung.html with reduced motion: 0.000 % at 1440 px (0 of 1,736,640) and 390 px (0 of 755,430), also 0 in the strict count; same page size. Home still 0.000 % at both widths (0 pixels).
- Motion: 44 of 44 animations of the scan screen without difference in target, keyframes, duration, delay, easing and fill, all started together, at both widths (home 25 of 25). Frames of the whole scan screen at 12 moments (0.35 to 8 s): 0 different pixels at both widths, also in the strict count; no sideways scrolling at any moment. Home: 0 pixels at its 4 moments; layer switch 0 pixels (strict count 23 pixels in one frame, 0.08 s after the click). Reduced motion: 0 animations on both pages at both widths.
- axe-core 4.14.1, every rule on by default: scan screen 0 violations with reduced motion and after every animation, at both widths (36 rules passed of 91); home 0 in all six states. Incomplete color-contrast measured by pixels: scan screen 32 elements, 0 under the required ratio against the usual background, lowest 4.89:1; home 40 elements, lowest 4.89:1 as in B1.
- Keyboard: scan screen 6 of 6 controls (logo, "Prüfung abbrechen", "Bericht öffnen", three footer links) in the order of the reference at both widths; home 14 of 14 in the order of the reference. Every stop has :focus-visible; the ring covers at least 1.59 times the area of a 2 px line at 3:1 or more (scan screen), 1.53 (home); right after Tab every ring is whole in the window on both pages (the reference home page without the margin: 3 rings cut at 1440 px, 1 at 390 px).
- Requests to other hosts: 0 on both pages in visual, motion and a11y at both widths; the built scan page and CSS contain no absolute address and no "googleapis" or "gstatic".
- `npm test` 1,363 of 1,363 (5 new in `web/`). `npm run typecheck` no errors. `npm run build:web` passes and reports no example data in `web/out`. Integration tests not run (no change in `scanner/` or `worker/`). `git ls-files local` is empty.
- Fitting to 1 %: one change (the heading as one string; 2 pixels before). About 15 minutes went into the motion check itself (the 1 px borders of the reference, `docs/decisions.md`).

### Observations (`docs/backlog.md`)

- In the middle of the run (3.3 s) the steps that have not lit up are at opacity 0.32: contrast 2.17 to 2.49:1, in the app and the reference alike; axe leaves them "incomplete" (the grid behind the panel).
- In the reference "Bericht öffnen" is in the Tab order while it is invisible (until 7.4 s); the example page keeps that, the real page of part 2 should not.
- The scan screen needs a title; "Prüfung läuft, Website-Check DE" is a draft.

### How to look at it

- `npm run preview:examples`, then http://127.0.0.1:3000/pruefung/beispiel (stop with Ctrl+C); the reference `design/reference/pruefung.html` beside it. With reduced motion switched on in the system the page shows the final state at once.
- `npm run preview` is the production build: there `/pruefung/beispiel` gives 404.

## B2 part 2: the form starts a scan, the real scan screen, "Prüfung abbrechen" (24.11.2026)

Branch `b2-scan`, **not merged** (session message: B2 has three parts, the merge condition is part 3's). Session time: about 1 hour 15 minutes (17:58 to 19:12). No Cloudflare, no deploy, nothing pushed, no listed site opened: every scan ran against fixture pages on localhost. One helper (Sonnet), a read-only review of the code: no deadlock, no cancelled job that could still capture, no token that cancels another visitor's scan; 11 points, 9 fixed (among them: a job a run had taken but that still waited for the browser could not be cancelled; the form stayed dead after "Zurück"; a modifier click cancelled the scan; "Bericht öffnen" was focusable while its panel waited invisible), 2 rare races and the missing visitor limit of the cancel call in `docs/backlog.md`.

Fedor's answers to the three questions of part 1 and his rules for part 2 are in `docs/decisions.md` (owner decisions of 24.11.2026, B2 part 2); the technical decisions of the session follow them in the technical section.

### What was done

- API (`worker/`): `POST /api/scans/{id}/cancel` with the visitor's cancel token, answered 204 whatever the queue did. The start hands out a token; a start answered from the cache with a scan that waits or runs joins it with a token of its own. The queue keeps the tokens with the job and removes it only when the last token is gone and it has not started; cancel, join and the start of the next job run one after the other, and the D1 write of a cancel happens inside that order. A cancelled scan is `error` with the reason `cancelled`. The status carries `displayHost`.
- Report (`scanner/`): `scan.requests` (`total`, `thirdParty`), optional in schema v1.
- Form (`web/components/home/scan-form.tsx`): starts the scan, keeps address and token in the tab's sessionStorage, leads to `/pruefung?id=…`; one temporary message for every refused start.
- Scan screen (`web/app/pruefung/page.tsx`, `web/components/scan/live-scan.tsx`, `web/lib/scan-view.ts`): polls every 2 s (not while the tab is hidden); in the queue the place, then "läuft", then the report: the rows with its numbers light at once, the marks of its priorities, the summary, "Bericht öffnen" to `/bericht?id=…`. Before the report: waiting rows with the names of the steps at 5.15:1, no tick, no number, no mark, no link to the report. Drawing, pen and carriage at 0.68 of the reference's times (pen ends at 4.96 s); the time bar in real time from the scan's start, never at the end without the report. One `role="status"` line from the first paint. The report is validated with the scanner's validator in the browser; strings of the site and the visitor are text in `<bdi>`. `noindex` by meta element and `X-Robots-Tag`. The example page `/pruefung/beispiel` keeps the values and times of the reference.
- Local path: `npm run dev:local` (the production build served by the API Worker with Workers Static Assets, both Workers on plain `wrangler dev` with the local Chrome, a fresh local D1, three fixture sites of an invented business); the end-to-end test `worker/test/integration/scan-screen-dev.test.ts`; `npm run check:scan` for the real screen in its three states.
- Docs: `docs/d1.md` (requests of one scan screen), `docs/content-drafts.md` (drafts of part 2), `docs/backlog.md` (part 3 and the B5 item: our site passes our own check), `CLAUDE.md` (the two new commands).

### Numbers against the conditions of the session message

- Step 1 and 4, end to end on local `wrangler dev` with the local Chrome (fixture site): home → form → `/pruefung?id=…` → "Die Messung ist fertig" → "Bericht öffnen" → `/bericht?id=<id>`: passes; the scan took about 4 s, rows "Seite aufgerufen", "{n} Anfragen aufgezeichnet", "Impressum gefunden, unter /impressum", "Pflichtangaben gelesen, Anschrift, E-Mail, Handelsregister, USt-IdNr." from the report. Cancel in the queue (one scan at a time, a slow site running): the waiting scan shows "Platz 1", "Prüfung abbrechen" sends the cancel (204) and leads home, the scan is `error`, its fixture site got 0 requests, the running scan ended `complete`. 2 of 2 tests, about 50 s.
- Step 3, cancel tests: queue core 9 new tests (a cancelled scan: the run starts 0 jobs and 0 browsers; a joined scan stays and runs; a running scan answers "running" and ends normally; a job the run took that still waits for the browser is cancelled, its capture never runs, the browser is closed; wrong tokens change nothing; a job of older code without tokens is not cancelled by a joining visitor; a join and a take at the moment of a cancel wait and find the scan gone; a half cancelled job left by a lost run is dropped; at most 50 tokens). The production queue object with the local D1: 4 new tests (0 browsers for a cancelled scan and a new scan for the same address afterwards; a joined scan runs to its report; a running scan is not stopped; wrong or malformed requests change nothing). The API route: 3 new tests (204 without body, refusals before the queue, 503 without the queue).
- Step 5, the example page against the reference (`npm run visual`, `npm run motion`): scan screen 0.000 % at 1440 px (0 of 1,736,640) and 390 px (0 of 755,430), home 0.000 % at both widths; 44 of 44 animations without difference, frames at 12 moments 0 pixels at both widths; home 25 of 25, layer switch 0 pixels.
- Step 5, the real scan screen (`npm run check:scan`), queued, running and ready, at 1440 and 390 px: axe-core 4.14.1 0 violations in all 6 states; contrast by pixels where axe could not decide (24 elements waiting, 35 ready): 0 under the required ratio against the usual background, the lowest 5.15:1 for the waiting rows and 4.89:1 for the mark "1" (as on the reference); Tab reaches every control (5 before the report, 6 with "Bericht öffnen") with the focus ring at least 1.59 times the required area at 3:1 and whole in the window; "Bericht öffnen" not in the page before the report, and with the report there at load hidden and out of the Tab order until its panel rises (visible 5 s later); reduced motion 0 animations in all states; with motion 20 animations at load, the longest 4,964 ms, the time bar the only longer one (it runs while the scan runs), after the report the longest new one ends 1.5 s after it, with the report there at load the longest 4,964 ms; the status region changed 4 times for 6 status answers (place 2, place 1, running, ready; three equal answers gave no change); the status asked 2.0 s apart at the shortest. Requests to other hosts: 0 in visual, motion, a11y and check:scan.
- `npm run a11y` (home and example): axe 0 violations, 14 of 14 and 6 of 6 controls in the order of the reference, every ring whole in the window.
- `npm test`: 1,402 of 1,402 (1,363 before). `npm run test:integration`: scanner 90 of 90, worker 65 of 65 (with the 2 new end-to-end tests). `npm run typecheck`: no errors. `npm run build:web`: passes, routes `/`, `/_not-found`, `/pruefung`; no `/pruefung/beispiel` and no "roesterei-muster" in `web/out`. `git ls-files local` is empty.
- `docs/d1.md`: one status request is 1 Worker request, 1 D1 query and 2 rows read (1 request to the queue object while waiting); the report 1 query, 1 row; a scan of 30 s about 18 Worker requests and 33 rows read; at the cap of 150 scans a day about 5,000 Worker requests and 9,500 rows read.

### Not done, on purpose (part 3)

- The states without design and the end-to-end path on three sites, the merge condition of B2 (`docs/backlog.md`).

### How to walk the path yourself

- `npm run dev:local` (builds the site, then http://127.0.0.1:8787/; stop with Ctrl+C). Enter `localhost:8791` in the form and press "Website prüfen": the scan screen follows the scan (about 5 s) to "Bericht öffnen" (the report page itself is B3, so it shows the 404 page).
- The queue and "Prüfung abbrechen": start `localhost:8792` (about 10 s) in one tab, then at once `localhost:8793` in a second tab: it shows "Platz 1 in der Warteschlange"; "Prüfung abbrechen" leads home and the scan never runs.
- `npm run check:scan` and `npm run test:integration` repeat the checks.

## B2 part 3: the states without design, the end-to-end path on three sites, the merge condition of B2 (24.11.2026)

Branch `b2-scan`, **not merged** (session message: Fedor looks at the new states first; the merge is the first step of B3). Session time: about 1 hour 10 minutes (22:36 to 23:45). No Cloudflare, no deploy, nothing pushed. Three listed sites were visited locally through `npm run dev:local` (homepage and Impressum, no clicks), each twice: once on the code before the review, once on the final code. One helper (Sonnet), a read-only review of the branch: 11 findings, 7 fixed, 3 fixed in part, 1 open (`docs/backlog.md`); no leak of example data, no stored error text in the API, no markup from the scanned page.

Fedor's answers to the three questions of part 2 and his rules for part 3 are in `docs/decisions.md` (owner decisions, B2 part 3); the technical decisions follow in the technical section.

### What was done

- Step 1, the marks (Fedor's answer 1): a priority gets the mark of the design in its measured field (B2 heading, A2 subline, A3 code mark: the fields the reference names, and the same 4 × 3 grid over the drawn page), or the code mark by meaning (a third-party request made by the page's own code, the page language); any other priority gets none. Two priorities at one place share the mark ("1, 2"); the description of the drawing names the field or "im Quelltext".
- Step 2, the states without design from elements of the reference (`web/lib/scan-view.ts`, `web/lib/form-view.ts`, `web/components/home/scan-form.tsx`, `web/components/scan/`): every refused start of the form (empty field, invalid, not found, not allowed by rule, the visitor's limits by hour, day and starts, "heute ausgelastet", our errors, no answer); the scan screen for each kind of report (quick check, blocked, failed by reason, refused, almost empty page) and for a scan without a report (cancelled, the day's cap, our error, unknown, unreadable), no connection; rows "nicht geprüft" without a tick; the API status names why a scan ended (`errorReason`, a closed list). The temporary messages of part 2 are gone. Every new text is a draft (`docs/content-drafts.md`, "Session B2 part 3").
- Example pages for each state (`npm run preview:examples`): `/pruefung/beispiel/<state>` (19) and `/beispiel/formular/<state>` (11), built with the scanner's own `buildReport` from captures of the invented shop; the production build fails on a path with "beispiel".
- Step 3: the reports of all 292 saved captures built by the code of `main` and by the branch (no site visited): the only change is the new field `scan.requests` (289 with numbers, 3 `null` where third parties were not checked); both validators 292 of 292; `thirdParty` equals the sum of the services' requests in 289 of 289. `npm run scan:local -- --reanalyze` passes.
- Step 4: the end-to-end path on three sites (below).
- Step 5: the review and its fixes (an unreadable report no longer says "nicht nachgemessen", accessibility with a type axe could not check is "nicht geprüft", a block met by the quick check names no browser, the Impressum place keeps its query, a cut finding still counts, our error claims nothing about the site, a refusal of a changed address is not shown, three 404 before a scan of this tab is "unknown", the tab title follows the state, a timeout without `AbortSignal.timeout`).
- `npm run check:scan` checks every state at both widths (`CLAUDE.md`).

### End to end on three sites (step 4)

Rule written before the first run: in the order of `local/sites.txt`, the first site whose latest saved analysis shows WordPress, the first with Shopify, the first with Wix; blocked or failed ones skipped. That gave three sites, one on each of these systems. Final run on the final code, one line per site, without labels, sorted by the time to "Bericht öffnen":
- `complete`, "Bericht öffnen" after 17.5 s; 174 requests, 39 to third parties, 4 services before consent (three names and "und 1 weiterer"), 7 findings, 3 priorities, 4 manual checks: every value on the screen equals the report. Marks: priorities 1 and 2 share one code mark "1, 2" (two services requested by the page's own code); priority 3, a service requested by another service's tag, has none.
- `complete`, after 24.3 s; 227 and 220 requests, 0 services, 2 findings, 2 priorities, 3 manual: all equal. Marks: 0 (priority 1 in field D1, where the design has no mark; priority 2 without a place on the drawing).
- `complete`, after 24.9 s; 452 and 212 requests, 0 services, 1 finding, 1 priority, 4 manual: all equal. Marks: 0 (priority 1 has no place on the drawing).
- The banner time, the Impressum place and the fields on the screen equal the report on all three.
- Each report valid with our validator and with Ajv; the same screen at 390 px shows the same values; the page with the id and the status API answer `noindex`; 0 requests of our pages to other hosts. The first run (code before the review) gave the same result with other numbers of the live sites (the same marks).

### Numbers against the merge condition of B2

Brief: the scan screen differs by at most 1 % (final state with fixture data); end to end home → scan → report works for 3 sites in local development; reduced motion shows final states. Session message, at both widths:
- Example against the reference: scan screen 0.000 % at 1440 px and 390 px (0 pixels); 44 of 44 animations without difference, frames at 12 moments 0 pixels at both widths; home 0.000 % at both widths, 25 of 25 animations, layer switch 0 pixels.
- Real scan screen and form in every state (`npm run check:scan`): queued, running, ready, 17 more states of the screen, 3 sequences, 10 refused starts of the form, each at 1440 and 390 px: axe 0 violations; contrast where axe could not decide measured by pixels, lowest 4.89:1 (needs 4.5; the same lowest value as on the reference), waiting rows 5.15:1, 0 under the required ratio; Tab reaches every control (5 or 6 on the screen, 14 on the home page) in document order, ring at least 1.59 times the required area at 3:1, whole in the window; reduced motion 0 animations in every state; with motion everything but the time bar ends within 4,964 ms; every state change reached the status region once (part 2 sequence 4 changes for 6 answers, the new sequences 4 for 8, 2 for 3, 2 for 3); the form's message reached its alert region (there from the first paint) every time, the field tied by `aria-describedby`, `aria-invalid` only for the address, the focus back in the field, typing clears it.
- `npm run a11y` (home and example): axe 0, 14 of 14 and 6 of 6 controls in the order of the reference, every ring whole in the window.
- Pages with the id of a scan: `noindex, nofollow` by meta element and `X-Robots-Tag` (measured on `wrangler dev`), the API `noindex, nofollow, noarchive`.
- Requests to other hosts: 0 in visual, motion, a11y, check:scan and the end-to-end runs.
- `npm test` 1,422 of 1,422 (1,402 before); `npm run test:integration` scanner 90 of 90, worker 65 of 65; `npm run typecheck` no errors; `npm run build:web` passes: routes `/`, `/_not-found`, `/pruefung`, no path with "beispiel" and no "roesterei-muster" in `web/out`.
- No name, address or data of a test site in git: the search over 171 strings (hosts and names of both site lists, Impressum values) finds 0 real hits in the 422 tracked files, the added lines of the 23 commits of the branch and their messages; the only matches are false ones, a short part of one host name inside an identifier of our code (7 tracked files with this one, 18 places in added lines). `git ls-files local` is empty.

### How to look at the states

- `npm run preview:examples`, then http://127.0.0.1:3000/ and the addresses below, in the browser at full width and at 390 px (the device toolbar of the browser); stop with Ctrl+C.
- Scan screen: `/pruefung/beispiel` (the reference) and `/pruefung/beispiel/` + `warteschlange`, `laeuft`, `keine-verbindung`, `ohne-funde`, `impressum-auf-startseite`, `ohne-impressum`, `schnellpruefung`, `blockiert`, `zeitlimit`, `serverfehler`, `seitenlimit`, `keine-webseite`, `nicht-erlaubt`, `fast-leer`, `abgebrochen`, `ausgelastet`, `fehler`, `unbekannt`, `bericht-unlesbar`.
- Form: `/beispiel/formular/` + `leer`, `ungueltig`, `nicht-gefunden`, `port`, `nicht-oeffentlich`, `stunde`, `tag`, `starts`, `ausgelastet`, `fehler`, `keine-antwort`.
- The real path: `npm run dev:local` as in part 2.

### Not done, on purpose

- The merge into `main` (session message: first step of B3).
- Review findings left open and observations (`docs/backlog.md`, B2 part 3): the code mark trusts `via` on the site's own host (the report has no initiator type), no pending state of the form, the lead text and scale of the reference in every state, a cut list of services.

## B3 part 1: merge of B2, the upper part of the report with the example JSON (25.11.2026)

Branch `b3-report`, **not merged** (session message: Fedor looks first). `b2-scan` is merged into `main` (d86a6c3, a real merge) after its history was checked by the rule of finding 93 and its checks ran again. Session time: about 1 hour (23:49 to about 00:50). No Cloudflare, no deploy, nothing pushed, no listed site opened, no helpers.

Fedor's answers to the questions of B2 part 3 and his rules for this part are in `docs/decisions.md` (owner decisions of 25.11.2026); the technical decisions follow in the technical section.

### Step 1: the history of `b2-scan` by the rule of finding 93

- Searched: the tracked files, the added lines of the 25 commits of the branch and their messages. Two places broke the rule, both in `docs/progress.md` of B2 part 3: the end-to-end paragraph put the system, the banner time, the findings and the marks of each of the three sites next to its label, and the line of the leak search named the identifier that holds a short part of a host name.
- Rewritten before the merge (the branch was never pushed): the last two commits of the branch, which alone added these lines (15b4f0b is now 6017620, f43c6ed is now e7b0dc3); only those lines changed. The end-to-end paragraph now gives one line per site without a label, sorted by time; the leak line says "a short part of one host name inside an identifier of our code".
- After: 0 labels "Site NN" in the added lines of the 25 commits, 0 in their messages.

### Step 2: the checks of B2 on `b2-scan`, then the merge

- `npm run check:scan` 0 problems (every state at 1440 and 390 px, 0 requests to other hosts); `npm test` 1,422 of 1,422; `npm run typecheck` no errors; `npm run build:web` passes without example data; `npm run test:integration` scanner 90 of 90, worker 65 of 65; `npm run visual` home and scan screen 0.000 % at both widths; `npm run motion` 25 and 44 animations without difference, every frame 0 pixels, reduced motion 0 animations; `npm run a11y` 14 of 14 and 6 of 6 Tab stops in the order of the reference, axe 0, 0 problems.
- The first full run failed in `test:integration`, `visual`, `motion` and `a11y`, at the build: new files of this session, not yet committed, lay in `web/` (a type error in the report screen). With them moved out of the tree, the four checks passed on the branch as it was.
- Leak search over the full list of fix-a3 to fix-a6 plus the Impressum values and hosts of the three reports of B2 part 3 (188 strings, `local/tools/leak-check-b3.ts`): 0 real hits in the 422 tracked files, the added lines of the 25 commits and their messages; the 30 matches (13 in 6 tracked files, 17 in added lines) are all one short part of a host name inside one identifier of our code. `git ls-files local` is empty.
- Merged with `git merge --no-ff` (d86a6c3). Branch `b3-report` from it.

### Step 4: the reference `bericht.html` at 1440 and 390 px

- 1440 px: no sideways scrolling, no text outside the window, nothing cut off.
- 390 px: the page does not scroll sideways. The 62 texts outside the window all lie in the four boxes that scroll sideways inside the sheet (the tables Prüfmaße, Stückliste and Revisionen at 640 px, the Zeitschnitt at 720 px), as WCAG 1.4.10 allows for data tables. One small fault of the reference: inside the Zeitschnitt the line "Einwilligungsbanner erscheint nach 1,4 s" runs 6 px past its 720 px box (still inside the scrolling box). No deviation needed, no place left out of the comparison for this reason.

### Step 5: what was built

- `web/components/report/`: the report screen with the header of the report (navigation without "Für Agenturen", "Neue Prüfung"), the head (heading with `site.displayHost` in `<bdi>`, the three actions as buttons without behaviour, the four facts), the Prüfmaße, "Drei Dinge" with the plan (zones A to D and 1 to 3, the red marks of the design, "Feld …" captions), the Zeitschnitt A–A (rows, bars, ticks, cut, banner time, legend) and the last line of every report. `web/lib/report-view.ts` (pure functions) and `web/lib/report-texts.ts` (texts: the reference, or drafts in `docs/content-drafts.md`, "Session B3 part 1").
- Rendering by "Strings of the scanned page": every string a text node, hosts in `<bdi>`, templates filled in one pass, an unknown text id gets "Vorrangiger Punkt", no HTML from the report.
- The example: `web/components/report/example-report.json`, the scanner's `buildReport` from a capture of the invented shop with the numbers of the reference (`web/scripts/example-report-source.ts`, written by `node web/scripts/make-example-report.ts`); valid by our validator and by Ajv (unit test and at build time). Page `/bericht/beispiel` only in the example build; the production build has no such page and no "roesterei-muster".
- The marks of the plan are those of the scan screen (Fedor's answer 3): for the example the heading (1, Feld B2), the source code (2, Feld A3) and the subline (3, Feld A2), as in the reference.
- At 390 px the boxes of the Prüfmaße and the Zeitschnitt scroll sideways inside the sheet and take focus while they scroll (`ScrollBox`), as Chrome does for the reference by itself.
- Product rule 3: the accessibility statement not found is "nicht gefunden" and "bitte manuell prüfen", not "fehlt" and "nicht erfüllt" as in the reference (conflict 14).

What the reference's upper part shows that schema v1 does not express, or the builder does not make (the example sets the second group by hand, `web/scripts/example-report-source.ts`):
- Not in schema v1: which kind of files the site's own files are ("Ihre Dateien: Design und Skripte"); the app shows "Ihre Dateien". This is the only difference left in the comparison.
- In schema v1, but not made by the builder: "Feld B2" for Google Fonts and "Feld A3" for Google Analytics (a font of the head and a script have no box, gap 1 of `docs/report-schema.md`); the row "Einwilligungstool, Ihr Server" (gap 4); the three priorities of the reference (the builder would take the Google tag before the contrast, risk first).
- Decided against the reference: the row of the accessibility statement (above). Not data: the behaviour of the three actions of the head (the reference has none).

### Step 6: the checks know the report

- `npm run visual` and `npm run motion` compare `/bericht/beispiel` with `bericht.html` from the top of the page to the bottom of the fourth section of the sheet (head, Prüfmaße, "Drei Dinge", Zeitschnitt); the reference gets the decided wording of the row of the accessibility statement in the browser before the comparison, and `visual` prints the number against the unchanged reference too. `npm run a11y` checks the report and leaves the controls of the later sections out of the reference's Tab order; a box that scrolls sideways counts as a Tab stop; the contrast by pixels scrolls such boxes so that each text is measured whole in view.

### Numbers against the conditions of the session message (final run, all checks one after the other)

- Ready blocks against the reference with reduced motion: 0.008 % at 1440 px (228 of 2,733,120 pixels) and 0.020 % at 390 px (228 of 1,152,060), the same page height; the 228 pixels are ": Design und Skripte". Against the unchanged reference (without the decided wording): 0.341 % and 6.549 % (at 390 px the longer text of the decided row wraps other cells, the table is 48 px higher). Home and scan screen 0.000 % at both widths (0 pixels).
- Motion of the ready blocks: 6 of 6 animations (the three marks of the plan and their numbers) without difference in target, keyframes, duration, delay, easing and fill, all started together, at both widths; frames at 10 moments from 0.3 to 2.5 s: 0.008 % and 0.020 % (the same 228 pixels in every frame; the frames of different moments differ from each other, so the marks move); no sideways scrolling at any moment. Reduced motion: 0 animations. The longest motion of the reference ends at 2.35 s: nothing longer than 5 s, nothing to shorten in part 2. Home 25 of 25 and scan screen 44 of 44 animations, every frame 0 pixels.
- axe-core 4.14.1, every rule: report 0 violations at both widths, with reduced motion and after every animation (the reference has 3 `scrollable-region-focusable` at 390 px); home and scan screen 0. Contrast where axe could not decide, by pixels: report 18 texts at 1440 px and 42 at 390 px, 0 under the required ratio against the usual background, lowest 5.27:1 (needs 4.5); home and scan screen lowest 4.89:1 as before.
- Keyboard: report 14 of 14 Tab stops at 1440 px and 16 of 16 at 390 px (with the two scrolling boxes) in the order of the reference (its 9 and 10 stops in parts not built yet left out); every stop with `:focus-visible`, the ring at least 1.44 times the required area at 3:1 (the link "BFSG-Prüfschema" at 390 px; 1.55 at 1440 px), whole in the window right after Tab. Home 14 of 14, scan screen 6 of 6.
- Requests to other hosts: 0 in visual, motion, a11y and check:scan.
- `npm test` 1,437 of 1,437 (1,422 before; 15 new in `web/test/report-view.test.tsx`), five runs; one earlier run had one timing test of the scanner over its 5 s (5.38 s; 458 ms alone); the test of the example report no longer starts a second node process beside it. `npm run typecheck` no errors. `npm run build:web` passes: routes `/`, `/_not-found`, `/pruefung`; no path with "beispiel" and no "roesterei-muster" in `web/out`. `npm run check:scan` 0 problems (it uses the changed contrast function; its numbers are those of B2). `git ls-files local` is empty; leak search over the 6 commits of `b3-report`: 0 hits.

### How to look at it

- `npm run preview:examples`, then http://127.0.0.1:3000/bericht/beispiel at full width and at 390 px (the device toolbar of the browser), next to `design/reference/bericht.html`; stop with Ctrl+C. With reduced motion switched on in the system the marks of the plan stand at once.
- `npm run visual`, `npm run motion`, `npm run a11y` repeat the comparison; images in `local/visual` (`bericht-*-diff.png`, `bericht-*-diff-as-is.png`), `local/motion`, `local/a11y`.

## B3 part 2: the report for a real id, the states of its upper part, the initiator type, latin-ext (25.11.2026)

Branch `b3-report`, **not merged** (session message: Fedor looks at the new states first; the merge is the first step of B4). Session time: about 1 hour 25 minutes (00:53 to about 02:18). No Cloudflare, no deploy, nothing pushed, no listed site opened: the reports of real sites were built again from saved captures, the end-to-end path ran on a fixture site of `npm run dev:local`. One helper (Sonnet), a read-only review of the commits of this part: 10 findings, 7 fixed (no Zeitschnitt on an almost empty page; the latin-ext range overlapped the latin subset, so "ı", "œ" or a decomposed umlaut loaded a latin-ext file without a glyph for them; the notes of cut lists named lists the page does not show yet; a country "XX"; three rounds without a pause for a done scan whose report answers 409; no announcement when the state replaced the loading text; keys of the report picked prototype values of our text tables, and a text id "constructor" made the page throw), 3 in `docs/backlog.md` (the type `preload`, the matching of initiators in the local adapter, the actions of the head until B4).

Fedor's answers to the three questions of B3 part 1 and his rules for this part are in `docs/decisions.md` (owner decisions of 25.11.2026, B3 part 2); the technical decisions follow in the technical section.

### What was done

- Step 1, the report page of a real id (`web/app/bericht/page.tsx`, `web/components/report/live-report.tsx`, `web/lib/report-page.ts`): the report from `GET /api/scans/{id}/report` after its version and both checks of `fetchReport`; 404 is "not found"; 409 asks the status (waits or runs: "Der Bericht ist noch nicht fertig." with "Zur Prüfung"; ended without a report: cancelled, the day's cap, our error); no usable answer (no connection, a server error, a report that fails the validator) three times, then our error with "Neu laden". `noindex, nofollow` and `no-referrer` by meta elements and by `web/public/_headers` (`X-Robots-Tag`, `Referrer-Policy`).
- Step 2, the states without design of the upper part, from elements of bericht.html (`web/lib/report-view.ts`, `web/components/report/`): a note in the dashed box of the "Revisionen" for the quick check, a blocked, refused or failed check by its reason, an almost empty page, a page still loading after 15 s and lists and texts read only in part; the country of the visit as the fifth fact ("Aufgerufen aus"); "System nicht geprüft" and "Geprüfte Seiten keine" when the homepage did not load; "keine Bilder" and "nicht ermittelt" in the Prüfmaße, "bitte manuell prüfen" and "nicht geprüft" as before; the heading of "Drei Dinge" by the number of priorities (none: "Keine vorrangigen Punkte"), no such section and no plan without a measured homepage; the plan without fields (no mark, no caption); the Zeitschnitt without a banner, with a banner after the window, without a third party. A report whose homepage did not load shows only its head and the note. Every new text is a draft (`docs/content-drafts.md`, "Session B3 part 2"). 29 example pages `/bericht/beispiel/<state>`, each a report of the scanner's own builder or a state of the page.
- Step 3, two optional fields of schema v1 (`scanner/`): `evidence[].initiatorType` (the browser's initiator type in a closed list) and `timeline.rows[].fileTypes` (the types of the site's own files of a row). The mark "im Quelltext" of the scan screen and of the plan stands only for a request the HTML parser found in the homepage itself (`inPageSource`, which B4 uses for "Gefunden im Quelltext"); "Ihre Dateien: Design und Skripte" and the other words only when the files are of these types (Fedor's answer 1). The example loads its images after the window and has the link of Google Fonts and the Google tag in its source, so the reference's words are true of it.
- Step 4, latin-ext (Fedor's decision): Barlow and Barlow Semi Condensed in the latin-ext subset from the same Fontsource packages, faces of their own with the unicode-range of latin-ext, not preloaded, first in the font lists. Measured in the browser: the home page, the scan screen, the example report and a report without such letters load the same five latin files as before and no latin-ext file; the example with the domain kawa-łódź-muster.de loads one more file (Semi Condensed 600) and draws all 19 letters of the domain in Barlow; a probe "Łódź Dvořák Şahin Жук Ωμέγα" is drawn with 19 glyphs of Barlow and 8 of the system font (Arial, the Cyrillic and Greek letters).
- `npm run check:report` (`web/scripts/report-check.ts`, `CLAUDE.md`): the real report page with the API answered by the script, every state at both widths, and the report files of saved captures with `--reports`.

### Step 5: the reports of all saved captures built again (no site visited)

- 292 captures, built before the session (code of the branch at its start, 00:55) and after, compared by a local tool: in 292 of 292 the only change is the two new fields (2,542 request evidence entries with `initiatorType`: parser 1,048, script 1,085, preflight 91, other 64, null 254; 1,539 rows of the Zeitschnitt with `fileTypes`, an array on every row of the own files and null on every other row); everything else equal, also the network rows, the platform signals and the services; our validator and Ajv 292 of 292.
- The mark "im Quelltext" by the new rule: among the 162 third-party priorities without a field, 97 had the mark by the old rule, 58 have it by the new one (39 removed: requests made by a script, by a style sheet or a file of the site, 0 added).
- `npm run scan:local -- --reanalyze` passes.

### Step 6: the report page drawn on the reports of the 30 latest saved captures (no site visited)

- The 30 captures saved last (all `complete`, built again by a local tool), each report through the real page with the API answered by the script, at 1440 and 390 px: 60 of 60 without a problem: every value on the page (heading, facts, every Prüfmaß with target, value and result, the number, area, risk and field of each priority, the number of the marks, every row of the Zeitschnitt with its label and small line, the cut, the note, the last line) equal to an independent reading of the JSON in the script (a self-test with five changed values sees all five); axe-core 0 violations; at 390 px 0 texts outside the window outside a box that scrolls sideways, and no page that scrolls sideways; 0 requests to other hosts. Between them 1 to 3 priorities, 0 or 1 mark, 1 to 12 rows of the Zeitschnitt. The first run found one fault of the check itself (it asked for a number in the title "Seitensprache nicht angegeben", which has none); fixed in the check, not in the page.
- End to end on `npm run dev:local` (the integration test `worker/test/integration/scan-screen-dev.test.ts`, the fixture site): home → form → scan screen → "Bericht öffnen" → `/bericht?id=…`: the heading, the facts, one row per Prüfmaß and one bar per row of the Zeitschnitt of the API's report, the last line, `noindex, nofollow` and `no-referrer` (meta elements, and `X-Robots-Tag` and `Referrer-Policy` of the static assets on `wrangler dev`), 0 requests to other hosts; an unknown id shows "Diesen Bericht finden wir nicht.".

### Numbers against the conditions of the session message (final run, all checks one after the other)

Session message, at both widths:
- The example against the reference with the decided wording (`npm run visual`): report 0.000 % at 1440 px (0 of 2,733,120 pixels) and at 390 px (0 of 1,152,060), the 228 pixels of ": Design und Skripte" of part 1 are gone; against the unchanged reference 0.333 % and 6.570 % (the decided row). Home and scan screen 0.000 % at both widths (0 pixels).
- Motion (`npm run motion`): report 6 of 6 animations, home 25 of 25 (layer switch 6 of 6 transitions), scan screen 44 of 44 without difference; all 64 frames 0 pixels; reduced motion 0 animations.
- The real report page in every state (`npm run check:report`, 30 states, each at 1440 and 390 px, 60 of 60 without a problem): axe-core 4.14.1 0 violations; contrast by pixels where axe could not decide 933 texts, 0 under the required ratio, lowest 5.27:1; Tab in the order of the reference (header, the three actions of the head, the Prüfmaße box at 390 px, the BFSG link, the priorities, the Zeitschnitt box, footer; the way on of a state without a report), every stop with a ring at least 1.44 times the required area at 3:1 and whole in the window; reduced motion 0 animations; with motion the longest 2,350 ms (the last number of the plan); every value equal to the JSON (self-test 5 of 5); at 390 px no text outside the window outside a scroll box, no page that scrolls sideways; `noindex, nofollow` and `no-referrer` in every state; 0 requests to other hosts. The first run at 390 px found a focus ring cut by the bottom edge (the box of the Prüfmaße of one state): `scroll-margin` now also for the boxes with a `tabindex`.
- `npm run a11y` (home, scan screen, example report): axe 0, Tab in the order of the reference: home 14 of 14, scan screen 6 of 6, report 14 of 14 at 1440 px and 16 of 16 at 390 px, every ring whole in the window. `npm run check:scan` 0 problems (every state of the scan screen and the form, with the new rule of the mark).
- The report page is `noindex` (meta element, and `X-Robots-Tag` of the static assets measured on `wrangler dev`), sends no Referer (`no-referrer`).
- Requests to other hosts: 0 in visual, motion, a11y, check:scan, check:report, the 30 reports and the end-to-end path.
- `npm test` 1,473 of 1,473 (1,437 before). `npm run test:integration`: scanner 90 of 90, worker 65 of 65, in the final run; the first run of the session stopped when a vitest worker process crashed (Windows code 0xC0000409) in a scanner file after 87 of 90, the next two runs passed whole. `npm run typecheck` no errors. `npm run build:web` passes: routes `/`, `/_not-found`, `/bericht`, `/pruefung`; no path with "beispiel" and no "roesterei-muster" in `web/out`.
- Leak search over the full list (273 strings: the hosts and names of both site lists, the Impressum values of the earlier sessions and of the reviewers, the reports of B2 part 3, the hosts and Impressum quotes of the 30 reports of step 6, the value of `worker/.dev.vars`): 0 real hits in the 452 tracked files, the added lines of the 18 commits of `b3-report` and their messages; the 35 matches in 21 tracked files are false: a short part of one host name inside one identifier of our code (as before) and a generic label of the commercial register (one line of an Impressum quote, a word of every Impressum) in our own test fixtures. `git ls-files local` is empty.

### How to look at it

- `npm run preview:examples`, then http://127.0.0.1:3000/bericht/beispiel (the example of the reference) and http://127.0.0.1:3000/bericht/beispiel/ + `schnellpruefung`, `blockiert`, `blockiert-schnellpruefung`, `zeitlimit`, `nicht-erreichbar`, `serverfehler`, `keine-website`, `seitenlimit`, `keine-webseite`, `pruefungsfehler`, `nicht-erlaubt`, `fast-leer`, `land`, `keine-bilder`, `manuell`, `zwei-punkte`, `ohne-vorrang`, `ohne-felder`, `banner-spaeter`, `ohne-fremde-server`, `buchstaben`, `gekuerzt`, `laedt`, `nicht-fertig`, `abgebrochen`, `ausgelastet`, `fehlgeschlagen`, `nicht-gefunden`, `fehler`; at full width and at 390 px (the device toolbar of the browser); stop with Ctrl+C.
- The real path: `npm run dev:local`, then http://127.0.0.1:8787/, enter `localhost:8791` and press "Website prüfen", then "Bericht öffnen".
- `npm run check:report` repeats the checks of every state.

## B4 part 1: merge of B3, the lower part of the report with the example JSON (25.11.2026)

Branch `b4-report`, **not merged** (session message: Fedor looks first). `b3-report` is merged into `main` (b5ee7a5, a real merge) after one line of its history was rewritten by the rule of finding 93 and its checks ran again. Session time: about 1 hour 20 minutes (12:06 to about 13:25). No Cloudflare, no deploy, nothing pushed, no listed site opened. One helper (Sonnet), a read-only review of the code of this part: 9 findings, all fixed (02dd8e9 and a3e5d63): the marker "Revisionen" of the production check matched the home page (the first production build of the final run had failed on it too); the note next to the country named a browser for a quick check; the contrast card took its Soll from the Prüfmaß, not from its own text; "vor dem Banner" was said for all requests from the first; "die erste" with one request; Shopware 5 got the Shopware 6 steps; the tabs swallowed Alt+Arrow; `visual` measured the layout after it had hidden cards 2 and 3; a cut Stückliste counted only the rows.

Fedor's answers to the three questions of B3 part 2 and his rules for this part are in `docs/decisions.md` (owner decisions of 25.11.2026, B4 part 1); the technical decisions follow in the technical section.

### Step 1: the history of `b3-report` by the rule of finding 93

- Searched: `docs/progress.md`, the added lines of the 18 commits of the branch and their messages. 0 labels "Site NN" in the added lines and the messages; no line names the identifier. One line (B3 part 1, the rewrite of B2) said how many letters of a host name the identifier holds; it now says "a short part of a host name", like the other lines.
- Rewritten before the merge with `git filter-branch` over `main..b3-report` (the branch was never pushed): only that line changed, in the 12 commits from aa47ec0 on (now da731c9 to c79cb08); the 6 commits before keep their hashes.

### Step 2: the checks of B3 on `b3-report`, then the merge

- `npm run check:report` 0 problems; `npm run check:scan` 0 problems; `npm test` 1,473 of 1,473; `npm run test:integration` scanner 90 of 90, worker 65 of 65; `npm run typecheck` no errors; `npm run build:web` passes without example data; `npm run visual` home, scan screen and report 0.000 % at both widths; `npm run motion` and `npm run a11y` pass (6, 25 and 44 animations without difference; Tab 14, 14 and 16, 6 in the order of the reference; axe 0).
- Leak search over the full list of the last part (273 strings, `local/tools/leak-check-b3-2.ts`): 0 hits in the added lines of the 18 commits and their messages; the 35 matches in 21 tracked files are the same false ones as before. `git ls-files local` is empty.
- The browser build: no Ajv in any chunk, and no `eval`, `new Function` or `Function(` in any chunk a browser runs as a module; the one `Function("return this")` is the last fallback of the polyfill chunk of Next.js, which the pages load with `noModule` (a browser with modules never runs it). Ajv stays in the example build script and a unit test. So the CSP of B5 needs no `unsafe-eval`.
- Merged with `git merge --no-ff` (b5ee7a5). Branch `b4-report` from it. The new code of B4 was written in a scratch worktree while the checks of B3 ran, so nothing new lay in `web/` during them.

### What was done

- Step 4, the note next to the country (Fedor's answer 3): "Aufgerufen aus {Land}" with a second small grey line: "Unser Prüfbrowser läuft in einem Rechenzentrum in der EU und ist eingestellt wie ein Besucher aus Deutschland: deutsche Sprache, Zeitzone Berlin." "in der EU" only for a member state of the EU, the settings only when the report says `de-DE` and `Europe/Berlin`; a draft. `check:report` reads and expects it.
- Step 5, the lower part by bericht.html (`web/components/report/services.tsx`, `finding-cards.tsx`, `fix-tabs.tsx`, `help-block.tsx`, `title-block.tsx`, `stage-d.tsx`; `web/lib/report-detail-view.ts`, `report-detail-texts.ts`, `report-stage-d-texts.ts`):
  - Stückliste: one row per service (position, our name of a known service, the name of an unknown one as a string of the page in `<bdi>`, the small line by category, provider, "Daten gehen an", "vor der Einwilligung", the tag of "Einwilligung"); the copy button without behaviour (part 2).
  - One finding detail per priority (`#fund-1` to `#fund-3`, the targets of the links of "Drei Dinge"; the reference has the first as the pattern): number, title, field; "Was passiert" (Google Fonts with the reference's sentence from the report's values; other third parties and the other findings with drafts); Soll and Ist (third parties as in the reference; the others from the Prüfmaß of the same thing); "Warum das wichtig ist"; "Gefunden im Quelltext" with the addresses of the requests the parser found in the homepage; the "Montageanleitung" with the five system tabs by the WAI-ARIA tabs pattern (roving Tab stop, arrow keys, Home, End, the panel a Tab stop of its own, the detected system selected with "erkannt") where our texts have steps by system (Google Fonts), else the general steps of the drafts without tabs. A part without data or text is left out.
  - The help block: "Hilfe bei der Umsetzung anfragen" leads to `/anfrage` (the lead form of stage C) and carries nothing.
  - The title block (Benennung, Objekt, Datum, Revision, Blatt, Geprüft).
  - "Revisionen" and the "Arbeitsauftrag" (its line and button): a module only the example page imports; the production build fails when one of their texts is in `web/out` (`web/scripts/next.ts`).
  - Every string a text node; the strings of the page in `<bdi>`; templates filled in one pass; no HTML from the report. Only the example page shows the lower part in this part; the real report page keeps its upper part until part 2.
- Step 6: `npm run visual`, `motion` and `a11y` check the whole report (above).

What the lower part of the reference shows that schema v1 does not express:
- The YouTube row of the Stückliste ("erst nach Klick", "wird eingeholt", "Produktvideo"): a service that waits for a click (gap 3) and the use of a service on the page (gap 5). The example has four services, so jsDelivr is position 4 of "4 Dienste gefunden".
- The short names "Google Tag Manager", "Google Analytics 4", "jsDelivr": the report has the names of the rules data ("Google Tag Manager / Google tag (gtag.js)", "Google Analytics", "jsDelivr (incl. BootstrapCDN)"); the version "4" is not measured.
- "Gefunden im Quelltext" with the tag `<link rel="stylesheet" href="…">`: the report has the address of the request (gap 2).
- Stage D, not data: the revision B "offen", "Erneut prüfen", the crossed-out example, the "Arbeitsauftrag" (example only).

### Numbers against the conditions of the session message (final run, all checks one after the other)

- The whole report page of the example against the reference with the decided wording (`npm run visual`): 5.880 % at 1440 px (347,502 of 5,909,760 pixels; the app 82 px shorter) and 4.031 % at 390 px (107,470 of 2,666,040; 8 px shorter): **above the 1 % of the session message**. All of it is the data schema v1 does not hold (above): against the reference that has, besides the decided wording, the data of the example (the Stückliste without the YouTube row, the names of the rules data, the address in "Gefunden im Quelltext") the page differs by 0 pixels at both widths (0 of 5,791,680 and 0 of 2,662,920; also 0 "strict" pixels). Against the unchanged reference 6.034 % and 7.770 %. Home and scan screen 0.000 % at both widths (0 pixels). The cards 2 and 3 are hidden in the app before the comparison (the reference has one card).
- Motion (`npm run motion`): report 6 of 6 animations (the marks of the plan) without difference in target, keyframes, duration, delay, easing and fill, started together; frames of the whole page at 10 moments from 0.3 to 2.5 s against the reference with the data of schema v1: 0 pixels in all 20; home 25 of 25 and scan screen 44 of 44, all 52 frames of the three pages 0 pixels; reduced motion 0 animations. The lower part has no animation; the longest motion of the report ends at 2.35 s, nothing longer than 5 s.
- `npm run a11y` (home, scan screen, example report): axe-core 4.14.1 0 violations at both widths, with reduced motion and after every animation; contrast by pixels where axe could not decide: report 20 texts at 1440 px and 63 at 390 px, 0 under the required ratio, lowest 5.27:1. Keyboard: report 20 of 20 Tab stops at 1440 px and 23 of 23 at 390 px in the order of the reference (with the Tab stops of the WAI-ARIA tabs pattern: the selected tab and the panel), every stop with `:focus-visible`, the ring at least 1.44 times the required area at 3:1 (the link "BFSG-Prüfschema" at 390 px; the panel 1.46), whole in the window right after Tab; the system tabs: ArrowRight, ArrowLeft, Home and End select and focus the tab and the panel follows, Tab goes on to the panel, a click selects. Home 14 of 14, scan screen 6 of 6.
- Requests to other hosts: 0 in visual, motion, a11y, check:report and check:scan.
- At 390 px the page does not scroll sideways; the 55 texts outside the window, measured with all three cards shown, all lie in the four boxes that scroll sideways inside the sheet (Prüfmaße, Zeitschnitt, Stückliste, Revisionen), as in the reference (57 there, with the YouTube row).
- `npm test` 1,497 of 1,497 (1,473 before; 24 new in `web/test/report-detail.test.tsx`, and the note in `web/test/report-states.test.tsx`). `npm run typecheck` no errors. `npm run build:web` passes: routes `/`, `/_not-found`, `/bericht`, `/pruefung`; no path with "beispiel", and none of "roesterei-muster", "Jede neue Prüfung wird eine Revision", "Arbeitsauftrag", "Erneut prüfen", "behoben in Rev." in `web/out` (checked by `web/scripts/next.ts` on every production build). The production bundle: no Ajv in any chunk, 0 `eval`, `new Function` or `Function(` in the 9 module chunks (the `noModule` polyfill chunk apart, as above).
- `npm run check:report` 0 problems (every state at both widths, the note next to the country included), `npm run check:scan` 0 problems. `npm run test:integration`: scanner 90 of 90, worker 65 of 65 (with the end-to-end path of `npm run dev:local` to the report page).
- The final run was repeated twice: the first production build failed on the marker "Revisionen" (the home page has the word; fixed, a3e5d63), and the second run overlapped with a check script that had survived its stop (one worker unit test timed out at 5,053 of 5,000 ms under that load); the run above ran alone, after every process of the earlier runs was ended.
- Leak search over the full list (273 strings) for the commits of `b4-report`: 0 hits in the added lines of its 7 commits before this one and in their messages; the 35 matches in 21 of the 462 tracked files are the same false ones as before. `git ls-files local` is empty.

### How to look at it

- `npm run preview:examples`, then http://127.0.0.1:3000/bericht/beispiel at full width and at 390 px (the device toolbar of the browser), next to `design/reference/bericht.html`; the system tabs with the arrow keys after Tab; stop with Ctrl+C. http://127.0.0.1:3000/bericht/beispiel/land shows the note next to the country (the head only).
- `npm run visual`, `npm run motion`, `npm run a11y` repeat the comparison; images in `local/visual` (`bericht-*-diff.png` with the decided wording, `bericht-*-diff-data.png` with the data schema v1 holds), `local/motion`, `local/a11y`.

## B4 part 2: the lower part for a real id, its states, copying, the actions of the head, printing (25.11.2026)

Branch `b4-report`, **not merged** (session message: Fedor looks at the new states first; the merge is the first step of B5). Session time: about 1 hour 20 minutes (13:52 to about 15:12). No Cloudflare, no deploy, nothing pushed, no listed site opened: the reports of real sites were built again from saved captures. One helper (Sonnet), a read-only review of the code of this part: 9 findings, all fixed (e4b2a3d): a priority to check by hand (the Impressum link not found) became a task of the help text; the copied list repeated the brand after a short name with brackets ("Mouseflow (Ladeskript) (Mouseflow)") and kept U+2028; `check:report` could not see an empty card (the box of the Montageanleitung always had text), took a request address with "security-" for a text id, did not ask that the status regions were there before the click, read no background image of the printed page; `npm run visual` did not fail above 1 %; the rule for an element larger than the window held for wide elements too.

Fedor's answers to the three questions of B4 part 1 and his rules for this part are in `docs/decisions.md` (owner decisions of 25.11.2026, B4 part 2, with the five places put into the reference for the measure of answer 1); the technical decisions follow in the technical section.

### Step 1: short names of the services (Fedor's answer 2)

- `shortName` for each of the 95 services of `scanner/data/third-party-services.json` (drafts, `docs/content-drafts.md`, "Session B4 part 2"): the brand as the brand writes it, without a version the scan does not tell; a German word in brackets only where one brand has several rules. At most 40 characters and unique (`parseRulesFile`). The analyzer gives a known service its short name, so the report, the scan screen and the copied list carry it; `name` stays the descriptive name of `docs/rules-sources.md`. 68 of the 95 differ from `name`.
- The reports of all 292 saved captures built again without a visit (before and after, every change assigned to its cause by a local tool): 154 changed, 138 unchanged; every change is a name of a known service, from its name in the rules data to its short name: 345 rows of `services[].name` and 254 `findings[].params.service`, 22 different names (most often "Google Tag Manager / Google tag (gtag.js)" to "Google Tag Manager", 132 times); 0 unexplained; our validator and Ajv 292 of 292.
- The example JSON carries the short names; the reference gets 5 places of the data of schema v1 instead of 7 ("Google Analytics" for "Google Analytics 4" is the only name left).

### Steps 2 to 5: what was built

- The real report page (`/bericht?id=…`) shows the lower part from the data of the API, like the example and every state: for a report whose homepage was checked the Stückliste, one finding detail per priority and the help block; the title block at the foot of every sheet (a report without a checked homepage keeps its head and the note).
- The country of the visit next to every finding about data sent before consent (Fedor, 21.11.2026; findings of kind `finding`, not hints): "Land des Aufrufs: {Land}", the small grey line under "vor der Einwilligung" of its row and under "Was passiert" of its card. "Gefunden im Quelltext" only for a request the parser found in the homepage itself, with its address.
- A card is never empty: a finding without a fix text gets the box with "Für diesen Punkt haben wir noch keine Anleitung."; one without any text says that the scan found the point. The help block names what the priorities are about (the reference's text for the example), without a task for a point to check by hand; a report without priorities gets a text of its own. New texts are drafts (`docs/content-drafts.md`, "Session B4 part 2").
- Three new states without design, built only from elements of the reference: `dienste-markierungen` (every tag of "Einwilligung": fehlt, bitte manuell prüfen, keine Antwort, Graubereich, nicht nötig; a long name), `fund-ohne-systeme` (general steps, no tabs), `fund-ohne-anleitung` (no fix text yet, with the country). The other listed states already exist and now show their lower part: `gekuerzt` (80 of 85 services), `ohne-vorrang` (no finding at all), `schnellpruefung` (no services, no accessibility), `fast-leer`.
- Copying and the head: "Liste für die Datenschutzerklärung kopieren" puts the list on the clipboard in the form of the reference's script and then says "Liste kopiert"; "Link kopieren" copies the address of the report and says "Link kopiert"; "Als PDF speichern" opens the print dialog; "An Entwickler weitergeben" is stage D (the example only, a marker of the production check). Each copy has a status region from the first paint, so a screen reader hears the result on every click.
- Print styles of the whole report: the sheet on white, without the blueprint background, header, navigation, footer, shadow and buttons; of the system tabs only the selected one, as the label of its steps; nothing cut at the side; the drawings in their final state.

### Step 6: the report page on the reports of the 30 latest saved captures (no site visited)

- The 30 captures saved last (all `complete`, local runs without a visit country), built again with the short names: 60 of 60 without a problem at 1440 and 390 px (every value equal to the JSON, the lower part too; axe 0; 0 texts outside the window at 390 px outside a scroll box; 0 requests to other hosts). Between them 0 to 9 services per report, 1 to 3 priorities, 71 finding details, 3 of them with system tabs.

### Numbers against the conditions of the session message (final run, all checks one after the other, 14:43 to 15:09, `npm test` again after it)

- The whole report page of the example against the reference into which the data schema v1 holds is put (the measure of Fedor's answer 1, the 5 places in `docs/decisions.md`; `npm run visual`): **0.000 % at 1440 px (0 of 5,791,680 pixels) and at 390 px (0 of 2,641,080), 0 strict pixels**. The strict number next to it, against the reference with the decided wording only: 5.847 % (345,534 of 5,909,760; the app 82 px shorter) and 6.126 % (163,329 of 2,666,040; 64 px shorter: the short names fit on one line, so everything under the Stückliste moves up by more than in part 1, where it was 4.031 % with 8 px); against the unchanged reference 6.001 % and 6.567 %. Home and scan screen 0.000 % at both widths (0 pixels). `npm run visual` now fails above 1 %.
- Motion (`npm run motion`): report 6 of 6 animations without difference, its frames at 10 moments against the reference with the data of schema v1 0 pixels at both widths; home 25 of 25, scan screen 44 of 44, every frame 0 pixels; reduced motion 0 animations. The longest motion of the report ends at 2.35 s.
- `npm run a11y` (home, scan screen, example report): axe-core 4.14.1 0 violations; Tab in the order of the reference: report 20 of 20 at 1440 px and 23 of 23 at 390 px (with the Tab stops of the WAI-ARIA tabs pattern), home 14 of 14, scan screen 6 of 6; every ring whole in the window; the system tabs by ArrowRight, ArrowLeft, Home, End, Tab to the panel and a click; contrast by pixels lowest 5.27:1.
- The real report page in every state (`npm run check:report`, 33 states at each width, 66 of 66 without a problem): axe 0; contrast by pixels where axe could not decide 1,404 texts, 0 under the required ratio, lowest 5.27:1; Tab in the order of the reference with the new stops (7 to 19 stops), the tab and the panel of every card in pairs, the weakest ring 1.44 times the required area at 3:1, every ring whole in the window except the box of the cut Stückliste at 390 px (9,657 px high, measured along its edges in the window, `docs/decisions.md`); the system tabs of every card by keyboard; reduced motion 0 animations; with motion the longest 2,350 ms; every value equal to the JSON, the lower part too (self-test: 9 changed values, all 9 seen); "Als PDF speichern" calls the print dialog; "Link kopieren" and the copy button put the address and the list on the clipboard, change their label and say it in a status region that was empty before; at 390 px no text outside the window outside a scroll box; noindex and no-referrer.
- Printing with the print media emulated (`check:report`, 66 of 66): 0 visible buttons but the selected tab, 0 header, navigation or footer, a white page without background image, 0 dark backgrounds behind text, axe 0, contrast by pixels 309 texts, lowest 5.27:1; screenshots `local/report-check/print-<state>-<width>.png`. The example with the print media at 794 px (the width of A4) looked at by eye: the page 794 px wide, nothing cut at the side.
- The report page on the reports of the 30 latest saved captures (`check:report --reports`): 60 of 60 without a problem: every value equal to the JSON, axe 0, 0 texts outside the window at 390 px.
- Requests to other hosts: 0 in visual, motion, a11y, check:report (states and saved reports) and check:scan.
- `npm test` 1,509 of 1,509 (1,497 before), in the third run: the first run of the final run overlapped with two runs of the leak search (two unrelated tests timed out at 5,000 ms), the second, alone, had one timeout (the parser test "a long table row": 5.8 s in the full suite, 0.5 s on its own, twice); nothing in the parser changed in this session. `npm run test:integration`: scanner 90 of 90, worker 65 of 65 (the end-to-end path reads the lower part now; the early run of the session failed there, because the test counted every table row as a Prüfmaß). `npm run typecheck` no errors. `npm run build:web` passes: no path with "beispiel", and none of "roesterei-muster", "Jede neue Prüfung wird eine Revision", "Arbeitsauftrag", "Erneut prüfen", "behoben in Rev.", "An Entwickler weitergeben" in `web/out`. `npm run check:scan` 0 problems.
- Leak search over the full list (273 strings) for `main..HEAD`: 0 hits in the added lines of the 14 commits of `b4-report` before this one and in their messages; the 35 matches in 21 of the 463 tracked files are the same false ones as before; no label "Site NN" in any message. `git ls-files local` is empty.

### How to look at it

- `npm run preview:examples`, then at full width and at 390 px (the device toolbar of the browser): http://127.0.0.1:3000/bericht/beispiel (the whole example); the new states http://127.0.0.1:3000/bericht/beispiel/dienste-markierungen, `/fund-ohne-systeme`, `/fund-ohne-anleitung`; the lower part of the earlier states `/gekuerzt`, `/ohne-vorrang`, `/schnellpruefung`, `/fast-leer`, `/land` (the country next to the findings), `/zwei-punkte`, `/ohne-felder`, `/banner-spaeter`; the print preview of the browser (Ctrl+P) on any of them; stop with Ctrl+C.
- `npm run check:report` repeats the checks of every state (`-- --only <state,…>` for single states); the print screenshots are `local/report-check/print-<state>-<width>.png`.

## B5 part 1: merge of B4, the BFSG page, an `npm test` independent of the machine (25.11.2026)

Branch `b5-bfsg`, **not merged** (session message: Fedor looks first). `b4-report` is merged into `main` (e28e4dd, a real merge) after its history was checked by the rule of finding 93 and its checks ran again. Session time: about 1 hour 30 minutes (15:48 to about 17:20). No Cloudflare, no deploy, nothing pushed, no listed site opened. One helper (Sonnet), a read-only review of the code of this part: 10 findings, 7 fixed (7e6e9c2), 3 noted below.

Fedor's answers to the questions of B4 part 2 and his rules for this part are in `docs/decisions.md` (owner decisions of 25.11.2026, B5 part 1); the technical decisions follow in the technical section.

### Step 1: the history of `b4-report` by the rule of finding 93

- Searched: the added lines of the 17 commits of the branch and their messages. 0 labels "Site NN", no word on which identifier holds letters of a host name, no description of a single site; the counts of the 292 reports and of the 30 latest reports are aggregates. Nothing to rewrite.

### Step 2: the checks of B4 on `b4-report`, then the merge

- `npm test` 1,509 of 1,509; `npm run typecheck` no errors; `npm run build:web` passes without example data; `npm run test:integration` scanner 90 of 90, worker 65 of 65; `npm run check:report` 0 problems; `npm run check:scan` 0 problems; `npm run visual` home, scan screen and report 0.000 % at both widths (the report against the reference with the data of schema v1; the strict number 5.847 % and 6.126 % as before); `npm run motion` 25, 44 and 6 animations without difference, all 64 frames 0 pixels, reduced motion 0 animations; `npm run a11y` Tab 14, 6, 20 and 23 stops in the order of the reference, axe 0; 0 requests to other hosts.
- Leak search over the full list (273 strings): 0 hits in the added lines of the 17 commits and in their messages; the 35 matches in 21 of the 463 tracked files are the same false ones as before. `git ls-files local` is empty.
- Merged with `git merge --no-ff` (e28e4dd). Branch `b5-bfsg` from it. The new code was written in a scratch worktree while the checks ran.

### Step 4: `npm test` independent of the speed of the machine

- Measured on the code of `main` (three runs with the durations of every test): quiet 1,509 of 1,509 twice (16.8 and 17.5 s); with 9 of the 18 threads of the laptop kept busy by a counting script 1 failed (the D1 test of the day's start budget at 5,034 ms, the timeout of Vitest); with all 18 threads busy 2 failed (that test at 5,026 ms, and the parser case "a long table row" by its own wall-time limit, 1,500 of 1,344 ms). On a quiet machine the two D1 tests of finding 89 already took 3.2 s each, 64 % of the timeout.
- What failed was never slow code: the wall time counts the waiting for a core while 72 files run in parallel on fast and slow cores, and the default timeout of 5 s stopped tests that were waiting.
- Changed (`scanner/test/speed.ts`, `docs/decisions.md`): speed checks measure the CPU time of their own thread; the hostile pages of 2 MB are compared with an ordinary page measured right before, at most 8 times (the slowest linear case is 3.8 times quiet and 4.2 times busy; the faults of the review were 20 to 2,000 times), at least 1 s as in fix-a6; the absolute 1 s checks of the Impressum templates, the HTTP probe and the capture limits use the same CPU time; the three tests of a time limit check the order of the timers, not the clock; the timeout of the speed checks and of every test against the local D1 (tests that measure no time) is a guard of 60 s against a test that never ends. Every other test keeps the default 5 s. A unit test checks the helpers.
- After the change: 1,512 of 1,512 quiet, with 9 and with 18 busy threads (52.9 s); the slowest test under full load 5.6 s (the D1 budget test, inside its guard).

### Step 5: the reference `bfsg.html` at 1440 and 390 px

- No sideways scrolling, no text outside the window, nothing cut off at either width. At 1440 px the arrowheads of the three arrows to the right reach 2 px past their box (decoration, inside the row). No deviation, no place left out of the comparison. Nothing in the reference moves longer than 5 s: its only motion is transitions of 0.2 s after a click.

### Step 6: the BFSG page

- `/bfsg` (`web/app/bfsg/page.tsx`, `web/components/bfsg/`, `web/lib/bfsg-view.ts`): the heading, the decision scheme (three yes/no questions, the highlighted path, the four exits, the verdict in a live region, "Neu beginnen"), "Gut zu wissen" and "Website prüfen" (to the home page). The logic is the reference's script as pure functions; the buttons of a question not reached yet are disabled, as in the reference. The link "BFSG-Check" of the header leads to it and is marked there as the current page (`aria-current="page"`, underlined); the BFSG links of the home page and of the report already led to `/bfsg`. The title of the browser tab is a draft (`docs/content-drafts.md`, "Session B5 part 1"); every text of the page is the reference's.
- Unit tests (`web/test/bfsg.test.tsx`, 72): the four paths, the states in between, the reset from every path, the clearing of answers, answers to a question not reached; the logic and the markup of each element (classes of cards, buttons, arrows and exits, aria-pressed, disabled) against the reference's own script for all 27 combinations of answers; every text in the order of the reference.

### Step 7: the checks know the BFSG page

- `npm run visual`: the start state and the end of each of the four paths. `npm run motion`: no animation on load (as in the reference); seven clicks along every path and "Neu beginnen", the transitions of each click compared and the scheme photographed at 0, 0.05, 0.1, 0.15 and 0.2 s; reduced motion. `npm run a11y`: Tab in the start state and with all three questions open, every path by Enter and Space against the reference (the pressed, filled and disabled buttons, the arrows, the cards, the exit, the verdict after every key), axe and the contrast by pixels in all five states.

### Numbers against the conditions of the session message (final run, all checks one after the other, 16:51 to 17:14)

- The BFSG page against `bfsg.html` with reduced motion (`npm run visual`): **0.000 % at 1440 and at 390 px** in the start state and at the end of each of the four paths (10 comparisons, 0 pixels, also 0 strict pixels; the same page heights). Home, scan screen and the example report unchanged: 0.000 % at both widths (the report against the reference with the data of schema v1; its strict number 5.847 % and 6.126 % as before).
- Motion (`npm run motion`): the BFSG page has 0 animations on load, like the reference; after each of the 7 clicks the same transitions as the reference (4 to 11 per click: the border colours, ring and opacity of the question cards, the background and text colour of the exits; 200 ms, ease, no delay), 0 differences; 35 frames per width, every one 0.000 % (frames of different moments differ from each other by up to 112,084 pixels, so the transitions are caught moving); with reduced motion 0 animations on load and 0 transitions after the 7 clicks. Home 25 of 25, scan screen 44 of 44, report 6 of 6 animations without difference, every frame 0 pixels. Nothing in the reference moves longer than 5 s.
- `npm run a11y`: axe-core 4.14.1 0 violations in all 32 runs (BFSG: the start state, the end of each path and with motion, at both widths). Contrast by pixels on the BFSG page: 38 texts at 1440 px and 35 at 390 px that axe could not decide; outside the dimmed cards 0 under the required ratio, lowest 6.77 : 1; the 6 texts of the dimmed question cards 2.45 to 3.23 : 1, the reference the same (listed apart, see "Noted"). Keyboard: BFSG 11 of 11 Tab stops in the start state and 15 of 15 with all three questions open, in the order of the reference, at both widths; every stop with `:focus-visible`, the weakest ring 1.29 times the required area at 3 : 1 (the underlined link "BFSG-Check"), every ring whole in the window right after Tab; the four paths and "Neu beginnen" by Enter and Space: 13 keys per width, the same state as the reference after each. Home 14 of 14, scan screen 6 of 6, report 20 of 20 and 23 of 23.
- Requests to other hosts: 0 in visual, motion, a11y, check:report and check:scan.
- `npm test` five times in a row without a rerun: 1,584 of 1,584 each time (18, 18, 19, 19 and 20 s; 1,509 before: 72 tests of the BFSG page, 3 of the speed helpers). `npm run test:integration`: scanner 90 of 90, worker 65 of 65. `npm run typecheck` no errors. `npm run build:web` passes: routes `/`, `/_not-found`, `/bericht`, `/bfsg`, `/pruefung`; no example page, no example data and no text of stage D in `web/out`. `npm run check:report` 0 problems, `npm run check:scan` 0 problems (the header changed).
- Leak search over the full list (273 strings) for `main..b5-bfsg`: 0 hits in the added lines of its commits and in their messages; the 35 matches in 21 of the 471 tracked files are the same false ones as before. `git ls-files local` is empty.

### Noted, not changed

- The text of the question cards that cannot be answered yet (dimmed to 45 % with their buttons disabled) has 2.45 to 3.23 : 1, under the 4.5 : 1 of WCAG AA; the reference has the same numbers. axe cannot decide it (the blueprint grid behind it). `npm run a11y` lists it apart as text of an inactive user interface component (WCAG 1.4.3 exempts it); Fedor decides (`docs/backlog.md`).
- Hover styles are not compared by a check (the values were read against the reference by hand, by me and by the reviewer). The links "So prüfen wir" and "Für Agenturen" point to `#methode` and `#agenturen`, as in the reference.
- Every page asks for `/favicon.ico`, which does not exist: one 404 in the console of every page, also before this session (`docs/backlog.md`, for the quality gate).

### How to look at it

- `npm run preview:examples`, then http://127.0.0.1:3000/bfsg at full width and at 390 px (the device toolbar of the browser), next to `design/reference/bfsg.html`; answer the questions by mouse and by keyboard (Tab, Enter, Space), "Neu beginnen"; stop with Ctrl+C. The production build: `npm run preview`, the same address.
- `npm run visual -- --only bfsg`, `npm run motion -- --only bfsg`, `npm run a11y -- --only bfsg` (each builds first) repeat the checks of the page; images in `local/visual` (`bfsg-*`), `local/motion` (`bfsg-*`), `local/a11y`.

## texts-fix: merge of B5 part 1, the fix texts (25.11.2026)

Branch `texts-fix`, **merged into `main`** (session message: the texts are drafts, no new states). `b5-bfsg` is merged into `main` (e8790fc, a real merge) after the fix of Fedor's answer 1 and the checks of B5 part 1. Session time: about 1 hour 15 minutes (20:45 to about 22:00). No Cloudflare, no deploy, nothing pushed, no listed site opened (step 3 read the saved analyses). Two helpers (Sonnet): one looked for the steps by system in the official documentation, the other tried to refute every step; no helper ran during the checks.

Fedor's answers to the questions of B5 part 1 and the scope of this session are in `docs/decisions.md` (owner decisions of 25.11.2026); the technical decisions follow in the technical section.

### Step 1: the dimmed question cards (Fedor's answer 1), then the merge of `b5-bfsg`

- The question cards of the BFSG page that cannot be answered yet are dimmed to 0.8 instead of the 0.45 of bfsg.html; their frame (0.2) and their disabled buttons (0.28) keep about the look of the reference, so the card still differs clearly from the active one (white frame and ring, buttons at full strength). Lowest text 4.72 : 1 (the cyan "Frage 2") against its usual background, measured by pixels; the reference has 2.45 to 3.23 : 1. A deviation from the reference in `docs/decisions.md`.
- The checks put the same rules into bfsg.html before comparing (`DIMMED_CARDS_CSS`); `npm run visual` prints the number against the unchanged reference next to it. `npm run a11y` no longer lists the text of a dimmed part apart: every text under the required ratio is a problem (the disabled buttons stay out of the contrast check, as axe leaves disabled controls out).
- History of `b5-bfsg` by the rule of finding 93: 10 commits, 0 labels "Site NN" in the added lines and the messages.
- The checks of B5 part 1 on `b5-bfsg` (20:53 to 21:07): `npm test` 1,584 of 1,584; `npm run test:integration` scanner 90 of 90, worker 65 of 65; `npm run typecheck` no errors; `npm run build:web` passes without example data; `npm run visual` home, scan screen and report 0.000 % at both widths, the BFSG page 0.000 % in all 10 comparisons against the reference with the decided dimming (at most 0.550 % against the unchanged reference, 390 px start state); `npm run motion` every animation without difference, BFSG 7 clicks with the same transitions and 35 frames per width 0.000 %; `npm run a11y` axe 0, Tab in the order of the reference (BFSG 11 and 15 stops), the four paths by Enter and Space as the reference after every key; 0 requests to other hosts.
- Leak search over the full list (273 strings): 0 hits in the added lines of the 10 commits and their messages; the 35 matches in 21 of 471 tracked files are the same false ones as before. `git ls-files local` is empty.
- Merged with `git merge --no-ff` (e8790fc). Branch `texts-fix` from it.

### Step 3: the five services with a risk found most often

- Counted in the latest analysis of each of the 30 test sites (`local/results`, one count per site): Google Tag Manager 8, Google Analytics 6, Google Fonts 5, Google Ads / AdSense 3, YouTube (erweiterter Datenschutzmodus) 2; every other service with a risk at most 1. The 30 reports of `check:report --reports` hold only 27 different sites and tie for the fifth place, so the analysis of the 30 sites decides it.

### Step 4: a general text for every finding

- Every text id the scanner gives is one of `REPORT_TEXT_IDS` (`scanner/src/report/text-ids.ts`, 72 ids); findings, header rows and the notice carry the type `TextId`, so the compiler keeps the list full. `PRIORITY_TEXT_IDS`: the 14 ids of findings with a risk, the only ones that get a card.
- New drafts (`docs/content-drafts.md`, "Session texts-fix") for the 13 ids that had none: `third-party-unknown`, `-grey-zone`, `-unconfirmed`, `security-http-redirect-not-checked`, the eight legal ids (`legal-not-checked`, `legal-impressum-same-page`, `-pdf`, `-failed`, `-not-checked`, `legal-field-not-found`, `legal-datenschutz-no-link`, `legal-accessibility-statement-not-found`) and the card of `security-headers`.
- General steps by class of service (consent-required, usually-consent; precedent is Google Fonts) for the 27 services without a text of their own, and general steps of their own for the five services of step 3; the general steps of Google Analytics and Google Ads say that only the basic implementation of Google's Consent Mode keeps the tags from loading before consent.
- The card of the security headers: "Was passiert" ("{present} von {total}"), "Warum das wichtig ist" (no law named), and one step per header that does not count, from the 21 header drafts of A3 and fix-a6, between a step on where headers are set and a new scan.
- The report page: the general steps of a third-party finding by its service, else by its class; a system tab without steps of its own shows the general steps (a detected Shopware 5 too). The state `fund-ohne-anleitung` now carries text ids the page does not know (as from a newer scanner), so the box "noch keine Anleitung" stays visible as a state.
- Texts of findings that are never a priority (manual checks, hints, parts not checked) are drafts only; the page shows a card only per priority (`docs/decisions.md`).

### Step 5: steps by system for the five services

- The first helper searched the official documentation for all 25 pairs of service and system (18 pairs with at least one step from a page it could read; help.jimdo.com refused automated reading). I proposed 40 steps from it; the second helper opened every source again and tried to refute each step and five claims of the general texts: 33 confirmed (many only in a narrower wording, which is the one used), 10 unconfirmed, 2 refuted.
- In the code: steps by system in 14 of the 25 pairs, 33 checked steps (without "Starten Sie eine neue Prüfung."), each with its source on its line in `docs/content-drafts.md`: Google Fonts (Shopify, Wix, Shopware; WordPress is the reference's, final), Google Analytics and Google Tag Manager (WordPress, Shopify, Wix), Google Ads (Shopify, Wix), YouTube (WordPress, Wix). German menu labels only where a German page of the system shows them (Wix); for Shopify only the English help could be read, so its steps name no German label.
- Left out (the tab shows the general steps), 11 pairs: every Jimdo pair (no page could be read); Shopware for Analytics, Tag Manager, Ads and YouTube (no page says the documented route keeps the script from loading before consent; the YouTube "notice" was a placeholder of a video on the documentation page itself); Shopify for YouTube (nothing documented); WordPress for Ads (Complianz blocks AdSense "cookies", and its setting for Google tags needs Premium and does not name AdSense). Dropped steps: 9 unconfirmed and 1 refuted; the other refuted step (the Complianz question on Google tags) stays only in the narrower form "Bei Complianz Premium …". The four drafts of the reference for Google Fonts outside WordPress: no sentence contradicted, but "meist aus einer App", the German path "Onlineshop › Themes › Code bearbeiten", every Jimdo sentence and the Shopware asset path in @font-face had no source; replaced by checked steps (Jimdo: general steps).
- Two sentences of the general texts were narrowed by the check: the consent tools block "laut Anbieter"; the YouTube step says what the scan measures, not what YouTube stores (unconfirmed).
- Real Cookie Banner is not named as a free option (the plugin page puts most content blockers and the Tag Manager into Pro).

### Numbers against the conditions of the session message (final run, all checks one after the other, 21:31 to 21:54)

- Test: every text id the report builder can give has a text: `web/test/report-texts-complete.test.ts`, 72 of 72 ids with a section marked "Status: Entwurf" in `docs/content-drafts.md`; every id of the example report and the 33 example states is in the list; the 14 ids with a risk each give a whole card ("Was passiert", "Warum das wichtig ist", steps); all 32 known services with a risk have steps; the header card has one step per open header, 21 of 21 header ids have a step.
- Test: no forbidden word of the brief in the texts: 0 in `docs/content-drafts.md`, every file of `web/lib`, `web/components`, `web/app` and the rules data (the test fails on a planted word).
- Every step by system has its source: the same test, 33 of 33 checked steps with a link on their line, the 3 WordPress steps of Google Fonts with the reference as their source.
- `npm run check:report`: every state at both widths, 0 problems (axe 0, every value equal to the JSON, 0 texts outside the window at 390 px, the steps of the header card counted; self-test 9 of 9 changes seen). On the reports of the 30 latest saved captures (`check:report --reports`): 60 of 60 without a problem, axe 0, outside 0.
- `npm test` 1,677 of 1,677 (1,584 before; 92 tests in the new file). `npm run typecheck` no errors. `npm run build:web` passes without example data and without texts of stage D.
- Also run because the example report changed (its second card has tabs now): `npm run test:integration` scanner 90 of 90, worker 65 of 65; `npm run visual` every page 0.000 % at both widths (the report at 390 px had 26 strict pixels in this run, 0 in a rerun of the page); `npm run motion` and `npm run a11y` pass (Tab in the order of the reference, axe 0, 0 requests to other hosts).
- Leak search over the full list (273 strings) for `main..texts-fix`: 0 hits in the added lines of its 4 commits before this one and in their messages; 0 labels "Site NN"; the 35 matches in 21 of the 473 tracked files are the same false ones as before. `git ls-files local` is empty.

### Left for later (`docs/backlog.md`)

- Steps by system for the other 27 services with a risk and for the 11 other findings that can be priorities; the 11 pairs of the five services without confirmed steps; showing the texts of findings that are no priority (a design question).
- Stage C: the review of every text by a native speaker, and a look at the real systems; the German labels of Shopify and of the custom code of Wix, which no German page showed.

### How to look at it

- `npm run preview:examples`, then http://127.0.0.1:3000/bericht/beispiel (the second card, Google Analytics, has system tabs now), http://127.0.0.1:3000/bericht/beispiel/fund-ohne-anleitung (the card of the security headers), http://127.0.0.1:3000/bericht/beispiel/fund-ohne-systeme and http://127.0.0.1:3000/bfsg (the dimmed cards); stop with Ctrl+C.
- The texts with their sources: `docs/content-drafts.md`, "Session texts-fix".

## B5 part 2: the list of manual checks and hints, the security headers, the quality gate (25.11.2026)

Branch `b5-quality`, **not merged** (session message: Fedor looks at the new list first; the merge is the first step of stage C). Session time: about 1 hour 50 minutes (22:11 to about 0:00). No Cloudflare, no deploy, nothing pushed, no listed site opened. Two helpers (Sonnet), both before the measurements: the first looked for official sources of the three WordPress steps of Google Fonts; the second prepared the split of the backlog by a script and then tried to refute the three steps. No helper ran during the final run.

Fedor's answers to the questions of the session of the fix texts and his decision on the manual checks are in `docs/decisions.md` (owner decisions of 25.11.2026, B5 part 2); the technical decisions follow in the technical section.

### Step 2: the list of manual checks and hints ("Bitte selbst prüfen", a state without design)

- Under the finding details and before the help block: every finding of kind `manual` or `hint` that has no card, manual checks first. Built from elements of bericht.html: the head of a section with its count ("2 Punkte", like "5 Dienste gefunden"), a list like "Drei Dinge" without numbers, the grey tag of the Stückliste ("bitte manuell prüfen" or "kein Fund"; not "Hinweis", the label of the note box), the title as h3, one short text that says what to check, the field of the plan where there is one. Nothing in it takes focus, so the Tab order stays the reference's.
- The same hint for several items is one item with their names: three public CDNs "Graubereich: jsDelivr, unpkg, cdnjs", two unknown services, two Impressum fields "Im Impressum nicht gefunden: Anschrift, E-Mail-Adresse", the accessibility checks "Barriere unklar: Links, Schaltflächen"; at most five names, then "und {n} weitere" (the cut list of 80 unknown services).
- Texts for all 25 text ids of a manual check or a hint (drafts, `docs/content-drafts.md`, "Session B5 part 2"), from the drafts of those ids, shortened.
- New example state `/bericht/beispiel/pruefen-und-hinweise` (12 items: every kind once); the example report shows 2 items (the Erklärung zur Barrierefreiheit, jsDelivr), which `npm run visual` and `motion` hide in the comparison (the reference has no list). Unit tests `web/test/report-checks.test.tsx` (8); `check:report` reads the list from the JSON (there exactly when a manual check or hint has no card, its count, every service named, no placeholder, nothing focusable).

### Step 3: the three WordPress steps of Google Fonts of the reference

- One helper found official sources, a second tried to refute them. Step 1 stands only narrower: no official page says that the font is "oft … in den Theme-Einstellungen unter „Typografie“"; confirmed are the styles of block themes ("Typography", German core „Typografie“): "Bei Block-Themes stehen die Schriften in den Stilen des Website-Editors unter „Typografie“." Step 2 as written (OMGF, free; Local Google Fonts; the Font Library of WordPress core also stores Google Fonts on the site's own server). Step 3 is a new scan. Each with its source in `docs/content-drafts.md`; the comparisons put the narrower step 1 into bericht.html as a decided wording (2 places now).

### Step 4: the favicon

- The mark of the header logo on the blue of the paper: `web/app/icon.svg` and `web/app/favicon.ico` (16, 32, 48 px), both linked from every page; no page asks for a missing /favicon.ico any more.

### Step 5: the security headers of our site

- Pages: `web/out/_headers`, written after every build: HSTS (two years), X-Content-Type-Options, Referrer-Policy (no-referrer for the report), Permissions-Policy (41 features off, clipboard-write for our own page), X-Frame-Options DENY, and a CSP per page with `frame-ancestors 'none'`: `script-src 'self'` with the SHA-256 of the inline scripts of Next.js, `style-src 'self'` with `'unsafe-hashes'` and the SHA-256 of the prerendered style attributes. No `unsafe-inline`, no `unsafe-eval`: the style attributes are hashed, and React sets later styles through the CSSOM, which CSP does not restrict. Production: 6 pages, 13 rules, longest line 1,635 of 2,000 characters (the build fails beyond).
- API: every answer carries the same headers (its own CSP `default-src 'none'; frame-ancestors 'none'; …`, no-referrer).
- Checks: the local static server sends `_headers` like the asset worker; every browser check counts CSP violations in the console and fails on any; their own injections go through ways the CSP does not restrict (axe by `page.evaluate`, constructed style sheets, the clipboard read in a page of the check); the pixel contrast takes a page taller than 8,000 px in slices.

### Step 6: our scanner on our own site (`npm run self-scan`, through dev:local)

- 4 of 5 headers count; HSTS does not over http:// (as expected; HTTPS and HSTS after the deploy). 0 third-party services. 0 violations of the accessibility checks (one undecided contrast item: text on the blueprint grid, which our pixel checks measure at 4.5 : 1 or more). System unknown (not detected falsely). The home page through wrangler carries exactly one CSP and every header; the API answer every header.
- Open until stage C: the footer links Impressum, Datenschutz and Barrierefreiheit lead to no page yet (three manual checks of the report), HTTPS and the redirect from http:// (after the deploy).

### Step 7: the backlog for stage C

- `docs/backlog.md` in three sections: before the launch (28 items, each with "Why before the launch"), after the launch, done; grouped by topic. Every item moved verbatim (the old 257 lines checked by script: 0 lost); the three items of our own site done in this session moved to "Done"; two new items before the launch.

### Numbers against step 8 of the session message (final run on a quiet machine, all checks one after the other, 22:52 to 23:27; the integration tests again after it)

- Comparison with the reference by our measures (`npm run visual`, reduced motion): **0.000 % at 1440 and at 390 px on every page that has a reference**: home, scan screen, the report (against the reference with the decided places: the row "Erklärung zur Barrierefreiheit" and the first WordPress step, plus the data schema v1 holds; 0 strict pixels; the finding details 2 and 3 and the new list hidden, as the reference has none), the BFSG page in its start state and at the end of each of the four paths (against the reference with the decided dimming). Printed next to it: the report against the reference with the decided wording only 5.868 % and 6.124 % (the app shorter by 82 and 63 px), against the reference as it is 6.009 % and 6.306 %; BFSG against the unchanged reference at most 0.550 %.
- Motion (`npm run motion`): home 25 of 25, scan screen 44 of 44, report 6 of 6 animations without a difference in target, keyframes, duration, delay, easing or fill; BFSG 0 on load and after each of its 7 clicks the same transitions as the reference; every one of the 134 frames 0.000 %; with reduced motion 0 animations on load and 0 transitions after the clicks. Longer than 5 s moves only the progress bar of a running scan (23 s, `check:scan`); every other animation ends within 4,964 ms (scan screen) and 2,350 ms (report).
- axe-core 4.14.1: 0 violations in every run (`a11y`: home in 6 states per width, scan screen, report, BFSG in 5 states; `check:report`: 34 states at both widths, 68 of 68, also printed; `check:scan`: 54 runs). Contrast by WCAG AA: where axe could not decide, by pixels: lowest 4.89 : 1 (home and scan screen, the grey "1"), 5.27 : 1 (report), 5.15 : 1 (states of the scan screen), 0 texts under the required ratio. Keyboard by the measure of B1: Tab in the order of the reference, home 14 of 14, scan screen 6 of 6, report 20 of 20 and 23 of 23, BFSG 11 of 11 and 15 of 15 with all questions open; every ring whole in the window right after Tab; the weakest ring 1.44 times the required area (report states); the four BFSG paths by Enter and Space as the reference after every key.
- Lighthouse 13.6.0 (`npm run lighthouse`, the production build with its headers, three runs, the median): desktop 1440 × 900 Performance, Accessibility and Best Practices **100 / 100 / 100 on all five pages** (home, BFSG, scan screen, report, report with the cut list); mobile 390 × 844 Performance medians: home 95 (94, 95, 95), BFSG 96 (96, 94, 96), scan screen 95 (95, 95, 96), report 94 (94, 96, 93), report with the cut list 93 (97, 93, 93), all at least 85; mobile Accessibility and Best Practices 100. Errors in the console 0 and CSP issues 0 in all 30 runs.
- The CSP breaks no page: 0 CSP violations in the console in every check (visual, motion, a11y, check:report, check:scan, Lighthouse) and in the end-to-end tests through wrangler. Other console errors only where a check makes them on purpose: the API states of `check:report` (409, 404, 503, no connection: 36) and `check:scan` (refused starts 400, 429, 503 and missing scans: 40), and 4 in `a11y`, where the check presses Enter on the form and the static check server has no API (POST /api/scans answers 404; on the site the API Worker answers it).
- 0 requests to other hosts in visual, motion, a11y, check:report and check:scan. The production build carries no example: routes `/`, `/_not-found`, `/bericht`, `/bfsg`, `/icon.svg`, `/pruefung`; no path with "beispiel" and none of the marker texts of the example and of stage D in `web/out`.
- `npm test` five times in a row without a rerun: 1,693 of 1,693 each time (21 to 23 s; 1,677 before: 8 tests of the list, 7 of the headers, 1 of the API headers). `npm run typecheck` no errors, `npm run build:web` passes. `npm run test:integration`: in the final run scanner 90 of 90, worker 63 of 65: the two end-to-end tests of the scan screen waited with string predicates, which Playwright evaluates with eval inside the page, and the new CSP refused it (the page was right); fixed (functions, 9272e07). Run again alone: scanner 90 of 90, worker 49 of 65 with the SSRF suite stopped at its setup (wrangler's D1 migration step: "fetch failed", a network request of wrangler; the same suite passed in the final run); a third run: scanner 90 of 90, worker 65 of 65.
- Leak search over the full list (273 strings) for `main..b5-quality`: 0 hits in the added lines of its 8 commits before the commit of this file and in their messages; the 35 matches in 21 of the 484 tracked files are the same false ones as before. Rule of finding 93: 0 labels "Site NN" in the added lines and the messages. `git ls-files local` is empty.

### Noted, not changed

- The example build (never deployed) has 71 pages, 143 rules and a longest line of 2,661 characters in its `_headers`, beyond the limits of Workers Static Assets; the local static server reads it whole, so every check ran with the CSP of each page. The production build has 6 pages and 13 rules.
- `npm run visual` prints "3 finding details after the first hidden" for the report: it counts the list "Bitte selbst prüfen" among them (2 cards and the list); `npm run motion` names both.

### How to look at it

- `npm run preview:examples`, then at full width and at 390 px: http://127.0.0.1:3000/bericht/beispiel/pruefen-und-hinweise (the new list "Bitte selbst prüfen" with every kind of item), http://127.0.0.1:3000/bericht/beispiel/gekuerzt (a group of 80 unknown services: five names and "und 75 weitere"), http://127.0.0.1:3000/bericht/beispiel (the example: two items under the cards; the WordPress tab of Google Fonts with the narrower first step), http://127.0.0.1:3000/bericht/beispiel/dienste-markierungen; the favicon in the tab of the browser; stop with Ctrl+C.
- `npm run preview` (the production build with its headers): the headers of any page in the network panel of the browser's developer tools; `npm run self-scan` repeats the scan of our own site, `npm run lighthouse` the Lighthouse runs.

## C0: merge of B5, full cards for every finding with a risk (26.11.2026)

Branch `c0-findings`, **not merged** (session message: Fedor looks at the cards first). `b5-quality` is merged into `main` (8ff4ae9, a real merge); stage B is closed with it. Session time: about 1 hour 35 minutes (0:25 to about 2:00). No Cloudflare, no deploy, nothing pushed, no listed site opened (the 30 reports were built from saved captures in B4 part 2). One helper (Sonnet), a read-only review of the code of the cards: no defect in the cards, their ids, the heading levels or the tests; three small points, kept and put into `docs/backlog.md` (below).

Fedor's answers to the questions of B5 part 2 and the scope of this session are in `docs/decisions.md` (owner decisions of 26.11.2026); the technical decisions follow in the technical section.

### Step 1: the checks of B5 part 2 with the headers of production

- `check:report` and `check:scan` build the production first, so they ran on its `_headers`; the 30 saved reports (`check:report --reports`, which does not build) had last run in the session of the fix texts, before the CSP existed (and before the list "Bitte selbst prüfen"). Now every check refuses the `_headers` of the example build and counts each page of ours with the CSP it came with (`productionHeaderRules`, `watchDocuments`, `documentHeaderProblems` in `web/scripts/browser-setup.ts`).
- On `b5-quality`: `check:report` 0 problems, 137 pages loaded, 137 with the CSP of the production `_headers`, 0 CSP violations; `check:scan` 0 problems, 102 pages (`/pruefung` 80, `/` 22), 102 with that CSP, 0 CSP violations; the 30 saved reports at both widths 0 CSP violations, but the list check flagged one report at both widths: a host name of an unknown service (a string of the page) held a part that looked like one of our text ids. The page was right; the check now looks for a placeholder or a text id only in our own text (the strings of the page in `<bdi>` left out). Run again: 60 of 60 without a problem, 60 pages with the production CSP, 0 CSP violations. The real data of a report needs no hash the build does not have.

### Step 2: the rule of finding 93, the leak search, the merge

- 10 commits of `b5-quality`: 0 labels "Site NN" in the added lines and the messages. Leak search over the full list (273 strings): 0 hits in the added lines and the messages; the 35 matches in 21 of 484 tracked files are the same false ones as before. `git ls-files local` is empty. Merged with `git merge --no-ff` (8ff4ae9). Branch `c0-findings` from it; the code of the cards was written in a scratch worktree while the checks of step 1 ran.

### Step 4: the cards (Fedor's answer 2 of B5 part 2; a state without design)

- Every finding with a risk beyond "Drei Dinge" (a finding or a manual check with a risk, the builder's rule for the plan) gets the full card of the plan's cards: number, title, field, "Was passiert", Soll and Ist, "Warum das wichtig ist", "Gefunden im Quelltext", the "Montageanleitung" with the system tabs where our texts have steps by system. In the order of the plan as if it went on (risk, then findings before manual checks, then the order of the report), numbered on (`fund-4`, …); the links of "Drei Dinge" lead to the three cards of the plan only.
- Order on the page: the three cards as in the reference, then the section "Weitere Punkte mit Risiko" with its count ("6 Punkte"; the head of the Stückliste; drafts in `docs/content-drafts.md`, "Session C0"), then "Bitte selbst prüfen", which leaves out every carded finding (a manual check with a risk was in the list before when it was not one of the three). The titles of the further cards are h3 and their parts h4, with the classes of the plan's h2 and h3: they look like the plan's cards and the outline has no skipped level.
- New example state `/bericht/beispiel/weitere-funde` (six further cards: the Meta Pixel with general steps, no Impressum link as a manual check, YouTube with system tabs, the contrast, the images, the security headers). The example of the reference gets three (Google Tag Manager with system tabs, the images, the security headers); `npm run visual` and `motion` hide that section like the cards after the first.
- Unit tests `web/test/report-more-cards.test.tsx` (10).

### Step 5: the checks know the further cards

- `check:report`: as many cards as findings with a risk, the further ones under their heading with the right count, right after the plan's cards and before the list, their titles h3, no heading level skipped; the self-test changes one more finding into one with a risk and sees the missing card. `--reports` now runs the whole check of a state on each saved report (contrast by pixels, Tab and the focus ring by the measure of B1, the system tabs by keyboard, print, the copy buttons, motion).
- The first final run found, with that Tab check, a tab panel of a plan's card in two saved reports at 390 px (the general steps of a long card, 837 px high in a window of 844 px): after Tab its box ended 1 px below the window, because the browser kept the 8 px scroll margin of the controls. Not caused by the further cards; the saved reports had no Tab check before. Its ring lies 3 to 6 px inside the box, so the panel gets `scroll-margin: 0` (`docs/decisions.md`); then it lies whole in the window (7 to 844 px). The checks the change touches ran again (below).

### Numbers against step 5 of the session message (final run 0:55 to 1:29; after the fix of the panel `npm test`, `check:report`, the saved reports, `visual`, `motion` and `a11y` again, 1:36 to 1:58)

- The example report against the reference by our measure (`npm run visual`, the reference with the data schema v1 holds and the two decided places; the cards after the first, the section of the further cards and the list hidden): **0.000 % at 1440 and at 390 px**, 0 strict pixels. Home, scan screen and the BFSG page (start state and the end of each of the four paths): **0.000 % at both widths, 0 different pixels** (16 comparisons). Printed next to it: the report against the reference with the decided wording only 5.868 % and 6.124 %, as before.
- `check:report` on every state (35 states, 70 runs at both widths, the new state included): 0 problems; every value equal to the JSON; every finding with a risk has a card; axe 0, also printed; contrast by pixels 1,568 texts where axe could not decide, lowest 5.27 : 1, 0 under the required ratio; Tab in the order of the reference with 7 to 26 stops, the weakest ring 1.44 times the required area at 3 : 1, every ring whole in the window; 0 animations with reduced motion, the longest with motion 2,350 ms; at 390 px no text outside the window outside a scroll box; 141 pages loaded, 141 with the CSP of the production `_headers`, 0 CSP violations; self-test 15 differences for 10 changed values, none missed. The state `weitere-funde`: 23 and 26 Tab stops, four tab lists by keyboard.
- The 30 saved reports (`check:report --reports`, 60 runs): 0 problems; values equal to the JSON; 92 cards, 21 of them further cards in 10 reports (at most 4 in one), each finding with a risk with its card; axe 0, also printed; contrast by pixels 2,010 texts, lowest 5.27 : 1; Tab 12 to 24 stops, the weakest ring 1.44, every ring whole in the window; 0 texts outside the window at 390 px; 120 pages, 120 with the production CSP, 0 CSP violations.
- `check:scan` (first final run; nothing of the scan screen changed after it): 0 problems, 102 pages with the production CSP, 0 CSP violations.
- `npm run motion`: every animation of home, scan screen and report without a difference, every frame 0.000 %; BFSG 7 clicks with the same transitions, 35 frames per width 0.000 %; reduced motion 0 animations. `npm run a11y`: axe 0 in every run; Tab in the order of the reference: home 14 of 14, scan screen 6 of 6, report 20 of 20 and 23 of 23 (4 stops of the further and second cards measured apart, as the reference has one card), BFSG 11 of 11 and 15 of 15; every ring whole in the window.
- Requests to other hosts: 0 in visual, motion, a11y, check:report (states and saved reports) and check:scan.
- `npm test` 1,703 of 1,703 (1,693 before; 10 new), in both runs. `npm run typecheck` no errors. `npm run build:web` passes: routes `/`, `/_not-found`, `/bericht`, `/bfsg`, `/icon.svg`, `/pruefung`; 6 pages, 13 rules, longest line 1,635 characters; no example data and no text of stage D in `web/out`. `npm run test:integration`: scanner 90 of 90; worker 31 of 65 in the final run (34 of the 36 tests of the CDP capture got empty captures; nothing in `worker/` or `scanner/` changed in this session), run again alone 65 of 65.
- Leak search over the full list (273 strings) for `main..c0-findings`: 0 hits in the added lines of its 3 commits before this one and in their messages; the 35 matches in 21 of 485 tracked files are the same false ones as before. Rule of finding 93: 0 labels "Site NN". `git ls-files local` is empty.

### Noted, not changed (`docs/backlog.md`)

- The help block names the tasks of "Drei Dinge" only, not those of the further cards (the example would otherwise differ from the reference). Every tab list is named "System wählen", now often more than three on a page. The section of the further cards is a named region, the other sections are not.

### How to look at it

- `npm run preview:examples`, then at full width and at 390 px: http://127.0.0.1:3000/bericht/beispiel/weitere-funde (six further cards), http://127.0.0.1:3000/bericht/beispiel (three further cards under the plan's three); stop with Ctrl+C.

## C0 part 2: the names of the tab lists, the merge of `c0-findings`, stable integration tests (26.11.2026)

`c0-findings` is merged into `main` (42bd92f, a real merge) after the names of the tab lists and a repeat of its checks; then the branch `c0-stability` from `main` found and fixed the cause of the failures of `npm run test:integration`. `c0-stability` is merged into `main` (a real merge) after three full cycles in a row without a failure and without a rerun. Session time: about 2 hours 5 minutes (11:21 to about 13:25). No Cloudflare, no deploy, nothing pushed, no listed site opened (the 30 saved reports are files under `local/`). No helper.

Fedor's answers to the three questions of C0 and the plan of this session are in `docs/decisions.md` (owner decisions of 26.11.2026, C0 part 2); the technical decisions follow in the technical section.

### Step 1: the names of the tab lists (Fedor's answer 2)

- Every tab list of the system tabs is named "System wählen:" and the title of its card ("System wählen: Google Fonts laden vor der Einwilligung"): the list points at itself (its `aria-label`) and at the title of its card (`fund-N-titel`) with `aria-labelledby`, so a string of the scanned page in a title stays a text node in `<bdi>`. The colon is a draft (`docs/content-drafts.md`). Nothing visible changes.
- Unit test `web/test/report-tab-names.test.tsx` (31 tests): the names computed from the markup on the example and every state with a report, each the title of its card, none twice, only our own text in the attribute, also with a string of the page in a title; on the old code 8 of them fail. `check:report` reads the names Chrome computes (its accessibility tree) on every state and every saved report; its self-test gives two lists one name and sees it.

### Step 2: the checks of `c0-findings` and the merge (final run 11:28 to 12:05; the integration tests once more alone, 12:07 to 12:15)

- Names of the tab lists: on the states 10 runs with tab lists (4 states with 1, `weitere-funde` with 4), on the 30 saved reports 18 runs (9 reports with tab lists, 38 lists, at most 3 on a page); every name that of its card, none twice; the self-test saw the doubled name.
- `npm test` 1,734 of 1,734 (1,703 before; 31 new). `npm run typecheck` no errors. `npm run build:web` passes (6 pages, 13 rules, longest line 1,635 characters; no example data and no text of stage D in `web/out`).
- `check:report`: 0 problems on every state at both widths; 142 pages loaded, 142 with the CSP of the production `_headers`, 0 CSP violations, 0 requests to other hosts. The 30 saved reports: 0 problems, 120 pages with that CSP, 0 CSP violations. `check:scan`: 0 problems, 102 pages with that CSP, 0 CSP violations.
- `npm run visual`: 0.000 % at 1440 and 390 px on every page with a reference (home, scan screen, report by our measure, BFSG in its start state and at the end of the four paths). `npm run motion`: no difference in any animation, every frame 0.000 %. `npm run a11y`: 0 problems, axe 0 in every run.
- `npm run test:integration` in the final run: scanner 90 of 90, worker 64 of 65: "a flood beside an ordinary page" missed the last request of the ordinary page (not the failure of C0; see step 4). Fedor allowed one repeat of the integration tests, alone: scanner 90 of 90, worker 65 of 65. The branch changes no line in `worker/` or `scanner/`.
- Leak search over the full list (273 strings) for `main..c0-findings`: 0 hits in the added lines of its 6 commits and in their messages; the 35 matches in 21 of 486 tracked files are the same false ones as before. Rule of finding 93: 0. `git ls-files local` is empty.

### Step 4: the cause of the failures of the integration tests (`c0-stability`)

- Nothing was left of earlier runs that the tests share: before and after every run of this session no Chrome of Playwright, no workerd and no node of ours ran (the laptop was started at 11:16). Left are temp folders: 201 `miniflare-*` (210 MB; four more after every integration run, `taskkill /F` gives wrangler no chance to clean up) and 32 Chromium profiles (131 MB, old); every run makes new folders with random names, so they cause nothing (`docs/backlog.md`). What the tests do share is the ports the operating system gives.
- **The cause: the ports.** The dynamic port range of this laptop is 1024 to 15000 (`netsh int ipv4 show dynamicport tcp`; the Windows default is 49152 to 65535), and Windows gives every `listen(0)` the next port of it (3,000 servers one after the other: +1 in 2,981 steps, port 10080 given once). The range holds the 19 bad ports of the Fetch standard from 1024 on. Chrome refuses an address on them before any connection (`net::ERR_UNSAFE_PORT`, 17 of them in the Chromium of Playwright 1.65), the fetch of Node (undici, also inside Miniflare) too ("fetch failed", cause "bad port"). Whatever got such a port, a fixture server, the local runtime of wrangler or the debugging port of Chrome, could not be reached.
- Proof for each failure Fedor named: (1) C0, empty captures: every failed test of C0 ended with `net::ERR_UNSAFE_PORT`; with the fixture server of the CDP tests put on port 5060 the same 34 of 36 tests fail (the same names). (2) B5 part 2, wrangler "without network": with the counter of the ports moved to 6663 the local D1 of the unit tests (wrangler's `getPlatformProxy`, as `worker/test/d1.ts`) got 6665, 6666 and 6667 for workerd and answered "fetch failed, cause: bad port" after 1.2 s, then hung in its stop; with the bad ports held the same steps gave `{"one":1}` after 0.8 s. (3) The crash 0xC0000409 of B3 part 2 is not explained: no record in the event log of Windows, in no other saved log, not seen in this session (`docs/backlog.md`).
- **The fix:** `holdBadPorts()` (`scanner/src/local/ports.ts`) binds the 19 ports on 127.0.0.1 and ::1 while a run lives, so the operating system cannot give them to anything that asks for port 0, in any process: the global setup of `npm test` and of both integration configs, the static server of the web checks (`visual`, `motion`, `a11y`, `check:report`, `check:scan`, `lighthouse`) and the dev site (`dev:local`, `self-scan`, the test of the scan screen). No change to the machine; it holds on any range. Tests: Node's fetch refuses each of the 19 ports; while held none can be bound and 300 servers on port 0 get none of them; Chrome refuses 17 of them (integration). Once around the whole range (13,791 and 13,779 servers on port 0 one after the other, 5 s each): without the hold the operating system gave all 19 bad ports, with it none.
- **A second cause, found in the final run of step 2:** "a flood beside an ordinary page" depended on the load of the machine. The flood holds up the whole browser until its capture ends (0.4 to 2.6 s alone in fix-a4): of its 2,000 requests 13 to 18 reach the server, and the requests of the ordinary page reach it 0.96 to 1.31 s after its document (also from another site, so not a shared renderer). The ordinary page made a request every 400 ms only, so it could be silent for the 1.5 s of a quiet network meanwhile and its capture end before its requests. Its new page keeps one request open until the test releases it after the flood's capture, then makes its six requests at once; the test checks all six and none of the flood's. Passed 2 of 2 on a quiet machine, 2 of 2 with 18 busy threads and with the release 3 s late. The product side (a scan beside a flood in the same browser) is in `docs/backlog.md`.

### Numbers against step 5 of the session message (three full cycles in a row, no rerun, 12:34 to 13:15)

- Cycle 1 (12:34 to 12:48), cycle 2 (12:48 to 13:02), cycle 3 (13:02 to 13:15), one script, which would have stopped at the first failure: **every step of every cycle passed the first time.**
- `npm test`: 1,736 of 1,736 in each cycle (1,734 on `main` plus the 2 tests of the bad ports).
- `npm run test:integration`: scanner 91 of 91 (90 plus Chrome on the bad ports) and worker 65 of 65 in each cycle.
- `npm run check:report`: 0 problems in each cycle; both self-tests saw their change (15 differences for 10 changed values; the doubled name of a tab list); 142 pages with the CSP of the production `_headers`, 0 CSP violations, 0 requests to other hosts.
- In no run did the hold miss a port (it prints only then). After each cycle no Chrome of Playwright, no workerd and no node of ours ran; four more `miniflare-*` temp folders each time (`docs/backlog.md`).
- `npm run typecheck` no errors on `c0-stability`.

### How to look at it

- `netsh int ipv4 show dynamicport tcp` shows the range; the logs of the runs are in `local/runs/` (`c0p2-final-*`, `c0s-*`).

## C1: the measurements on Cloudflare before the launch, the temp folders of the tests (26.11.2026)

Branch `c1-measure`, **merged into `main`** (a real merge). Session time: about 1 hour 15 minutes (15:29 to about 16:45). Cloudflare: four lab Workers on workers.dev and one lab D1 database (EU), 15:53 to 16:21, all deleted and checked; **82.9 s of browser time** in 9 sessions (the session allowed 180 s). No deploy of the product, nothing pushed, no product code changed. No helper.

Fedor's answers to the three questions of C0 part 2 are in `docs/decisions.md` (owner decisions of 26.11.2026, C1).

### Step 2: the temp folders of the integration tests

- Both integration configs give each run a temp folder of its own (`scanner/test/support/integration-temp.ts`: TEMP, TMP and TMPDIR set by the global setup before the test workers start; wrangler's `miniflare-*` folders, the Chromium profiles and the persist folders of the tests land there) and delete it at the end; a folder of a killed run is deleted by the next run, a folder that holds a link never. Unit test `scanner/test/integration-temp.test.ts` (3).
- Two integration runs (step 2 and the final run): 0 new folders in the temp folder of Windows, 0 run folders left (C0 part 2: four more `miniflare-*` after every run).
- Deleted once (none held a link): 213 `miniflare-*`, 32 `playwright_chromiumdev_profile-*`, 24 `playwright-artifacts-*`, 2 `wc-dev-*`, 146 MB, 0 failures. Not deleted, because no run of the tests made them (named in the report for Fedor): `wc-a1-before` and `wc-before` (21.11.2026, from session A1) and 12 `scoped_dir*` folders of Chrome itself.

### Step 3: the lab, on plain wrangler dev first (0 Cloudflare minutes)

- Lab pages Worker `worker/src/lab/pages.ts` (configs `wrangler.lab-pages.jsonc` and `wrangler.lab-tracker.jsonc`): invented pages at "/" of a host of their own (the scan checks only the homepage), the page chosen in the lab D1: the flood of our fixtures, a page that calls `tracker.example` 2 s after its script (quiet, or busy with six requests before), the six heaviest 2 MiB pages of the HTML reader of fix-a4, a small and a slow page; `/lab/fetch-errors` with fixed addresses only. The lab API Worker got `/lab/forget` (its cache forgets finished scans). Driver `scanner/src/local/c1-lab.ts`, local start `scanner/src/local/c1-lab-dev.ts`.
- Every step ran locally first. What the laptop showed: three of the six heavy pages were a few characters over 2 MiB and failed the quick check before the reader (now cut to exactly 2 MiB); the quiet tracker page alone was missed (the browser never sent the request); a refused connection reads "Network connection lost." in workerd.

### Step 4: the measurements on Cloudflare (`docs/measurements/c1.md`)

- **Tabs against one by one**, Sites 06, 10 and 14: as tabs one browser of 10.76 s for all three, one by one 27.6 s in three; every report `complete`. Same hosts and findings: Site 10 yes (9 and 9); Site 06 and Site 14 no (1 to 3 hosts and 1 finding differ). The differing services also vary between single loads of the same sites in the saved captures (2 of 6 and 0 of 9), so the tabs are not shown as the cause. A repeat of both runs was refused by the automatic check of the session (more visits of the listed sites than asked for).
- **Found on the way, product:** a refused second browser launch marked the whole UTC day as used up after 9.7 s of the 540 s budget, and the next two checks were quick checks. The queue counts the 20 s between launches from its own mark before `acquire`, Browser Run's session began 0.95 s later; `#ensureBrowser` takes a refused launch for the day's limit when Browser Run reports 0 s to wait right after. The lab scan Worker was deployed again to reset the object; with 30 s between starts everything else ran as planned.
- **Flood beside a tracker after 2 s:** on Cloudflare seen 4 of 4 (quiet and busy page, alone and beside the flood; at 2,041 to 2,286 ms); the flood `page-limit` each time. On the laptop the quiet page alone was missed.
- **fetch errors in a Worker:** on Cloudflare no exception for any address we may use: Cloudflare answers with HTTP error pages (403/1003 for IP addresses and localhost, 404/1042 for our own host on port 444, 530/1016 for a name that does not exist); `probeHttps` takes them for `http-error`, so the report says "bitte manuell prüfen", never "ohne HTTPS" from a refusal.
- **HTML reader in the queue object:** 40 ms on a small page, 521 to 1,275 ms CPU on five heavy pages; 2 MiB of empty `<p>` reset the object for its memory ("exceeded its memory limit and was reset", 3 times in 2 runs, 2,068 to 3,075 ms CPU before it); the alarm ran again and the report was saved.
- **API Worker CPU on status and cancel:** 70 status reads and 19 cancels with their tail event, 0 to 8 ms, 0 above 8 ms; the first requests of 17 fresh instances 1 to 8 ms; 8 ms three times in all; 18 requests without a tail event (13 status reads under the shared tail, 5 cancels of a finished scan). Starts for comparison: 21, at most 9 ms.
- **One full check up to the report page:** Site 10, the head shows "Aufgerufen aus: Schweden" with its note; `report-check --reports` with that report 0 problems at 1440 and 390 px, 0 CSP violations, 0 requests to other hosts.
- The queue object during the browser runs: 110 events, all `ok`, at most 696 ms CPU.

### Step 6: the lab deleted

- `wrangler delete` of the four lab Workers: each "Successfully deleted"; the three workers.dev addresses answer 404 with error 1042, the API "This Worker does not exist" (code 10007) for all four names. `wrangler d1 delete`: deleted, `wrangler d1 list` shows 0 databases. `LAB_TOKEN` removed from `worker/.dev.vars`, the configs with the database id deleted.

### Numbers against step 7 of the session message (final run 16:24 to 16:32, nothing else running)

- `npm test`: 1,739 of 1,739 (1,736 on `main` plus the 3 tests of the temp folder).
- `npm run test:integration`: scanner 91 of 91, worker 65 of 65; 0 new temp folders.
- `npm run typecheck`: no errors.
- Leak search over the full list (276 strings: the 273 of C0 plus the workers.dev subdomain of the account, the id of the lab database and the account id): 0 hits in the added lines of every commit of `main..c1-measure` and in their messages (run again right before the merge), 0 values of the shape of the lab token; the 36 matches in 22 of 498 tracked files are the false ones of C0 plus the address of our future site in the brief. One comment of commit c63e262 named the local folder of the review; removed in 3f6c3c7 (history not rewritten, it holds no site data). Rule of finding 93: every "Site NN" of the branch stands next to plain numbers or the state of our check. `git ls-files local` is empty.

### Noted, not changed (`docs/backlog.md`, "Before the launch")

- The refused second launch that ends the day's full checks; the HTML reader that resets the queue object on one page; the tracker 2 s after a quiet page; the comparison of tabs and one by one; status and cancel at 8 ms.

### How to look at it

- `docs/measurements/c1.md`; the raw data in `local/c1/` (reports, tails, summaries), the logs of the final run in `local/runs/c1-final-*`.

## C2: the fixes after the measurements of C1 (26.11.2026)

Branch `c2-fixes`, **merged into `main`** (a real merge). Session time: about 1 hour 20 minutes (18:16 to about 19:35). Cloudflare: four lab Workers on workers.dev and one lab D1 database (EU), about 18:55 to 19:03, all deleted and checked; **23.56 s of browser time** in 5 sessions (the session allowed 60 s). No deploy of the product, nothing pushed. One helper (Sonnet: the Cloudflare docs on the texts of Browser Run's refusals), none during the measurements.

Fedor's answers to the three questions of C1 are in `docs/decisions.md` (owner decisions of 26.11.2026, C2).

### Step 2: fix 1, a refused browser launch is not the end of the day (`worker/src/queue/launch.ts`)

- The mark of the last launch is taken when `acquire` returned (the session exists then), and the next new browser waits 20 s plus a margin of 2 s from it (`launchMarginMs`). Any error of `acquire` gets one more attempt after 22 s (longer if Browser Run's reading asks for it, at most 60 s). The day is marked used up only by Browser Run's documented answer ("Browser time limit exceeded for today") or by its own count of the day's browser time; a second refusal without that ends the waiting scans as our error, never as a quick check (its note promises the full check for tomorrow). Refusals, waits and launches without a browser are in the object's `/stats`.
- Tests: `worker/test/launch.test.ts` (19: each case, the C1 timeline against a fake Browser Run that counts 20 s from its session's start, and a control of the old rule) and 4 through the production queue object (`worker/test/queue-object.test.ts`: refused once → full check and the next one full; refused twice → our error, no quick check, day open; the daily answer → quick check, day used up; Cloudflare's count at the budget → quick check). On the object of `main` 3 of the 4 fail.
- Plain `wrangler dev` (`c1-lab-dev.ts` with the new lab launcher Worker): 8 of 8 checks full, the second and third launch waited 17.1 s, the day not used up.

### Step 3: fix 2, the HTML reader of the quick check stops at 20,000 elements

- `SNAPSHOT_MAX_ELEMENTS` = 20,000 (the largest homepage of the 30 test sites has 4,704 elements in its saved HTML, the median 1,076): the reader stops before the next start tag; the snapshot says `elementsTruncated` (and `textTruncated`, `linksTruncated`, so a missing Impressum link stays a manual check); the report names `homepage-elements` or `impressum-elements` in `truncated.page` instead of the text and links cut of that page. Two new German lines in the existing note under the head of the report, drafts (`docs/content-drafts.md`, "Session C2"); schema and `docs/report-schema.md` updated.
- Memory (a worker thread with a hard heap limit, young generation 4 MB; 36 synthetic pages of 2 MiB: the six of fix-a4, the hostile pages of the CPU tests, more): the reader loaded 11 to 12 MB; the largest page needed 262 MB before (2 MiB of empty `<p>` 260 MB; C1 reset the queue object there) and 30 MB after, so at most 19 MB above the baseline. Test `scanner/test/reader-memory.test.ts`: every page within the baseline plus 32 MB, and a control that ends out of memory; with the reader of `main` it fails on the first page. `scanner/test/reader-elements.test.ts` (6): the limit exactly, what is read before it, the mark through the capture's limits, the report with an Impressum link after the limit (a manual check, not a finding).

### Step 4: item 3, a lower bound of the observation (from the saved captures, no visit)

- What a lower bound adds to a full check on average (the waiting ends at the quiet network, 1.5 s after the last request, or at 15 s; a bound M adds max(0, M − that end)): on Cloudflare, 35 checks of real sites of A2 and A3: 3 s +0.13 s (12 checks affected, at most 1.19 s), 5 s +1.38 s, 8 s +3.79 s; on the laptop, 187 captures: +0.03, +0.49, +2.10 s. Browser seconds are Cloudflare's: **3 s** is the longest within 1 s. A lower estimate: a request in the added time would lengthen the waiting further.
- `CAPTURE_SETTINGS.minObserveMs` = 3,000; both browser adapters end the waiting through one rule (`networkQuietNow`); the Impressum is not affected. Tests: the rule (capture-helpers) and, in both adapters, a quiet page that loads a tracker 2.8 s after its script: seen with the bound, missed without it (control).
- The sentence for "So prüfen wir" is a draft in `docs/content-drafts.md` ("Session C2").

### Step 5: fix 1 on Cloudflare (`docs/measurements/c2.md`)

- Three full checks of an invented lab page, each started as soon as the one before was done: the queue waited for its spacing (sessions 22.5 s apart), 0 refusals. Then the lab launcher Worker opened and closed one browser, and a fourth check started 0.9 s later: Browser Run refused its first launch ("Unable to create new browser: code: 429: message: Rate limit exceeded"), the queue waited 22 s and the second attempt gave the full check. Every report `complete`, mode `full`; the queue's day: 4 full, 0 quick, `exhausted: false`.
- Browser Run's `limits()` right after the launcher's close read 1 acquisition allowed and 0 to wait: the reading does not show the 20 s rule, so the queue's own spacing is what keeps it.
- Browser time: 5 sessions, 23.56 s by the history; Cloudflare's count of the day 82.924 s before and 106.481 s after. The queue object: 66 events, all `ok`, 0 exceptions, at most 95 ms CPU.
- Lab deleted: the four Workers "Successfully deleted", their workers.dev addresses HTTP 404 with error 1042, `wrangler deployments list` "does not exist" (10007) for all four names; the lab database deleted, `wrangler d1 list` 0 databases; `LAB_TOKEN` removed from `worker/.dev.vars`, the generated configs with the database id deleted.

### Step 6: the old copies in the temp folder

- `wc-before` and `wc-a1-before` (from session A1) were no git worktrees (no `.git`, not in `git worktree list`, no links inside; 31 and 33 result files of 0.5 MB each): removed with `Remove-Item`, both gone.

### Numbers against step 7 of the session message (final run 19:04 to 19:27, nothing else running)

- `npm test`: 1,771 of 1,771 (1,739 on `main` plus 19 of the launch, 4 through the queue object, 6 of the limit of elements, 2 of the memory, 1 of the waiting rule).
- `npm run test:integration`: scanner 93 of 93, worker 67 of 67 (2 new in each: the late tracker and its control); 634 s, longer than before because every fixture page is now observed for 3 s at least.
- `npm run typecheck`: no errors. `npm run build:web`: passes.
- `npm run check:scan`: Problems 0 (102 pages of ours, all with the CSP of the production `_headers`, 0 CSP violations). `npm run check:report`: Problems 0 (142 pages, all with that CSP, 0 CSP violations).
- Leak search over the full list (276 strings, those of C1; the lab token and the lab database id of C2 no longer exist locally, so values of their shapes were searched instead: 0 of 64 hex characters, 0 UUIDs but the zero placeholder of the lab configs): 0 hits in the added lines of every commit of `main..c2-fixes` and in their messages (run again right before the merge); the 36 matches in 22 of 507 tracked files are the false ones of C1. Rule of finding 93: no "Site NN" in the added lines of the branch. `git ls-files local` is empty.
- The lab deleted and checked (step 5), `LAB_TOKEN` removed from `worker/.dev.vars`.

### Noted, not changed (`docs/backlog.md`)

- A check that needs a new browser right after another waits up to 22 s (before: 20 s); Browser Run's `limits()` does not show the 20 s rule (`docs/backlog.md`, "Before the launch → Measurements on Cloudflare").
- The queue object keeps its measurements (`/stats`: browsers, refusals) in memory only; in the lab the object was restarted between the third and the fourth check, so `/stats` showed the fourth browser only (the day's counters are in its storage and showed all four). Lab only, not changed.
- The new German lines (`homepage-elements`, `impressum-elements`) and the sentence for "So prüfen wir" are drafts for the native speaker of stage C.

### How to look at it

- `docs/measurements/c2.md`; the raw data in `local/c2/` (summaries, reports, the tail of the queue object), the logs of the final run in `local/runs/c2-final-*`.

## C3: bot protection with ALTCHA and the scan form (26.11.2026)

Branch `c3-altcha`, **not merged** (Fedor looks at the pending state first; the brief of stage C, C3). Session time: about 1 hour 30 minutes (19:53 to about 21:25). No Cloudflare, no listed site opened, no deploy, nothing pushed. One helper (Sonnet, `web-fetch`: the Cloudflare docs of the Rate Limiting binding and of the free plan of Durable Objects), none during the measurements.

Fedor's answers to the two questions of C2 and the rules of the session are in `docs/decisions.md` (owner decisions of 26.11.2026, C3).

### Step 1: the brief of stage C on `main`

- `docs/brief-c.md` committed on `main` (8616b08) with C1 and C2 marked done on 26.11.2026 in its status and log; `docs/brief.md` has a line in its log that stage C runs by it. Then the branch `c3-altcha` from `main`.

### Step 3: the lower bound of the observation as a setting

- `minObserveMsOf` (`scanner/src/capture/settings.ts`): production 3 s; `WC_MIN_OBSERVE_MS=0` in both integration configs lowers it for the local adapter and the test helpers of the Cloudflare adapter, and as `DEV_MIN_OBSERVE_MS` for the queue object in local `wrangler dev` (read only with the dev switch); only whole numbers from 0 to 3,000, so never longer. The tests of the bound in both adapters set 3 s themselves (seen with it, missed without it). Unit test of the setting.
- `npm run test:integration`: 651 s on `main` (scanner 323.6 s, worker 325.5 s; 93 and 67 tests), 502 s after step 3 (216.8 s and 283.0 s; the same tests, all passed) and 506 s in the final run with ALTCHA (225.7 s and 278.9 s).

### Step 4: ALTCHA on the start, the pending state, noscript, the visitor limits

- altcha-lib 2.8.0 (24.10.2026; MIT in its `LICENSE.txt` and `package.json`; no dependencies), an exact version in worker, web and scanner (dev); the lockfile got only it (seven nested optional wasm entries changed only their flags; `tldts` still 7.5.5). The widget package `altcha` is not used (`docs/decisions.md`, C3).
- The queue object makes the challenges (`GET /challenge`; deterministic mode, PBKDF2/SHA-256, 1,000 iterations, a counter from 750 to 1,500, five minutes) with the new Worker secret `ALTCHA_HMAC_KEY` and verifies a solution before anything else of the start: two HMACs (0.22 ms in Node), refused when missing, malformed, wrong, expired or replayed (403 `verification-failed`, no D1 query); accepted once (the nonce in memory and in the object's storage until it expires). Without the key 503 `not-configured`. The API Worker only checks the form (`worker/src/api/altcha-payload.ts`) and passes `/api/challenge` on; it still imports no package (api-bundle test). Why the object: the API Worker's starts measured up to 9 ms of CPU in C1 already.
- The page (`web/lib/altcha.ts`, `altcha-worker.ts`): after "Website prüfen" it fetches the challenge, checks its form, solves it in up to four web workers of our build (Turbopack's worker loader under `/_next/static`, no `blob:`) and sends the solution. CSP: `worker-src 'self'`, still no `unsafe-inline`, no `unsafe-eval`.
- The form: "Prüfung wird gestartet." in a status region of its own (there from the first paint), the button `aria-disabled`; a refused solution has its own message; `<noscript>` lines on the home page and the scan screen. Texts are drafts (`docs/content-drafts.md`, "Session C3"). Example pages `/beispiel/formular/gestartet` and `/beispiel/formular/sicherheitsaufgabe`.
- Visitor limits: the start's budget unchanged (5/h and 15/day, 20/h and 60/day); status and report, cancel, and challenge with start get token buckets in the API Worker's memory (60 and 2 a second; 6 and one per 10 s; 20 and one per 3 s), checked before D1 or the queue object; off in local `wrangler dev`. Three tabs polling every 2 s for an hour: 5,400 requests, 0 refused (unit test); a flood gets 429 with `Retry-After` and costs no D1 read. The scan screen waits as a 429 says.
- Local dev and tests: a random ALTCHA key per start; the tests that start from Node get easy challenges and solve them (`@website-check/scanner/altcha-client`); `dev:local` and `self-scan` use the production challenge.

### The time of a solution (`node web/scripts/altcha-timing.ts`, the production build, the real form, 10 runs each)

- Chrome's CPU throttling does not reach web workers (Chromium 159: "Operation is only supported for pages, not workers"), so the slow phone is the page throttled 4× plus 4 times the work of the workers: median 745 ms (577 to 948). The page throttled 4× only: 246 ms (164 to 277); no throttling: 226 ms. Every solution verified by the library, 0 CSP violations.

### Numbers against the merge condition of C3 (final run 20:46 to 21:16, nothing else running)

- `npm test`: 1,803 of 1,803 (1,771 on `main` plus 32: 12 of ALTCHA, 8 of the visitor limits, 5 through the queue object, 3 of the API Worker, 3 of the page, 1 of the setting of the bound).
- `npm run test:integration`: scanner 93 of 93, worker 67 of 67; 506 s (651 s on `main`).
- `npm run typecheck`: no errors. `npm run build:web`: passes (13 rules in `_headers`, the longest line 1,654 characters).
- `npm run check:scan`: Problems 0 (110 pages of ours, all with the CSP of the production `_headers`, 0 CSP violations; the other console errors are the answers the script gives on purpose); new: the pending state at 1440 and 390 px (status "Prüfung wird gestartet.", button `aria-disabled`, one start for two presses, axe 0, contrast 4.89:1 against 4.5), a refused solution, a refused challenge and a challenge without answer. `npm run check:report`: Problems 0 (142 pages, all with that CSP, 0 CSP violations).
- `npm run visual`: every page and width 0.000 %, as in the last full run (C0 part 2); 0 requests to other hosts, 0 CSP violations. `npm run motion`: the largest difference 0.000 %, 0 animations with reduced motion. `npm run a11y`: Problems 0 (the one 404 in the console is the one of C0 part 2).
- Tests of the merge condition: a start without a solution, with a wrong one, with an expired one and with a replayed one is refused (403, no D1 query), a valid one accepted once (`worker/test/altcha.test.ts`, `queue-object.test.ts`, `scan-job.test.ts`).
- `npm run self-scan`: Problems 0; third-party services 0, accessibility violations 0; 4 of 5 headers over http:// as before; the start solved a production challenge in Node.
- Solving time: median 745 ms (577 to 948) on the emulated slow phone (above).
- Leak search over the full list (275 strings: those of C2; the C2 shapes of lab values searched as before: 0 of 64 hex characters, 0 UUIDs, 0 token-shaped values) over `4f46b33..HEAD` (the brief commit on `main` and the branch, 7 commits at the time): 0 hits in the messages; the one hit in an added line is the address of our future site in `docs/brief-c.md`, as in `docs/brief.md`; the 37 matches in 23 of 519 tracked files are the false ones of C2 plus that line. Rule of finding 93: no "Site NN" in the added lines. `git ls-files local` is empty.

### Noted, not changed (`docs/backlog.md`)

- The limits are per isolate; the lab drivers of C9 need a solution and the lab scan Worker the key; a real slow phone is not measured; Fedor sets `ALTCHA_HMAC_KEY` on the scan Worker before the deploy.

### How to look at it

- The pending state: `npm run preview:examples`, then http://127.0.0.1:3000/beispiel/formular/gestartet (and `/beispiel/formular/sicherheitsaufgabe` for the refused solution); live: `npm run dev:local`, http://127.0.0.1:8787/, enter http://localhost:8791/ (the line shows for the fraction of a second the laptop needs). Screenshots of check:scan: `local/scan-check/form-pending-1440.png` and `-390.png`.

## C4: the legal pages of our own site and the retention (27.11.2026)

Branch `c4-legal`, **not merged** (Fedor looks at the three pages first; the brief of stage C, C4). `c3-altcha` is merged into `main` (24ddbb1, a real merge) after the standard checks. Session time: about 1 hour 25 minutes (26.11.2026 23:55 to 27.11.2026 about 01:20). No Cloudflare, no listed site opened, no deploy, nothing pushed. Two helpers (Sonnet), both read-only with Read and Grep only: an inventory of every processing of personal data in the code (for the Datenschutzerklärung; it ran while the checks of `c3-altcha` ran), and a second reader of the drafts and the new code against the code (12 points; fixed below); none during the final run.

Fedor's answers to the three questions of C3 and his additions to C4 are in `docs/decisions.md` (owner decisions of 27.11.2026, C4); the technical decisions follow in the technical section.

### Step 1: the standard checks of `c3-altcha`, the merge (26.11.2026 23:56 to 27.11.2026 00:22, nothing else running)

- `npm test` 1,803 of 1,803; `npm run test:integration` scanner 93 of 93, worker 67 of 67 (480 s); `typecheck` and `build:web` pass; `check:scan` Problems 0 (110 pages, all with the CSP of the production `_headers`, 0 CSP violations); `check:report` Problems 0 (142 pages, 0 CSP violations); `visual` 0.000 % on every page and width by our measure (16 comparisons of home, scan screen and BFSG page, the report 0.000 % against the reference with the decided wording and the data schema v1 holds; printed next to it as before 5.868 % and 6.124 % against the decided wording only); `motion` the largest difference 0.000 %; `a11y` Problems 0; 0 requests to other hosts in every check; `self-scan` Problems 0.
- Leak search over the full list (275 strings) for the 7 commits of `main..c3-altcha`: 0 hits in the added lines and the messages; the 37 matches in 23 of 519 tracked files are the false ones of C3. Rule of finding 93: no "Site NN" in the added lines or messages. `git ls-files local` empty. Merged with `git merge --no-ff` (24ddbb1); `c4-legal` from it.

### Step 3: the owner file and the placeholders

- `web/content/owner.json` holds the values that are Fedor's: name, street, postcode, city, e-mail, phone (or "" to leave it out), USt-IdNr. (or ""), the provider of the mailbox, and the name, address and web address of the data protection supervisory authority. Until Fedor fills it in and commits it himself, each is a placeholder ("[PLATZHALTER: …]", shown on the pages as it is, never as a link). `web/lib/owner-check.ts` checks it (placeholder, empty required field, the shapes of e-mail, postcode, USt-IdNr. and the https address of the authority) and warns about values that look like example data.
- `npm run build:web`, the production build of a deploy, fails while a placeholder is left in the owner file, in the sources of the legal pages or in any file of `web/out` (`web/scripts/placeholder-gate.ts`, run by `web/scripts/next.ts`). `npm run build:web:draft` is the same build that only lists them; `check:scan`, `check:report`, `dev:local` (so `self-scan` and the end-to-end tests), `lighthouse` and `altcha-timing` build with it; `preview` stays strict.

### Step 3: the three pages (drafts, not legal advice; pages without design)

- `/impressum` (§ 5 DDG), `/datenschutz`, `/barrierefreiheit`, linked from the footer of every page (before: `#impressum` and so on, as in the reference; the pixels stay), the page itself marked with `aria-current`. One component builds them from the styles of the BFSG page (header and main navigation, heading and lead, the headings and text of its box "Gut zu wissen"); a soft hyphen in two headings and `overflow-wrap: anywhere` keep 390 px without sideways scrolling.
- The Datenschutzerklärung says what the code does (the source of each statement in `docs/content-drafts.md`, "Session C4"): Cloudflare as processor (Workers Logs off), the check (homepage and Impressum, no click, the browser's address instead of the visitor's, the DNS lookup at Cloudflare, the Durable Object in the EU jurisdiction, the browser in EU countries in our measurements, the quick check), the report (random address, readable by anyone with the link, noindex, the 24-hour cache, deleted after 30 days, at the latest on the 31st day), the data of the owners of the checked sites (Fedor's addition: the quotes of their Impressum, purpose, legal basis, 30 days, visible to anyone with the link, deletion on request), the visitor hash (pseudonymous, deleted in the first hour of the next day) and the counter in memory, ALTCHA, the storage of the scan screen in the browser, e-mails to us (the mailbox provider), the lead form (the channel of the notifications a placeholder until C5), recipients, how long each is kept (also the 7 days of D1's Time Travel), rights and the supervisory authority.
- The Erklärung zur Barrierefreiheit is voluntary: the target WCAG 2.1 AA, what our checks measure, known limits, a contact.
- All texts as drafts in `docs/content-drafts.md` ("Session C4"), word for word (a unit test checks it), with the open legal points for Fedor and the review.

### Step 3: the retention and the memory of the visitor limits

- A daily cron at 02:30 UTC (`DAILY_CRON`, `worker/wrangler.jsonc`) runs `purgeExpired`: scans created more than 30 days before with their findings and hosts, the sites without a scan left, and the leads older than 30 days (a newer lead of a deleted scan keeps its row, `scan_id` null). The tasks of one cron no longer stop each other (finding 41 of the review of stage A). The deleted rows are already in the D1 budget (`docs/d1.md`).
- A bucket of the visitor limits in the API Worker's memory is dropped at the next call once it has not been used for 60 s (the longest refill); before, only above 10,000 buckets.

### Step 4: the second reader

- 12 points against the drafts and the code, all looked at: e-mails lie at the mailbox provider, not at Cloudflare (new section "E-Mails an uns", new field of the owner file); "30 Tage" is at most 31 with a daily run; the hash can be matched to an address someone names until it is deleted; the counter in memory goes with the next call, at the latest with the isolate; the address and the cancel key in the queue were missing; the DNS lookup; the country only with a browser; Cloudflare's own retention; axe with the rules on by default; 3 : 1 for large text; "Bei der Entwicklung" instead of a promise for every release; seven language points. Kept for C9 (`docs/backlog.md`): a deploy right after a draft build would upload the placeholders. Example values in the owner file are a warning, not a failure.

### Numbers against the merge condition of C4 (final run 00:43 to 01:10, nothing else running)

- `npm test`: 1,825 of 1,825 (1,803 plus 22: 16 of the legal pages, the owner file and the gate, 4 of the retention, 2 of the visitor limits). `npm run typecheck`: no errors. `npm run test:integration`: scanner 93 of 93, worker 67 of 67 (472 s).
- `npm run build:web` fails, as it must, and only on the placeholders: the 11 fields of the owner file, the paragraph of C5, and the 12 files of `web/out` that show them. `npm run build:web:draft` passes (9 pages, 19 rules in `_headers`, the longest line 1,654 characters; no example data, no text of stage D).
- The test that the production build fails with a placeholder left in the owner file: `web/test/legal.test.tsx` (one placeholder in an otherwise filled owner file: exit 1 for the production build, 0 for the draft and the example build; everything filled: 0; a placeholder in a legal text or in a page of `web/out`: 1; an owner file that is not JSON: 1), and the real `npm run build:web` above.
- Tests of the purge (`worker/test/retention.test.ts`, 4): scans older than 30 days with their findings and hosts, the site without a scan left and the old lead are deleted; a scan of exactly 30 days, the newer scans and leads stay, a newer lead of a deleted scan stays without it; the daily cron deletes, the hourly one does not; a day later the next ones go; a failing task of the hourly cron does not stop the other.
- `npm run self-scan`: Problems 0; the three links found (http://localhost:8787/impressum, /datenschutz, /barrierefreiheit; the statement link certain), the Impressum page analysed, no manual check of the links (before C4: three); its four fields "nicht gefunden" while the owner file holds placeholders. Once with invented values in the owner file (restored at once, never committed): address, e-mail and USt-IdNr. found, Handelsregister not found (none for a freelancer).
- `npm run check:scan`: Problems 0 (110 pages with the CSP of the production `_headers`, 0 CSP violations). `npm run check:report`: Problems 0 (142 pages, 0 CSP violations).
- `npm run visual`: every page the session did not change 0.000 % at both widths (16 comparisons; the report 0.000 % by our measure; printed next to it as before: 5.868 % and 6.124 % against the decided wording only, 6.009 % and 6.306 % against the reference as it is, 0.272 % and 0.550 % for the BFSG page without the decided dimming); the new addresses of the footer change no pixel. `npm run motion`: the largest difference 0.000 % (strict 0.029 %, as before). `npm run a11y`: Problems 0; the three legal pages at 1440 and 390 px: 8, 7 and 7 Tab stops, every control in document order with its ring whole in the window, axe 0 violations, the lowest text contrast 6.77 : 1 against its usual background, no sideways scrolling.
- 0 requests from our pages to other hosts in every check; 0 CSP violations in every check.
- Lighthouse once on the three legal pages (an extra, the draft build): desktop and mobile Performance, Accessibility and Best Practices 100 each, 0 console errors, 0 CSP issues.
- Leak search over the full list (275 strings) for the 7 commits of `main..c4-legal` before this one: 0 hits in the added lines and the messages; the 37 matches in 23 of 530 tracked files are the false ones of C3. Rule of finding 93: no "Site NN" in the added lines or messages. `git ls-files local` is empty. No personal data of the owner in any file: the owner file holds placeholders only, the tests invented values.

### Placeholders left (the production build lists them and fails)

- `web/content/owner.json` (Fedor): `name`, `street`, `postalCode`, `city`, `email`, `phone` (or ""), `vatId` (or ""), `emailProvider`, `supervisoryAuthority.name`, `.address`, `.website`.
- `web/lib/legal-texts.ts` (C5): the paragraph on the notification of new leads.

### Noted, not changed (`docs/backlog.md`)

- C9: the real D1 database with the EU jurisdiction (the Datenschutzerklärung says so); the deploy right after `npm run build:web` (a draft build leaves the placeholders in `web/out`), better a script that does both. C5: the paragraph of the notifications. The open legal points of `docs/content-drafts.md` go to Fedor and the review; the facts about Cloudflare are checked on its current pages before the launch.

### How to look at it

- `npm run preview:examples`, then at full width and at 390 px: http://127.0.0.1:3000/impressum, http://127.0.0.1:3000/datenschutz, http://127.0.0.1:3000/barrierefreiheit (with the placeholders as they are); stop with Ctrl+C. Or `npm run dev:local` and the same paths on http://127.0.0.1:8787/. `npm run build:web` lists what is still open; once the owner file and the paragraph of C5 are filled in, `npm run preview` shows the pages as they would go live.

## C6: "So prüfen wir", "Für Agenturen", the German 404 page, description meta tags (30.11.2026)

Branch `c6-pages`, **not merged** (Fedor looks at the pages first; the brief of stage C, C6). `c4-legal` is merged into `main` (cb46a66, a real merge) after the standard checks. Session time: about 1 hour 15 minutes (about 21:30 to 22:45). No Cloudflare, no listed site opened, no deploy, nothing pushed. One helper (Sonnet), read-only with Read, Grep and Glob: a second reader of every statement of the new pages against the code (22 points; it ran while the checks of `c4-legal` ran, which it did not touch); none during the final run.

Fedor's answers to the three questions of C4, his rule for the point "build:web passes" while the owner file holds placeholders, and the rules of C6 are in `docs/decisions.md` (owner decisions of 30.11.2026); the facts about Cloudflare of C4 go to C7 and the deploy command to C9 (`docs/backlog.md`).

### Step 1: the standard checks of `c4-legal`, the merge (21:40 to 22:08, nothing else running)

- `npm test` 1,825 of 1,825; `npm run test:integration` scanner 93 of 93, worker 67 of 67 (499 s); `typecheck` no errors; `build:web:draft` passes; `build:web` fails only on the known placeholders: 13 lines, the 11 fields of the owner file, the paragraph of C5 and the line of `web/out`, whose files hold 12 different placeholders, all of them those 12 (`local/tools/known-placeholders.mjs` reads the list of the build and every file of `web/out`); `check:scan` Problems 0 (110 pages, all with the CSP of the production `_headers`, 0 CSP violations); `check:report` Problems 0 (142 pages, 0 CSP violations); `visual` 0.000 % on all 16 comparisons; `motion` the largest difference 0.000 %; `a11y` Problems 0; `self-scan` Problems 0; 0 requests to other hosts in every check.
- Leak search over the full list (275 strings) for the 8 commits of `main..c4-legal`: 0 hits in the added lines and the messages; the 37 matches in 23 of 530 tracked files are the false ones of C3. Rule of finding 93: no "Site NN" in the added lines or messages. `git ls-files local` empty. Merged with `git merge --no-ff` (cb46a66); `c6-pages` from it.

### Step 3: the pages (drafts; pages without design)

- `/methode` ("So prüfen wir"): what we visit (homepage and Impressum only, the browser and its settings, no cookies), no click and no consent (no scrolling, no menus, no forms; the banner time only for the Zeitschnitt), how long we look (the sentence of C2 word for word: at least 3 s, then until 1.5 s without a request, at most 15 s; later services are not seen), what we measure (services, mandatory information, the six kinds of accessibility errors with seven rules of axe-core 4.14.1, security, the system), how services are classed (with the examples the data really has), unsure means "bitte manuell prüfen", what the check does not see (other pages, scripts delayed until the first interaction, later loads, lazy loading on scrolling, content behind a click, the rejection in the banner, iframes, a full audit of accessibility), the country of the browser and why it varies (Cloudflare starts the browser, the countries of the measurements, the example of A2), the quick check, the report (cache of 24 hours, the link, noindex, 30 days).
- `/agenturen` ("Für Agenturen"): what an agency can do today (the free check, the link and the PDF, the copy button, the instructions by system), what there is not (the whole site, a new check within 24 hours, more than 5 new checks an hour and 15 a day, monitoring, team accounts, own logo), the contact by e-mail (the address of the owner file).
- The 404 page (`web/app/not-found.tsx` → `web/out/404.html`): heading, one sentence, the box "Website prüfen". Workers Static Assets send it for an unknown address with status 404 and the CSP of the rule `/*`.
- All three use the screen of the legal pages and end with the box of `bfsg.html` with the button "Website prüfen". The header links "So prüfen wir" and "Für Agenturen" lead to `/methode` and `/agenturen` (before: `#methode`, `#agenturen` of the reference; no pixel changes) and mark the page they are on. Description meta tags on the home page, the BFSG page and the two new pages.
- Texts: drafts in `docs/content-drafts.md` ("Session C6", with the source of each statement and the open points for Fedor). `web/test/info-pages.test.tsx` (14 tests): every text there word for word, no forbidden word and no "fehlt", every number of "So prüfen wir" equal to the code (the observation and the window of `CAPTURE_SETTINGS`, 95 services, axe-core 4.14.1 and its seven rules, the cache, the 30 days, the visitor limits), the sentence of C2, the marks of the header, the box, the e-mail as a link only when filled in, no anchor of the reference left in `web/`.

### Step 3: the second reader

- 22 points against the code: 12 asked for a change, all made (the review widgets, six of eight analytics services, Mouseflow, two chat widgets are grey zone, not "Einwilligung nötig"; the sources also include the law text; scripts delayed until a click "in der Regel" not run, visitors "können" trigger them; the browser starts where Cloudflare decides, per start of the browser, which checks close together can share; the example of Italy against visits from the laptop in Germany; unsure points mostly in "Bitte selbst prüfen", a manual point with a risk is a card; the cache reuses only a check with the browser; the statement link is also looked for in the Impressum; every iframe is left out, also our own; the limits count new checks, the day ends at 0:00 UTC). Taken from the optional ones: the HTTP headers of the system detection, lazy loading on scrolling, the user agent, "bis 30 Tage nach der Prüfung", "Wir sagen Ihnen auch, wenn ein Gesetz für Sie nicht gilt" (the words of start.html).

### Numbers against the merge condition of C6 (final run 22:17 to 22:43, nothing else running)

- `npm test`: 1,839 of 1,839 (1,825 plus the 14 of the new pages). `npm run typecheck`: no errors. `npm run test:integration`: scanner 93 of 93, worker 67 of 67 (469 s).
- `npm run build:web:draft` passes (11 pages, 23 rules in `_headers`, the longest line 1,978 characters). `npm run build:web` fails only on the known placeholders: 13 lines (the 11 fields of the owner file, the paragraph of C5, `web/out` with 16 files, now also `agenturen` with the e-mail), 12 different placeholders in `web/out`, 0 unknown.
- `npm run check:scan`: Problems 0 (110 pages with the CSP of the production `_headers`, 0 CSP violations). `npm run check:report`: Problems 0 (142 pages, 0 CSP violations).
- `npm run visual`: every page 0.000 % at both widths (16 comparisons; the home page and the BFSG page changed only their description and the addresses of two links). `npm run motion`: the largest difference 0.000 %. `npm run a11y`: Problems 0; `/methode`, `/agenturen` and `/404` at 1440 and 390 px: 9, 9 and 8 Tab stops, every control in document order with its ring whole in the window, axe 0 violations, the lowest text contrast 6.77 : 1 against its usual background, no sideways scrolling.
- `npm run self-scan`: Problems 0 (as in C4), and an unknown address, `/gibt-es-nicht` and `/ordner/gibt-es-nicht`, through wrangler dev: status 404, "Seite nicht gefunden, Website-Check DE", the CSP (587 characters) equal to the hashes of the page; `/methode` and `/agenturen` 200 with their own CSP.
- 0 requests from our pages to other hosts in every check; 0 CSP violations in every check.
- Lighthouse once on the three new pages (an extra, the draft build): desktop Performance, Accessibility and Best Practices 100 each; mobile Performance 99, Accessibility and Best Practices 100; 0 console errors, 0 CSP issues.
- Leak search over the full list (275 strings) for the 4 commits of `main..c6-pages` before this one (and once more with this one): 0 hits in the added lines and the messages; the 37 matches in 23 of 536 tracked files are the false ones of C3. Rule of finding 93: no "Site NN" in the added lines or messages. `git ls-files local` is empty. No personal data of the owner in any file; the one placeholder in an added line is a test value.

### Noted, not changed (`docs/backlog.md`)

- C9: the CSP line of the home page is 1,980 of 2,000 characters (1,924 before the description in this session; 1,654 with the same code in C3 and C4, because Next.js now splits the data of the page into more inline scripts, for a reason not found). One more inline script and the production build fails (it says so). Moving the 23 `animation-delay` style attributes of the drawing into CSS classes would free about 1,240 characters without a change of pixels.
- "Für Agenturen" is a product page: what it offers and what it says is not there are Fedor's to decide (`docs/content-drafts.md`, "Session C6", open points).

### How to look at it

- `npm run preview:examples`, then at full width and at 390 px: http://127.0.0.1:3000/methode, http://127.0.0.1:3000/agenturen, http://127.0.0.1:3000/404 (the 404 page as a page; an unknown address such as http://127.0.0.1:3000/gibt-es-nicht shows it with status 404), and the header links on http://127.0.0.1:3000/; stop with Ctrl+C. Or `npm run dev:local` and the same paths on http://127.0.0.1:8787/ (there an unknown address is answered by wrangler as in production). Screenshots: `local/c6/shots/`.

## C5: the lead form and the notification of new leads (01.12.2026)

Branch `c5-leads`, **not merged** (Fedor looks at the form and its states first; the brief of stage C, C5). `c6-pages` is merged into `main` (5269464, a real merge) after the standard checks. Session time: about 1 hour 45 minutes (09:43 to about 11:28). No Cloudflare, no listed site opened, no deploy, nothing pushed. One helper (Sonnet), read-only: a second reader of the new code (5 points, below); none during the final run.

Fedor's decisions of 30.11.2026 (the address of the site, Telegram with only the number and the time, `npm run leads`, the secrets, the e-mail of the Impressum), his answers to the three questions of C6 and the rules of C5 are in `docs/decisions.md` (owner decisions of 01.12.2026); the open point of the brief of stage C is replaced by them, with a line in its log.

### Step 1: the standard checks of `c6-pages`, the merge (09:44 to 10:11, nothing else running)

- `npm test` 1,839 of 1,839; `npm run test:integration` scanner 93 of 93, worker 67 of 67 (499 s); `typecheck` no errors; `build:web:draft` passes; `build:web` fails only on the known placeholders (13 lines: the 11 fields of the owner file, the paragraph of C5, `web/out`; 12 placeholders in `web/out`, 0 unknown); `check:scan` Problems 0 (110 pages, CSP of production, 0 CSP violations); `check:report` Problems 0 (142 pages, 0 CSP violations); `visual` 0.000 % on all 16 comparisons; `motion` the largest difference 0.000 %; `a11y` Problems 0; `self-scan` Problems 0; 0 requests to other hosts.
- Leak search over the full list (275 strings) for the 6 commits of `main..c6-pages`: 0 hits in the added lines and the messages. No "Site NN". `git ls-files local` empty. Merged with `git merge --no-ff` (5269464); `c5-leads` from it.

### Step 3: the delays of the home drawing in CSS (Fedor's answer 1; a8c2fc9)

- The 24 delays of the home drawing are classes of `home-drawing.module.css` instead of inline `animation-delay`; `SketchFrame` takes a class or inline values per part (the scan screen keeps its scaled inline values). The CSP line of the home page in `web/out/_headers`: 722 characters, 9 hashes (1,980 in C6), **room 1,278** of 2,000.
- `npm run visual`: the home page 0 pixels of difference at 1440 and 390 px (strict 0), every other page 0.000 %. `npm run motion`: the home drawing 0 pixels at every moment at both widths, the layer switch 0, 0 animations with reduced motion. The unit test of the drawing reads the delays of the classes: the 25 elements in the order and with the delays of the reference, no style attribute.

### Step 4: the form, the API, the notification (f526663, ec6b007, 48b05ea)

- The page `/anfrage` (a page without design, drafts): the screen of the legal pages with the title block of the home page: Name, E-Mail, Website (filled in from the report of `?bericht=<id>`), the row "Der Link zu Ihrem Bericht wird mitgeschickt." (only for a report the API knows), Nachricht, the button "Anfrage senden" (`method="post"`, disabled until the script runs); "Anfrage wird gesendet." in a status region; one message region (`role="alert"`) tied to the fields (`aria-invalid`, `aria-describedby`, the focus in the first); after a lead, the box of `bfsg.html` with "Danke, Ihre Anfrage ist angekommen." (focused) and the way back to the report. "Die Antwort kommt per E-Mail." and the link to the Datenschutzerklärung under the button. The help button of every report links `/anfrage?bericht=<id>`; a printed report shows "Anfrage über das Formular: website-check.devbyfedor-dev.workers.dev/anfrage" (backlog of B4 part 2). Example pages of 11 states: `/beispiel/anfrage/<state>`.
- The fields have one set of rules for the page and the API (`scanner/src/lead.ts`): Name 100, E-Mail 254, Website 300 (optional), Nachricht 2,000 characters; control characters, direction marks, separators and broken UTF-16 refused; line breaks and tabs only in the message. Nothing of a lead is shown as HTML anywhere.
- `POST /api/leads` in the API Worker: the visitor's bucket of the isolate (3, then one every 20 s; full again within the minute the Datenschutzerklärung names), the body up to 16 KB, the fields (400 `invalid-lead` with every problem), the form of the ALTCHA solution, the cap of 50 leads a UTC day of all visitors, then the gate of the queue object (`POST /lead-gate`: the solution verified with the replay guard of the start, so a solution is accepted once for a check or a lead; the visitor's limit of 3 leads an hour and 5 a day in the encrypted rate state), the lead in D1 (migration 0006: the table made again, its number never given twice), the notification. 201 `{ok: true}`; nothing of the lead in any answer.
- The notification (`worker/src/api/telegram.ts`): "Neue Anfrage #<number>" and the time in Berlin, plain text, nothing else; secrets `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` of the API Worker; at most 5 s; a failure is logged as one line with the number and a fixed code and kept with the lead (`notice_error`). `dev:local` and the tests send to a fake Bot API on this computer (random token and chat id), never to Telegram.
- `npm run leads`: one SELECT through `wrangler d1 execute --remote --json` (`--local <folder>` for a local database), the leads as plain text without control characters, with the link of the report and "Telegram: not sent (…)" when the notification failed; wrangler's debug log goes to a folder of its own run, deleted at the end. `npm run telegram:chat-id`: the chat id from the token of `worker/.dev.vars`, never the token.
- `worker/.dev.vars` holds no `TELEGRAM_*`: no real message was sent; only the fakes of the tests (the first real message is C10, backlog).
- The Datenschutzerklärung (drafts): the paragraph of the notifications in place of the placeholder of C4 (Telegram gets only "Neue Anfrage", the number and the time; the lead is read from our database at Cloudflare); "Schutz vor Missbrauch" counts the leads too; the section of ALTCHA is now "Sicherheitsaufgabe bei Prüfung und Anfrage". All texts in `docs/content-drafts.md` ("Session C5"), word for word (unit tests).

### Step 4: the second reader (Sonnet, read only, 5 points)

- Fixed: (1) the form had no method: without JavaScript or before its script a native GET would put name, e-mail and message into the address; now `method="post"` and the button disabled until the script runs. (2) A failed notification was seen nowhere (Workers Logs are off): now kept with the lead and shown by `npm run leads`. (3) The row of the report showed before the API knew the report. (4) wrangler's own debug log of `npm run leads` kept the rows in the user's profile (confirmed with the invented lead of the end-to-end test; that file deleted): now a folder of the run, deleted; an error prints stderr only, as text.
- In the backlog: the slot of the visitor's limit when D1 refuses the insert after the gate (rare).

### Numbers against the merge condition of C5 (final run 10:31 to 10:59, the rerun of the fixed points 10:59 to 11:12, nothing else running)

- `npm test`: 1,883 of 1,883 (1,839 plus 44: 13 of the field rules, `npm run leads` and `telegram:chat-id`; 13 of the call and the notification; 11 of the form; 4 of the gate in the queue object; 3 in the tests of the drawing and the legal pages). `npm run typecheck`: no errors.
- `npm run test:integration`: scanner 93 of 93, worker 69 of 69 (67 plus the 2 of the end-to-end test of the lead form; 497 s). The first final run had 1 failure of this session (the test of the scan screen looked for the old address of the help button), fixed and run again in full.
- `npm run build:web:draft` passes (12 pages; the CSP line of the home page 722 characters, of `/anfrage` 614, the longest 1,602 of 2,000). `npm run build:web` fails only on the placeholders of the owner file: 12 lines (the 11 fields and `web/out`), 11 placeholders in `web/out`, 0 unknown, the paragraph of C5 no longer among them.
- `npm run check:scan`: Problems 0 (110 pages, CSP of production, 0 CSP violations). `npm run check:report`: Problems 0 (142 pages, 0 CSP violations; the help button now `text|/anfrage?bericht=<id>` against the JSON).
- `npm run visual`: every comparison 0.000 % (16), the home page 0 pixels at both widths after step 3. `npm run motion`: the largest difference 0.000 %, 0 animations with reduced motion. `npm run a11y`: Problems 0 (after the fix of the text area; first run: 6 problems, the ring of the text area at 390 px on 3 pages); `/anfrage` and three states at 1440 and 390 px: 13 Tab stops (8 after a lead) in document order with the ring whole in the window, axe 0 violations, the lowest text contrast 6.77 : 1 (the message of refused fields 4.89 : 1, needs 4.5), no sideways scrolling.
- `npm run self-scan`: Problems 0 (as in C6).
- 0 requests from our pages to other hosts and 0 CSP violations in every check.
- Tests of the merge condition: validation (`scanner/test/lead.test.ts`, `worker/test/leads.test.ts`: empty, too long, control characters and direction marks, line breaks outside the message, the e-mail form, the report id, the body size); the limit (the visitor's 3 an hour in D1 through the queue object, the bucket of the isolate, the cap of 50 a day); a replayed ALTCHA solution (403 in the queue object, also a solution used for a start, and end to end); a failed notification (refused, no connection, a wrong answer, a timeout, no secrets: 201, the lead stays, one log line without personal data or token, the code kept with the lead).
- End to end on local `wrangler dev` (`worker/test/integration/lead-dev.test.ts`, 27 s): a scan of a fixture site → its report → `/anfrage?bericht=<id>` (website filled in) → an empty form refused in the browser → the form sent → "Danke, Ihre Anfrage ist angekommen." → one call of the fake Bot API, to the chat of the secret, only `chat_id` and `text` "Neue Anfrage #1" and the time, nothing of the lead → `npm run leads -- --local` prints the row with the link of the report → no new wrangler log holds the lead; a replay of the solution of a lead 403; no request to another host and no console error on the page.
- Lighthouse once on `/anfrage` (an extra, the draft build): desktop and mobile Performance, Accessibility and Best Practices 100 each, 0 console errors, 0 CSP issues.
- Leak search over the full list (275 strings) for the 7 commits of `main..c5-leads`: 0 hits in the messages; the 12 hits in added lines are all the public address of the site decided by Fedor (`website-check.devbyfedor-dev.workers.dev`, as in `docs/brief.md` since v1); the 48 matches in 30 of 554 tracked files are the 37 known false ones and that address. No "Site NN". `git ls-files local` is empty. No personal data of the owner in any file; the leads of the tests are invented.

### How to look at it

- The form and its states: `npm run preview:examples`, then at full width and at 390 px http://127.0.0.1:3000/anfrage (as it opens without a report) and http://127.0.0.1:3000/beispiel/anfrage/aus-bericht, `/beispiel/anfrage/angaben-pruefen`, `/zu-lang`, `/wird-gesendet`, `/zu-viele`, `/ausgelastet`, `/sicherheitsaufgabe`, `/fehler`, `/gesendet`, `/gesendet-ohne-bericht`, `/leer`; the help button on http://127.0.0.1:3000/bericht/beispiel leads there; stop with Ctrl+C. Screenshots of all states at both widths: `local/c5/shots/`.
- Live, with the real API: `npm run dev:local`, http://127.0.0.1:8787/, check http://localhost:8791/, open the report, "Hilfe bei der Umsetzung anfragen", send the form; the command line prints the message the fake Bot API received ("Neue Anfrage #1" and the time) and the command that reads the lead: `npm run leads -- --local "<folder>"` in a second terminal while dev:local runs.
- After the deploy (C9, C10): `npm run leads` reads the remote database (needs `npx wrangler login` and the real database id); `npm run leads -- --from 12` from a number on.

## C7: texts and statements about the law (01.12.2026)

Session C7 by the brief of stage C, 13:20 to about 16:55 (a pause of 14:02 to 15:45 for Fedor's word after Claude Code stopped a check run; about 2 hours of work). Fedor looked at the lead form and its states: `c5-leads` is merged (c0fbd3e, step 3). Branch `c7-texts`, **merged into `main`** at the end (drafts, no new states). No Cloudflare beyond the read commands of step 1, no deploy, nothing pushed, no listed site opened. Two helpers (Sonnet) for the research of step 5; none during the checks of Fedor's second message and of the final run.

### Step 1: the case of the backticks in C5 (read only, nothing fixed)

The call: session C5, 01.12.2026 at 11:14:17 (10:14:17 UTC), a Bash call `node -e "…"` that wrote the section "Next" of this file. Its text held 21 code spans in backticks; the shell ran each of them as a command (command substitution), each with a backslash at its end, and put what it printed into the text. By the output of that call and npm's own logs:
- 17 were no command and ran nothing; bash answered "Is a directory", "Not a directory" or "No such file or directory": `local/c5/shots/\`, `docs/content-drafts.md\`, `c5-leads\` (twice), `TELEGRAM_BOT_TOKEN\` (twice), `worker/.dev.vars\`, `TELEGRAM_CHAT_ID\` (twice), `docs/backlog.md\` (twice), `web/content/owner.json\`, `main\`, `c6-pages\`, `--jurisdiction=eu\`, `RATE_LIMIT_SECRET\`, `ALTCHA_HMAC_KEY\`. None read or printed a file or a secret.
- 3 were npm: `npm run telegram:chat-id\` once and `npm run build:web\` twice. npm found no script of that name (the backslash) and stopped with "Missing script", exit 1; its three debug logs of 10:14:17, 10:14:18 and 10:14:19 UTC show only that (and that each removed one old log of npm's own, which keeps 10).
- 1 was netsh: `netsh int ipv4 set dynamicport tcp start=49152 num=16384\`, the last argument with the backslash. Its answer, which landed in the text: "Параметр задан неверно." (the parameter is wrong). The output does not show whether the backslash or the missing administrator rights was the reason; the range did not change (below). This corrects the note of C5 ("refused without administrator rights, Parameter ist falsch").
- The two spans of the first part of the same call (`npm run leads`, `telegram:chat-id`, escaped once) did not run: no output, no npm log.
- The script then wrote this file with the broken text; it was written again before the commit 22cf25a, and no committed file of `main` or `c5-leads` holds a broken line of it (`git grep`: 0).
- No other call of C5 ran a text: of its 193 shell calls only this one has the doubled escape before a backtick, and only its answer shows such errors.

Git: the reflog of all refs since 30.11.2026 holds commits, checkouts, the merges of `c4-legal` and `c6-pages`, the branch `c5-leads` and three updates of `origin/main` by push (30.11. 21:37, 01.12. 09:38 and 13:12); no reset, rebase, amend, deletion or other push, and no tool call of the last six sessions holds a push. After `git fetch`: `origin/main` = `main` = 5269464 (the merge of `c6-pages`); GitHub has only `main`. The push of 13:12 came after the end of C5 and before this session: Fedor's.

Cloudflare, read only (wrangler 4.166.0): `wrangler d1 list`: 0 databases. `wrangler deployments list --name …` for `website-check`, `website-check-scanner` and the five lab names of `worker/wrangler.lab-*.jsonc`: "This Worker does not exist on your account" (code 10007) for all seven. `wrangler secret list --name …` for the same seven: "Worker … not found" (three answered "fetch failed" first and the same error on a second try). `wrangler secrets-store store list --remote`: "List request returned no stores".

Windows: `netsh int ipv4|ipv6 show dynamicport tcp|udp`: tcp from 1024, 13,977 ports (IPv4 and IPv6), udp from 49152, 16,384 ports (both), the same as right after the call in C5 (10:14:27 UTC) and as described in C0 part 2. Outside the repository nothing changed but the three logs of npm; nothing was fixed.

### Step 2: the rule of the file tools, the test of the logs of `npm run leads` (6c674de)

- `CLAUDE.md`, Process: files are written and changed only with Write and Edit, never with shell commands; text with backticks never goes through the shell; commit messages are files.
- `worker/test/integration/leads-log.test.ts`: an invented lead in a fresh local D1, `npm run leads -- --local` prints it, and no file wrangler may have written since (its default log folders and `WRANGLER_LOG_PATH`) holds anything of it; the folder of the run is gone; the control (the same SELECT with a log folder of the test's own) keeps the lead in wrangler's log. 1 of 1 in 10.8 s. Without the log folder of the run in `scanner/src/local/leads.ts` (removed for the try with the Edit tool, restored, no diff) it fails: one log with the lead.

### Step 3: `/anfrage` noindex (73e6b9b), the standard checks of `c5-leads`, the merge

- The robots meta `noindex, nofollow` of `/anfrage` and the header `X-Robots-Tag: noindex, nofollow` of `/anfrage` in `_headers` (its Referrer-Policy stays the site's); tests of the metadata and of the `_headers` rule.
- The standard checks ran one after the other from 13:34 (logs `local/runs/c7-c5merge-*`): `npm test` 1,884 of 1,884; `typecheck` no errors; `test:integration` scanner 93 of 93, worker 70 of 70 (549 s); `build:web:draft` passes (12 pages, 25 rules, the longest line 1,600 characters); `build:web` fails only on the 11 fields of the owner file and `web/out` (16 files), as in C5; `check:report` Problems 0 (142 pages, CSP of production, 0 CSP violations, 0 requests to other hosts); `check:scan` Problems 0 (110 pages, 0 CSP violations, 0 requests to other hosts); `visual` 0.000 % on every comparison.
- At 13:59, during `motion`, Claude Code stopped the background run because the laptop was low on memory (about 2.6 of 15.8 GB free; a Chromium of another project on the laptop, `scripts/dev/index-check.mjs`, held about 1.3 GB). Only the wrapper stopped; the script ran on (`motion` ended at 14:01, exit 0) and had started `a11y` when the agent ended its tree by the PID of its bash (nothing else) at about 14:02. That did not reach the process of `a11y`: its log ends at 14:06 with "Problems: 0". `self-scan` and the leak search did not run. The agent did not start anything again until Fedor said so (the rule of Claude Code for such a stop); the research of C7 by the two helpers (the BFSG page, the facts about Cloudflare, the names of the services) was done by then and is kept in `local/c7/research.md` (git-ignored).
- Fedor's word (15:45, no Trafalgar measurements): `motion`, `a11y`, `self-scan` and the leak search again, one after the other, no helper running (logs `local/runs/c7-c5merge2-*`). `motion` 15:46 to 15:49: 0 differences in the animation lists, the largest frame difference 0.000 % (at most 1 %), 0 requests to other hosts, 0 CSP violations. `a11y` 15:49 to 15:54: Problems 0, axe 0 violations on every page and state, 0 requests to other hosts, 0 CSP violations (the 4 other errors are the 404 status of the 404 page, 3 or 4 per run since C6). `self-scan` 15:54 to 15:54: Problems 0 (4 of 5 headers over http://, 0 third-party services, 0 accessibility violations, no system detected falsely, the three legal links, the 404 page with its CSP). Leak search over the full list (275 strings) for the 12 commits of `main..c5-leads`: 0 hits in the messages; the 15 hits in added lines are all the public address decided by Fedor, all in commits of C5 (none in the four of C7); the 51 matches in 31 of 555 tracked files are the known false ones and that address. Rule of finding 93: no "Site NN" in the added lines or messages. `git ls-files local` is empty. `c5-leads` merged with `git merge --no-ff` (c0fbd3e); `c7-texts` from it.

### Step 5: texts and statements about the law (8461a63, ac6a5aa; drafts)

- The research: helper 1 (Sonnet) checked the eleven statements of the BFSG page and the nine facts about Cloudflare against their sources, helper 2 (Sonnet) the 95 short names against the brands' own pages (about 125 page reads); the agent read again the sources of everything corrected (the BFSG §§ 1 and 2, Cloudflare's privacy policy, its Self-Serve Subscription Agreement, the page of 1.1.1.1, the entry of the Data Privacy Framework, Pinterest's German help). Fedor decided the corrections (second message of C7).
- BFSG page: 8 statements hold, 3 corrected (part-time staff count by their share, "höchstens 2 Millionen Euro", the closed list of products of § 1 Abs. 2). `visual`, `motion` and `a11y` put the three texts into the reference with the decided dimming (`BFSG_DECIDED_TEXTS`); the unit test of the page compares its text with the reference so changed.
- Datenschutzerklärung: the address, the processing agreement for the free plan, the certification under the Data Privacy Framework (active, next date 15.09.2027), the clauses, Time Travel and the jurisdiction hold; three corrected in four places: Cloudflare names no fixed period, its own use of network data under its terms, the DNS service 1.1.1.1 under Cloudflare's privacy policy with the truncated IP address of the sender deleted within 25 hours. Every fact with its link: `docs/rules-sources.md`, "Cloudflare in the Datenschutzerklärung".
- The summary of the scan screen says "Zu jedem gibt es eine Anleitung für {System}." only when every finding has steps of its own for the detected system, "Zu {k} der {n} Funde …" when some have, nothing when none has (Jimdo, Shopware 5); `web/lib/fix-coverage.ts`, derived from `FIX_TEXTS` by a unit test. Before, a WordPress report with Google Ads said "Zu jedem" without WordPress steps for it.
- The country: the note next to "Aufgerufen aus" says for a browser outside Germany that services and cookie banners can depend on the visitor's country; `report-check` reads it too.
- Jimdo keeps the general steps (no step could be verified).
- Short names: 85 of 95 confirmed, 6 changed (etracker analytics, Pinterest-Tag, Lime Connect (ehemals Userlike), Jetpack Site Accelerator, UNPKG, reCAPTCHA), 4 not confirmed and kept (Hotjar, Yandex Metrica, X Pixel, X), marked in `docs/content-drafts.md`.
- The package for the native speaker: `docs/review-package.md`, 930 texts in 10 groups by page (262 word for word in the reference, 668 drafts), each with its place in the code, a note in English and its status; written by `npm run review:package` from the sources (TypeScript's parser, nothing run); a unit test fails when the file is not current (shown with one changed entry) or holds a forbidden word. Two faults of the first version were found and fixed on the way: "an", "in" and "was" counted as English and hid 10 German texts, and labels without a listed German word ("Stand: November 2026", "mittleres Risiko", "{count} Bilder als Schmuckbilder markiert") were left out.

### Numbers against the merge condition of C7 (final run 16:16 to 16:50, one check after the other, nothing else running)

Logs `local/runs/c7-final-*`.
- `npm test` 1,890 of 1,890 (94 files); `typecheck` no errors.
- `test:integration`: scanner 93 of 93 (16:16 to 16:20), worker 70 of 70 (16:20 to 16:25).
- `build:web:draft` passes (12 pages, 25 rules, the longest line 1,600 characters); `build:web` fails only on the 11 fields of the owner file and `web/out` (16 files), the replacement of 30.11.2026.
- `check:report` Problems 0 (142 pages with the CSP of production, 0 CSP violations, 0 requests to other hosts; the 36 other errors are the answers of the error states, as before); `check:scan` Problems 0 (110 pages, 0 CSP violations, 0 requests to other hosts).
- `visual`: 0.000 % on every comparison; the pages C7 did not change (home, scan screen, report) 0.000 %; the BFSG page, changed by C7, 0.000 % against the reference with the decided dimming and texts in the start state and the four paths at 1440 and 390 px (against the reference as it is 7.9 to 12.7 %, before C7 0 to 0.55 %: the new texts wrap otherwise and move what lies below).
- `motion`: 0 differences in the animation lists, the largest frame difference 0.000 % (at most 1 %), the decided texts in 3 places of the reference; 0 requests to other hosts, 0 CSP violations.
- `a11y`: Problems 0, axe 0 violations on every page and state, 0 requests to other hosts, 0 CSP violations (4 other errors, the 404 status of the 404 page).
- `self-scan`: Problems 0 (0 third-party services, 0 accessibility violations, no system detected falsely, the three legal links).
- Tests of the merge condition: no forbidden word (`report-texts-complete.test.ts` over the drafts, `web/lib`, `web/components`, `web/app`, `web/content`, `scanner/data`, and `review-package.test.ts` over the package), every text id has a text (`report-texts-complete.test.ts`): pass.
- Leak search over the full list (275 strings) for the 2 commits of `main..c7-texts` before this one: 0 hits in the messages; the 1 hit in an added line is the public address of the site in the text of the printed report (`docs/review-package.md`); the 52 matches in 32 of 559 tracked files are the known false ones and that address. Rule of finding 93: no "Site NN" in the added lines or messages. `git ls-files local` is empty. No personal data of the owner in any file.

### Noted, not changed (`docs/backlog.md`, `docs/content-drafts.md`, "Session C7")

- The home page (reference): "Zu jedem Fund gibt es die passende Anleitung für Ihr System." says more than the report holds (steps by system for five services, none for Jimdo).
- "Empfänger" of the Datenschutzerklärung: "in unserem Auftrag" may need a limit, since Cloudflare calls itself controller for the data of its customers' visitors.
- "Stand: November 2026" of the legal pages; apprentices in the hint of question 2; the field `name` of `leadfeeder`.
- A slip of the agent in this session: two shell commands carried a backtick (one search with an unmatched one, which bash refused before running anything; one with escaped ones inside a search pattern). Nothing ran from a text; from then on searches with backticks used the Grep tool.

### How to look at it

`npm run preview:examples`, then http://127.0.0.1:3000/bfsg (the three texts), http://127.0.0.1:3000/datenschutz (the paragraphs "Aufruf der Website", "Prüfung einer Website", "Wie lange wir Daten speichern"), http://127.0.0.1:3000/bericht/beispiel/land (the note next to "Aufgerufen aus: Niederlande"). The package: `docs/review-package.md`.

## C8: quality check of the scanner (01.12.2026)

Session C8 by the brief of stage C, 18:18 to about 19:40 (about 1 hour 20 minutes). Branch `c8-quality`, **merged into `main`** at the end. No Cloudflare, no deploy, nothing pushed. The listed sites were visited only as the session message allowed: each homepage and Impressum once (no retry), and the 10 homepages of the sample once more for Lighthouse; Claude Code refused no visit. Two helpers (Sonnet) did the blind check of the sample, after the visits and before the final run; none during a heavy run.

### Steps 1 and 2: Fedor's answers to the open points of C7 (c111da0)

- Home page: "Zu den häufigsten Funden gibt es eine Anleitung für Ihr System." instead of the reference's "Zu jedem Fund gibt es die passende Anleitung für Ihr System." (draft). `npm run visual` and `motion` put the decided paragraph into the reference of the home page (`HOME_DECIDED_TEXTS`), and `visual` prints the number against the unchanged reference too; `npm run a11y` compares only the order of the Tab stops with the reference, which the text does not change. Unit test `web/test/home-text.test.tsx`.
- Datenschutzerklärung, "Empfänger": the exceptions to the processing on behalf (the network data Cloudflare derives for itself and its public DNS service, for which Cloudflare is itself responsible by its privacy policy), draft.
- "Stand" of the legal pages: in C9, before the launch (`docs/backlog.md`). All three in `docs/decisions.md` and `docs/content-drafts.md` ("Session C8").

### Step 3: the review package in two parts (5767a49)

- `docs/review-package.md`: part 1 "Vor dem Start" (legal pages, header and footer, home page with the form, lead form, scan screen, the frame of the report with its head, measures, labels, notes and states, BFSG page, "So prüfen wir", "Für Agenturen", 404) and part 2 "Nach dem Start" (titles and texts of findings, steps of the fixes, texts of the points of "Bitte selbst prüfen", names of services, then stage D). The texts of the three files of report texts are split by the name of their constant (`REPORT_TEXT_NAMES`); a new name stops the command until it is put into one list. Final texts of the reference: "reference: final, no review needed".
- 931 texts: **part 1 679** (450 drafts to review, 229 final texts of the reference), **part 2 252** (219 drafts, 33 final). One more than in C7: "Bilder" is in both parts now (a word of the Stückliste and the name of a manual check).

### Step 4: the quality check (beef64e, bb5e281; `docs/measurements/c8.md`)

- Tools in git: `scanner/src/local/htmlcs-compare.ts` (pa11y's engine HTML_CodeSniffer, `@pa11y/html_codesniffer` 2.6.0 pinned, WCAG2AA errors as pa11y 10 runs it, on the scan's own page load, element by element against the same axe-core), `npm run scan:local -- --htmlcs`, `scanner/src/local/lighthouse-sites.ts`. Dry runs only on our fixture pages.
- The sample, by rule before the run (`local/c8/sample.txt`): the 10 sites in no earlier blind check of the legal results (A4 and fix-a3 checked the other 20, on which the Impressum rules were fitted): Site 03, 06, 09, 12, 15, 18, 21, 24, 27, 30.
- Fresh run 18:35 to 18:41: 30 of 30 captured on the first load; Impressum analysed 30 of 30. Lighthouse 18:41 to 18:45 on the 10 sites.
- Node: the laptop has Node 26.13.1 since 29.11.2026, the project pins 24.15 with `engine-strict`; the package was installed once with `--engine-strict=false` (a browser script; the lockfile gained only it, `tldts-core` stays 7.5.5). Backlog, for Fedor.

### Numbers against the merge condition of C8

- Numbers in `docs/measurements/c8.md`: yes.
- **0 false positives** in legal findings on the 10 sites of the blind check: 16 third-party findings, all 16 named by the two reviewers, without seeing the scanner's result, as third parties contacted by the top-level page; 20 Impressum and Datenschutz links found, 20 the reviewers'; 33 fields found, 0 wrong (3 differences judged right by hand); the second tab judged the same on 10 of 10; no missing Impressum link. The 21 third parties only the reviewers named are hints, the consent tool or parts of a finding in the scanner's report; some are rules data candidates (false negatives, backlog).
- Lighthouse, 10 sites × 7 rules: the same number and the same elements on 70 of 70.
- pa11y's engine, 30 sites: 357 element differences; 349 with a cause reproduced on a local test page or read from the engines' code (axe tests only what can be seen and leaves undecided contrast to a manual check, HTML_CodeSniffer tests every element and computes contrast from the CSS; pa11y hides warnings; an image alone in a link is reported on the link; a placeholder or a title is a name for axe only; 5 links of one page that changed between the runs); **8 explained only in part** (colour swatches of one shop whose result for axe depends on the site's CSS; backlog). None shows a wrong result of the scanner.
- Impressum fields: 3 of the 100 fields present on the 30 sites missed (3.0 %): the two register entries known since A4 and one VAT number written as 11 digits without "DE". **The Claude API stays off** (at most 5 % allowed).
- The standard checks, one after the other from 18:58 to 19:31, nothing else running (logs `local/runs/c8-final-*`): `npm test` 1,896 of 1,896 (96 files); `typecheck` no errors; `test:integration` scanner 93 of 93, worker 70 of 70; `build:web:draft` passes (12 pages, 25 rules, the longest line 1,600 characters); `build:web` fails only on the 11 fields of the owner file and `web/out` (16 files), the replacement of 30.11.2026; `check:report` Problems 0 (142 pages with the CSP of production, 0 CSP violations, 0 requests to other hosts); `check:scan` Problems 0 (110 pages, 0 CSP violations, 0 requests to other hosts); `visual` 0.000 % on every comparison, the home page 0 pixels (strict 0) at both widths against the reference with the decided sentence (0.126 % and 0.257 % against the reference as it is), the pages C8 did not change 0.000 %; `motion` 0 differences in the animation lists, the largest frame difference 0.000 % (the home drawing 0 pixels at every moment), 0 CSP violations; `a11y` Problems 0, 0 CSP violations, 0 requests to other hosts; `self-scan` Problems 0.
- Leak search over the full list (319 strings: the 275 of C7 and the values of the C8 run and reviews) for the 4 commits of `main..c8-quality` before this one: 0 hits in the messages; the 1 hit in an added line is the public address of the site in the text of the printed report (`docs/review-package.md`); the 52 matches in 32 of 564 tracked files are the known false ones and that address. Rule of finding 93: the only "Site NN" in added lines is the list of the sample. `git ls-files local` is empty. No personal data of the owner in any file.

### How to look at it

- The home page: `npm run preview:examples`, http://127.0.0.1:3000/ (the second sentence under "Ihre Website, nachgemessen."); the Datenschutzerklärung: http://127.0.0.1:3000/datenschutz, section "Empfänger".
- The package: `docs/review-package.md` (part 1 first). The measurements: `docs/measurements/c8.md`.

## C9: deploy preparation (01.12.2026)

Session C9 by the brief of stage C, 22:07 to about 23:15 (about 1 hour 10 minutes). Branch `c9-deploy`, **merged into `main`** at the end. Nothing of production was deployed and the real database was not created; on Cloudflare only the lab of step 9 (four lab Workers and a lab D1, then the lab launcher Worker for two minutes), all deleted and checked. No listed site opened, nothing pushed. One helper (Sonnet, read only) summed up the open legal points (step 11) before the lab; none during the lab and the final run.

### Steps 1 and 2: Node 26 (249f01b)

- Fedor's answer 1: `.nvmrc` and `.node-version` 26.13.1, `engines` `>=26.13.1 <27` in the root and the three workspaces, `engine-strict` kept. The lockfile changed only in the four `engines` entries of the root and the workspaces (npm reads them from the lockfile; `npm install --package-lock-only` changed nothing more). Every other package with `engines.node` allows 26.13.1, except the optional `sharp-win32-ia32` of another platform.
- `npm ci` with `engine-strict`: 272 packages in 45 s, without a way around it; wrangler 4.166.0 and esbuild work without the postinstall scripts that npm 11.20 did not run. `npm test` 1,896 of 1,896 right after.
- `@pa11y/html_codesniffer`: only in the root's `devDependencies` (`"dev": true` in the lockfile), imported only by `scanner/src/local/htmlcs-compare.ts`; the dry run finds it in neither bundle nor in `web/out` (below). `@types/node` stays 24.19.2 (backlog).
- Fedor's three answers in `docs/decisions.md`.

### Steps 3 and 4: the configuration, `npm run d1:set-id`, `npm run deploy` (9063f22)

- `web/scripts/deploy-config.ts`: the two Workers and their order, the public address, the six migrations, the four secrets each on its Worker (RATE_LIMIT_SECRET and ALTCHA_HMAC_KEY on the scan Worker, required; the two Telegram secrets on the API Worker, optional). The configs already had the right values (the scan Worker without `workers_dev` and `preview_urls`, the API Worker without `preview_urls`, the D1 binding, the crons); their comments now point to the runbook. The D1 id stays the placeholder.
- `npm run d1:set-id -- <id>`: the form of a D1 id (not the placeholder), both configs, read again afterwards; nothing written when a file is not as expected. `--lab`: git-ignored copies of the four lab configs.
- `npm run deploy`: the placeholders of the owner file and the legal sources (before the build), the D1 id, `npm run build:web`, the keys on the scan Worker (`wrangler secret list`; without them nothing is deployed), the scan Worker, the API Worker; stops at the first error. `--dry-run` (the draft build and both bundles into a temp folder, searched for HTML_CodeSniffer), `--lab`.
- Run here: `npm run deploy` stops at the 11 placeholders of the owner file (exit 1, no other command); `d1:set-id` refuses a wrong id and the placeholder.

### Steps 5 and 6: `npm run secrets:put` (a31d7d3), `npm run smoke` (1023291)

- `secrets:put`: the two keys made (32 random bytes as 64 hex characters, different, new each run), never printed or written to a file; the Telegram secrets from `worker/.dev.vars` or one line that they are skipped; one `wrangler secret bulk` per Worker with the values on the standard input; wrangler's log in a folder of the run, searched for the values and deleted. Order: `secrets:put` first (wrangler makes an empty draft without an address for a Worker that does not exist yet), then `deploy`, which refuses without the keys: tried in the lab.
- `smoke`: the ten pages and the 404 page (status, German HTML, the five headers), http:// to https://, `/api/challenge`; GET only, no check started. Against `npm run dev:local`: 13 of 13 checks.

### Step 7: "Stand: Dezember 2026" (f502936)

- The three legal pages; "So prüfen wir" and "Für Agenturen" keep November (their texts did not change). The review package written again: 931 texts as before.

### Step 8: the runbook (23296e8)

- `docs/deploy.md` in English, `local/deploy-ru.md` in Russian (not in git): cmd, one command per step, what Fedor sees and what to do otherwise, with the lines of the commands and of wrangler as seen in the lab; the rollback; the push only with `git -C D:\dev\website-check push origin main`.

### Step 9: the lab on Cloudflare (2eb3c82, d7b8d7e; `docs/measurements/c9.md`)

- Lab D1 with `--jurisdiction=eu` (`d1 info`: `"jurisdiction": "eu"`), migrations 0001 to 0006 in order, four lab Workers; the three drivers send an ALTCHA solution.
- The order: `secrets:put -- --lab` before the Workers existed (drafts without an address, 404/1042), then `deploy -- --lab`; right after, `/api/challenge` 200 three times; the lab scan Worker without an address (404).
- **CPU of the API Worker**, 3 rounds on fresh instances, 30 of 30 requests with their tail event, outcome `ok`: challenge 0 to 2 ms (9 requests), start with the solution 0 to 2 (6), status 0 to 2 (6), cancel 0 to 1 (6), lead 2 to 4 (3); the first requests of fresh instances 1 to 2 ms; **0 above 8 ms**. Telegram is not set in the lab: the three leads were stored with `not-configured`.
- Three full checks as tabs of one browser (our three fixture hosts): one session of 20.3 s, three reports `complete` and valid. **Browser time of the session: 20.3 s.**
- **http:// on workers.dev:** a lab Worker deployed for two minutes answered http:// itself (no redirect to https://). Our scanner would report "keine Weiterleitung auf HTTPS" for our public address; `npm run smoke` shows it as its one known problem; `docs/backlog.md` (Our own site) has the ways; Fedor decides.
- Deleted: the five lab Workers (404/1042, code 10007 each), the lab D1 (`d1 list`: `[]`), `LAB_TOKEN` out of `worker/.dev.vars`, the generated configs.

### Steps 10 and 11

- `worker/.dev.vars` holds no `TELEGRAM_*`: no real message; the first one is C10.
- The open legal points (C4, C5, C6, C7, C8) are listed for Fedor in the report of C9; no text changed.

### Numbers against the merge condition of C9 (final run 22:46 to 23:10, one check after the other, nothing else running)

Logs `local/runs/c9-final-*`.
- Dry run of both Workers: passes (scan Worker 2,155.7 KiB, gzip 522.1 KiB; API Worker 42.4 KiB, gzip 12.9 KiB; 0 files with HTML_CodeSniffer in the bundles and in the 77 files of `web/out`).
- `npm test` 1,933 of 1,933 (99 files; 1,896 plus 37 of C9: `deploy.test.ts` 21, `secrets-put.test.ts` 11, `smoke.test.ts` 5); `typecheck` no errors.
- `test:integration`: scanner 93 of 93, worker 70 of 70.
- `build:web:draft` passes (12 pages, 25 rules, the longest line 1,600 characters); `build:web` fails only on the 11 fields of the owner file and `web/out` (16 files), the replacement of 30.11.2026.
- `check:report` Problems 0 (142 pages with the CSP of production, 0 CSP violations, 0 requests to other hosts); `check:scan` Problems 0 (110 pages, 0 CSP violations, 0 requests to other hosts).
- `visual` 0.000 % on every comparison (C9 changed no designed page); `motion` 0 differences in the animation lists, every frame 0.000 %; `a11y` Problems 0, 0 CSP violations, 0 requests to other hosts; `self-scan` Problems 0.
- The lab deleted and its absence checked: yes. CPU at most 8 ms on every request: yes (at most 4 ms). The tests of steps 3 to 5 pass.
- Leak search over the full list (319 strings) for the 8 commits of `main..c9-deploy` before this one: the 7 hits in added lines and the 1 in a message are the public address of the site decided by Fedor; the uuid in 9063f22 is the invented id of the tests; the lab database id, the version ids and the account's e-mail address are in no commit and no tracked file. No "Site NN". `git ls-files local` is empty.

## C9a: the redirect from http:// to https://, two small legal points (02.12.2026)

Session C9a, outside the list of the brief of stage C (Fedor's message), 15:43 to about 17:15 (about 1 hour 30 minutes). Branch `c9a-redirect`, **merged into `main`** at the end. Nothing of production was deployed; on Cloudflare only the lab of step 2 (a lab D1, the lab scan Worker and the lab site Worker), deleted and checked. No listed site opened, nothing pushed. One helper (Sonnet, read only) tried the sources of the BFSG hint before the lab (EUR-Lex and the Commission refused automated reads); none during the lab and the final run.

### Step 0: `.history/` and `desktop.ini` (00b7836)

- Both in `.gitignore`; `git status` showed neither afterwards, `git ls-files .history` empty. The content of `.history/` was not read.

### Step 1: the redirect (c66cde7)

- Fedor's choice (a). `worker/wrangler.jsonc`: the assets binding `ASSETS` and `run_worker_first: ["/*", "!/_next/*", "!/favicon.ico", "!/icon.svg"]`. `handleFetch` in `worker/src/app.ts`: over http:// on a public host a page (and the 404 page of an unknown address) gets 301 to the same path and query over https://, the API 403 `https-required` (why not a redirect: `docs/decisions.md`); over https:// and on the loopback of local `wrangler dev` the API goes to `handleRequest` as before and every other path to `env.ASSETS.fetch` unchanged. The `_headers` rules apply to an answer through the binding too (the asset Worker's code, read in wrangler's copy, and the lab).
- Tests: `worker/test/https-redirect.test.ts` (21: redirect GET and HEAD of 18 addresses with and without a query, the port, the headers of the redirect, the refusal of the API for four methods, the pass-through to the assets, the loopback, the routing rules) and the config test of `api-bundle.test.ts`.
- Local `wrangler dev`, the old and the new `assets` block: the warm snapshots (56 answers) equal; `npm run smoke -- --base http://127.0.0.1:8787` 13 of 13; one Worker request per page view on all ten pages.

### Step 2: the lab (`docs/measurements/c9a.md`; a982523)

- `website-check-lab` with our site (the draft build) first with the routing of `main`, then with C9a; the lab scan Worker behind it; the API's writes behind the lab token (`worker/src/lab/site.ts`, `worker/wrangler.lab-site.jsonc`, driver `web/scripts/redirect-lab.ts`).
- Before: http:// answered the page itself (HTTP 200), smoke `Problems: 1`.
- Over https:// before and after: 56 answers, 0 differences (status, body, every header but `date` and its like; warm snapshots, since `cf-cache-status` is MISS on the first request after a deploy).
- After: http:// 301 to https:// on every page address and the 404 page, GET and HEAD, the API 403 (48 of 48; in two other runs one request each got no answer, `ECONNRESET`: 2 of 444 http:// requests with Node's fetch, 0 of 150 with curl); smoke 13 of 13, 0 problems.
- Our scanner on the lab address (one full check): HTTPS, the redirect and 5 of 5 headers counted, 0 findings, 0 services; 5 manual checks (4 Impressum fields of the placeholders, the contrast undecided by axe on the grid, known since B1 part 2). Browser: 7.5 s.
- CPU: 200 requests in 10 rounds, 188 with their tail event, at most 1 ms; the three rounds on fresh instances with one second between requests 60 of 60. The 12 without an event (rounds at full pace) ran in the Worker; two tails at once missed the same ones.
- One page view costs one Worker request (tail: 10 events for 10 pages).
- Deleted and checked (error 1042, code 10007 for the four lab names, `d1 list` `[]`); the lab token out of `worker/.dev.vars`.

### Steps 3 to 5 (7a1d4d5, 31853aa, eb82988)

- `docs/deploy.md` and `local/deploy-ru.md`, step 8: `npm run smoke` must show 0 problems with the line `ok  http:// → https://: HTTP 301 …`; the line of the expected error is gone.
- `leadfeeder`: `name` "Leadfeeder (formerly Dealfront)".
- BFSG page, question 2: "… Auszubildende zählen nicht mit." (draft); the source in `docs/rules-sources.md` (Annex of 2003/361/EG, Art. 5), with the note that no automated read of its wording succeeded in C9a; `BFSG_DECIDED_TEXTS` puts it into the reference; `npm run review:package` (931 texts).
- Fedor's decisions in `docs/decisions.md`; C9a in the log of `docs/brief-c.md`.

### Numbers against the merge condition of C9a (final run 16:33 to 17:06, one check after the other, nothing else running)

Logs `local/runs/c9a-final-*`.
- Lab: the redirect from http:// on every page and on the 404 page: yes (48 of 48; 2 requests of 444 without any answer, above). Over https:// the answers before and after the fix the same: 56 of 56. Smoke 0 problems. Our scanner counted the redirect: yes. CPU at most 8 ms on every request: at most 1 ms (188 of 200 with their event, the three fresh rounds 60 of 60). Browser at most 1 minute: 7.5 s.
- Dry run of both Workers: passes (scan Worker 2,155.7 KiB, gzip 522.1 KiB; API Worker 43.8 KiB, gzip 13.3 KiB, with `env.ASSETS`; 0 files with HTML_CodeSniffer in the bundles and in the 77 files of `web/out`).
- `npm test` 1,955 of 1,955 (100 files); `test:integration` scanner 93 of 93, worker 70 of 70; `typecheck` no errors.
- `build:web:draft` passes (12 pages, 25 rules, the longest line 1,600 characters); `build:web` fails only on the 11 fields of the owner file and `web/out` (16 files): `web/content/owner.json` still holds the placeholders, so the replacement of 30.11.2026 applies.
- `check:report` Problems 0 (142 pages with the CSP of production, 0 CSP violations, 0 requests to other hosts); `check:scan` Problems 0 (110 pages, 0 CSP violations, 0 requests to other hosts).
- `visual`: the BFSG page 0 pixels against the reference with the new sentence at 1440 and 390 px, in the start state and at the end of all four paths; home, scan screen and report 0.000 %. `motion` passes (every frame 0.000 %, 0 differences in the animation lists, 0 CSP violations); one frame of the home page at 390 px, 0.08 s after a layer switch, has 23 pixels in the strict count (0 in C9) in both of two runs; C9a changed nothing of the home page (`git diff main -- web/`: the BFSG text, its decided copy, the lab script). `a11y` Problems 0, 0 CSP violations, 0 requests to other hosts; `self-scan` Problems 0.
- Leak search over the full list (321 strings), the tracked files and the 8 commits of `main..c9a-redirect` before this one: the 4 hits in added lines and the 2 more in tracked files are `devbyfedor-dev.workers.dev` of the public address decided by Fedor and of the lab address; 0 in messages; the lab database id in no commit and no tracked file; no "Site NN" added. `git ls-files local`, `.history` and `.dev.vars`: empty.
- The lab deleted and its absence checked: yes.

## C10: checks on the live address (02.12.2026)

Session C10 by the brief of stage C, 19:43 to about 20:25 (about 40 minutes). Branch `c10-live`, **merged into `main`** at the end. Only files in `docs/` changed; nothing deployed, nothing pushed, the production database only read. Numbers in `docs/measurements/c10.md`. No listed site opened on this computer (its browser refused 0 requests to other hosts, none was made). Two helpers (Sonnet, read only) for step 7, after the measurements. Another project's development server and Fedor's Chrome were open on the computer during the session (no Trafalgar measurements).

### The main finding: the live home page runs none of its scripts

- On production `GET /` sends two CSP policies in one header (the page's own and the one of the rule `/*`); Chrome stable 158 and Chromium 159 enforce both, 7 of the 9 inline scripts are blocked, React does not start ("Minified React error #412"), and "Website prüfen" submits the form natively to `/?url=…` without starting a check. Every other page has one policy and works. The saved snapshots of the lab of C9a show the same on Cloudflare before and after C9a; local `wrangler dev` sends one policy, so no check of the project saw it. **A visitor cannot start a check from the live site.** Not fixed (this session changes no code); `docs/backlog.md`, before the launch, with three ways.
- The checks of steps 2 and 3 were therefore started through the API with the requests of the form; the scan screen and the report in Chrome stable.

### Steps (each committed)

- Step 1: `npm run motion` once: passes; the home frame "switch + 0.08 s" at 390 px has the 23 pixels in the strict count again (0 in the normal count). Cause found by a probe, not fixed: the reference's first paint (two loads of `start.html` differ by the same 23 pixels; with the fresh paint that `motion.ts` gives paused pages, 0 in 16 loads). Also once 306 strict pixels in two frames of the report at 1440 px. Both in `docs/backlog.md`.
- The rule of the three real checks, committed at 19:52 before the run: one site per group, the shortest homepage plus Impressum time of C8; Sites 07, 24 and 29.
- Step 2: our scanner on the live address: `complete`, HTTPS and the redirect `pass`, 5 of 5 headers counted, 0 services, 0 accessibility violations, the three legal links found without a manual check, system `unknown`, **0 findings**, 3 manual checks (Handelsregister and USt-IdNr, which our Impressum does not name; the contrast on the grid).
- Step 3: three real checks on production: two `complete` (systems detected right; one with 4 findings, one with 1), one `failed` by `timeout` from the browser in Sweden (not repeated). One complete check found 2 services that the local run of C8 did not; the site sent different HTML to the browser in Sweden (the request answered 200, started by the parser). Browser time at most 51 s in the session (the times of the status plus 1 s per close).
- Step 4: lead **number 1** through the live form in Chrome stable ("Danke, Ihre Anfrage ist angekommen." after 6.0 s); the production D1 read once: the row, `notice_error` empty, rows written 0.
- Step 5: the console of Chrome stable 158.0.8127.107 on 13 live addresses: **7 CSP violations, all on the home page**, 0 elsewhere; 0 Permissions-Policy warnings (a control page shows the method sees one); 40 features Chrome knows and our header does not name, for Fedor (`docs/backlog.md`).
- Step 6: Lighthouse 13.6.0 on 11 live pages, three runs each, medians: accessibility 100 everywhere; desktop performance 99 to 100, best practices 100 except the home page (92, the console errors of the finding); mobile performance 85 to 96 (the report 85).
- Step 7: the facts about Cloudflare of the Datenschutzerklärung on 11 current pages: all hold, no text changed; the addendum is version 6.4; two notes for the review (`docs/content-drafts.md`, "Session C10").
- Step 8: a reset of the connection over http:// is not repeated and becomes the hint "Unter http:// nicht erreichbar", never the finding "keine Weiterleitung auf HTTPS", but neither a repeat nor "bitte manuell prüfen"; not fixed, `docs/backlog.md`.
- Step 9: `npm run build:web` passes in full (12 pages, 25 rules, the longest line 1,600 characters, no placeholder left); the replacement of 30.11.2026 no longer applies.
- Fedor's answers (the apprentices sentence checked against the source on 02.12.2026, the API over http:// keeps 403) in `docs/decisions.md` and `docs/rules-sources.md`.
- The history of the branch was rewritten once before the merge by the rule of finding 93 (never pushed): two commits had put the system and the findings next to the labels of the three sites; only those lines and one message changed (`git diff` of the old and the new branch: 8 lines of `docs/measurements/c10.md`).

### Numbers against the merge condition of C10

- The numbers in `docs/measurements/c10.md`: yes (steps 1 to 8, the browser time).
- Only files in `docs/` changed: yes (`git diff --stat main..c10-live`: `docs/backlog.md`, `docs/content-drafts.md`, `docs/decisions.md`, `docs/measurements/c10.md`, `docs/progress.md`, `docs/rules-sources.md`, `docs/brief-c.md`).
- Leak search over the full list (328 strings: the list of C9a with the C8 values, plus 8 values of the three production reports of listed sites; the owner file's values and the D1 id not counted, by Fedor), the tracked files and the 10 commits of `main..c10-live` before this one: the 2 hits in added lines and the 3 new ones in tracked files are `devbyfedor-dev.workers.dev` of the public address; 0 in messages. The rule of finding 93: a label next to plain numbers or in the list of the sample only, in the added lines and the messages. `git ls-files local`: empty.
- Browser of Cloudflare at most 2 minutes: at most 51 s.

## C10a: one CSP on every page of production, a browser check after a deploy, two small fixes of C10 (02 and 03.12.2026)

Session C10a, outside the list of the brief of stage C (Fedor's message), in two parts: **part 1** on 02.12.2026 from 21:28 to 23:27 (about 2 hours; the laptop restarted at 23:27, right after the final run, before this entry and the merge; at 00:06 a short report of what was done, in the same conversation) and **part 2** on 03.12.2026 from 00:10 to about 00:20 (the checks after the restart, this entry, Fedor's two answers, the merge). Branch `c10a-fix`, **merged into `main`** at the end of part 2. Nothing of production deployed (the fix goes live with Fedor's next deploy); on Cloudflare only the lab of step 6, deleted and its absence checked at the end of part 1 and again at the start of part 2. No listed site opened, nothing pushed, no helper in either part.

### Part 1: the steps (each committed)

- Before step 1 (8c91ac6): since Fedor filled in `web/content/owner.json` and the id of the real D1 database, four unit tests failed on `main` (they expected the placeholders); they now hold in either state, with no value of the owner file in them.
- Step 1, one CSP on every page (7754f10; 562ed90 from the lab): no rule of `web/out/_headers` removes a header (`!`) and no header comes from two rules; `/*` sets only the headers that are the same everywhere; each page rule sets its own CSP and Referrer-Policy; the API Worker gives the CSP and Referrer-Policy of `/404` to an answer of the assets without a CSP (the 404 page of an unknown address, the `*.txt` data files and, since the lab, the redirects of the assets such as `/methode/`; never a 304); the production build fails on a removal or a doubled header. `docs/decisions.md`.
- Step 2, the check after a deploy (34ad89c): `npm run smoke` counts the CSP policies of every page and the 404 page (exactly one, naming every inline script, style element and style attribute by its hash); `npm run smoke:browser` opens every page and the 404 page in Chrome stable (0 CSP violations, 0 errors of the page, 0 Permissions-Policy warnings, 0 requests to other hosts; React started and the layer buttons switch on the home page) and never starts a check. Runbook step 8 and the section on deploying again when only the code changed (`docs/deploy.md`, `local/deploy-ru.md`), `CLAUDE.md`.
- Step 3, the reset over http:// (b7d832d; Fedor's answer 2): one repeat after a reset of the connection in the whole check; a failed repeat is "bitte manuell prüfen" with the reason `connection-reset` and the text `security-http-redirect-reset` (draft, `docs/content-drafts.md`; the review package now has 932 texts); a refused connection stays "Unter http:// nicht erreichbar"; never a finding.
- Step 4, the Permissions-Policy (7fd1578; Fedor's answer 3): `browsing-topics`, `interest-cohort` and the five features of the built-in AI are off on every page and every answer of the API; Chrome stable 158.0.8127.107 logs 0 Permissions-Policy warnings on 11 of 11 addresses; Playwright's Chromium 159 does not know two of them and logs a warning (level warning) for each, which the checks do not count.
- Step 5, `npm run motion` (24b2610): the pair of pages of the layer switch gets the fresh layout and paint (`freshPaint`) and the click and the pause in one task (`clickAndPause`). **Not reached:** the strict count of the frame "switch + 0.08 s" at 390 px is not 0 every time (two runs of the step: 0 once, 23 once; the final run 23, and 1 at 0.16 s; the normal count 0 in every run, the check passes). A probe found the 23 in single loads of either page in every way tried (`docs/backlog.md`). Fedor's answer of 03.12.2026: it stays a sign, no more time (`docs/decisions.md`).
- Step 6, the lab on Cloudflare (2a44c06, 562ed90, a5b200c, cbaa8fa): 22:30 to 22:50 Berlin, numbers in `docs/measurements/c10a.md`; it reproduced the mistake of C10 before the fix, found one more mistake of the fix (the redirect `/methode/` → `/methode` had lost its CSP and Referrer-Policy; fixed in 562ed90 and measured again) and showed the fix on Cloudflare.
- Step 7 (42b74b3): C10a in the log of `docs/brief-c.md`; the final run from 22:52 to 23:26 on 42b74b3, one check after the other, nothing else running. No code changed after it (part 2 changed only `docs/`).

### Part 2: after the restart (03.12.2026)

- Step 1, nothing left: on Cloudflare `wrangler deployments list` answers "This Worker does not exist on your account" (code 10007) for `website-check-lab`, `website-check-lab-pages` and `website-check-lab-scanner`; the four lab addresses (`website-check-lab` over https:// and http://, `-lab-pages`, `-lab-scanner`) answer HTTP 404 with error 1042; `wrangler d1 list` names only the production database `website-check`; the production Workers `website-check` and `website-check-scanner` are there with their versions of 02.12.2026 (18:36 UTC), and the live home page answers HTTP 200. `worker/.dev.vars`: 0 lines with `LAB_TOKEN` (left: `RATE_LIMIT_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`). No process of the session: the computer started at 23:27:11, and no node, workerd, wrangler, Chrome or Chromium process ran. The working copy on `c10a-fix` at 42b74b3 and clean, no stash, no other worktree, `git ls-files local` empty. Left in place: six git-ignored `worker/*.local.jsonc` that `npm run dev:local` writes (five of 02.12.2026, one of 23.11.2026).
- Step 2, the commit made with `-m`: one commit of the branch, a5b200c ("C10a: a comparison in a test that TypeScript refused", found in the session's own log), was made with `git commit -m` instead of a message file. Its message is whole (the subject, an empty line, the Co-Authored-By line); the command held no backtick and no `$`, and its output was only the count of the tests (40 of 40) and the line of `git log`: nothing in it ran as a command. Not changed (`docs/decisions.md`). The other ten commits of the branch: no backtick and no `$` in a message, one Co-Authored-By line each.
- Steps 3 to 5: this entry, Fedor's two answers and the decision on a5b200c in `docs/decisions.md`, the note in `docs/backlog.md`, the line in the log of `docs/brief-c.md`; `npm test`, `typecheck`, the leak search, the rule of finding 93, `git ls-files local` (below); the merge.

### Numbers against the merge condition of C10a

Logs of the final run `local/runs/c10a-final-*`; the lab `docs/measurements/c10a.md`.
- Step 6 in the lab, every point:
  - before the fix the home page had two policies (`npm run smoke` Problems 1: "/: 2 CSP policies … 7 of 9 inline hashes outside CSP policy 2"; Chrome stable on `/`: 7 CSP violations, React not started, the layer buttons dead); after it every page and the 404 page exactly one, naming every inline script, style element and style attribute: `smoke` 13 of 13, Problems 0, and 56 of 56 answers of the snapshot with one policy;
  - Chrome stable 158.0.8127.107 on every page of the lab: 11 of 11 with 0 CSP violations, 0 errors of the page, 0 Permissions-Policy warnings, 0 requests to other hosts;
  - the home page in the browser: React started (1.2 s), the four layer buttons switched, "Website prüfen" started a check of our fixture (5.5 s), the scan screen reached "Bericht öffnen" (16.6 s), the report opened (17.4 s); 0 CSP violations, 0 errors, 0 warnings, 0 other hosts on the whole way; the same with our own lab address as the target;
  - the new checks against the lab address: `smoke` 13 of 13, `smoke:browser` 11 of 11 (also after the fix of the redirects);
  - the redirect from http:// 48 of 48 (301 for every page address and the 404 page, GET and HEAD; 403 for the API); our scanner on the lab address: HTTPS and the redirect `pass`, 5 of 5 headers, 0 findings;
  - over https:// the same pages before and after: 49 differences of 56 answers, every one intended (47 × Permissions-Policy, the CSP of GET and HEAD `/`);
  - CPU of the API Worker at most 8 ms on every request: 60 of 60 requests of the rounds with their own event, at most 1 ms; all 94 events with the two flows at most 3 ms;
  - the browser of Cloudflare at most 1 minute in the session: 16.1 s (two sessions, 8.637 s and 7.453 s);
  - the lab deleted, its absence checked: yes (part 1, and again in part 2, above).
- Tests of the reset and of the new check: `scanner/test/own-failures.test.ts` 19 of 19 (the 11 tests of the reset and the control of a refusal among them), `web/test/smoke.test.ts` 7 of 7 (2 of C10a), the browser tests of `smoke:browser` (`web/test/integration/smoke-browser.test.ts`) 4 of 4; run again in part 2: 27 of 27 in the three files named `own-failures` and `smoke.test`.
- Dry run of both Workers: passes (scan Worker 2,156.58 KiB, gzip 522.31 KiB; API Worker 45.25 KiB, gzip 13.69 KiB; 0 local-only tools in both bundles and in the 77 files of `web/out`).
- The standard checks (final run of part 1):
  - `npm test` 1,990 of 1,990 (100 files); `test:integration` scanner 93 of 93, worker 70 of 70, web 4 of 4; `typecheck` no errors;
  - `build:web` passes in full (12 pages, 28 rules, the longest line 1,600 characters, no placeholder left);
  - `check:report` Problems 0 (142 pages with the CSP of production, 0 CSP violations, 0 requests to other hosts); `check:scan` Problems 0 (110 pages, 0 CSP violations, 0 requests to other hosts);
  - `visual` 0.000 % on every comparison, equal to C9a to the last digit (C10a changed no designed page); `motion` passes (0 differences in the animation lists, every frame 0.000 % in the normal count, 0 CSP violations; the strict count above); `a11y` Problems 0, 0 CSP violations, 0 requests to other hosts; `self-scan` Problems 0;
  - the leak search of the final run (326 strings) found 1 hit in an added line and 0 in messages: the public address of the site decided by Fedor.
- Part 2, before the merge (00:16 to 00:18; only `docs/` changed since the final run, so the other standard checks were not run again): `npm test` 1,990 of 1,990 (100 files); `typecheck` no errors; the leak search over the full list (`local/tools/leak-check-c10a.ts`: 326 strings, the owner file's values and the id of the production database not counted, by Fedor) over the tracked files and the 12 commits of `main..c10a-fix` with the commit of this entry's first version: 1 hit in an added line, the public address of the site decided by Fedor; 0 in messages; 0 values shaped like a token, a hex key or a uuid; the tracked files 65 hits in 39 files, the same as in the final run of part 1 (the hits known from earlier sessions); the id of the account and the version ids that wrangler printed in step 1 in no commit, no message and no tracked file. The rule of finding 93: no "Site NN" in any added line or message of the branch. `git ls-files local`: empty.
- Part 2 took from 00:10 to about 00:20 on 03.12.2026 (about 10 minutes); the whole session about 2 hours 10 minutes.

## C10b: the row "Fremde Dienste vor der Einwilligung" with an unknown service, the order of "Before the launch" (03.12.2026)

Session C10b, outside the list of the brief of stage C (Fedor's message), on 03.12.2026 from 01:20 to about 02:10 (about 50 minutes). Branch `c10b-measure`, **not merged** (Fedor looks first; the session changes a row that visitors read). Nothing deployed, nothing pushed, no Cloudflare, no listed site opened (the counts below come from saved captures and reports), no helper.

### After C10a (Fedor's message of C10b)

- Fedor deployed the fix of C10a by the runbook: `npm run smoke` 13 of 13, one CSP policy on every page; `npm run smoke:browser` 11 of 11, React started on the home page. `main` is pushed at 7a7fde0.
- One real check through the form of the live home page reached its report (the three real checks of C10 had to be started through the API).
- The Telegram message "Neue Anfrage #1" of the lead of C10 arrived.

### Steps (each committed)

- Step 1 (e05c19e), Fedor's decision 1: in `buildMeasures` (`scanner/src/report/build.ts`) the Prüfmaß "Fremde Dienste vor der Einwilligung" is `manual` with `actual` null ("bitte manuell prüfen", Ist "nicht ermittelt") when no known service with a finding started before consent but an unknown service did and got an answer: exactly the services the Stückliste shows as "unbekannter Dienst" with "Graubereich" (the same function `consentOf`). A known service with a finding still gives "nicht erfüllt" with the count, no third-party service still "erfüllt" with 0; public CDNs, the consent tool, an unknown service without an answer and the quick check do not change the row. Why "nicht ermittelt" and not "0": `docs/decisions.md`. `docs/report-schema.md` describes the row.
- Step 2 (781217b): the example state `unbekannter-dienst` of the report (`web/components/report/example-report-states.ts`): an invented WordPress shop that loads only the consent tool, jsDelivr and an unknown service before consent; the row reads "0 · nicht ermittelt · bitte manuell prüfen", every other row "erfüllt". No new text; `docs/content-drafts.md`, "Session C10b", notes the two drafts in the new situation for the review. The state `gekuerzt` (85 unknown services) shows the new row too.
- Step 3 (b6f0a68), Fedor's decision 2: every item of "Before the launch (stage C)" in `docs/backlog.md` starts with its status: 47 items, 40 **Done**, 4 **Decided**, 3 **Fedor decides**; seven items moved to "After the launch", "Moved from before the launch (C10b, 03.12.2026)", each with its reason (the item of C1 without the labels of its sites). Fedor's steps of the first deploy are marked done on 02.12.2026. `docs/decisions.md` (Fedor's two decisions, three technical ones), the log of `docs/brief-c.md`.
- Step 4: the standard checks, from 01:33 to 02:04, one after the other, nothing else running (logs `local/runs/c10b-*`). Then the example page with `npm run preview:examples` (stopped afterwards, no process left).

### Numbers

- Tests of the row: `scanner/test/measure-unknown-service.test.ts` 7 tests (an unknown service before consent, also beside a CDN and the consent tool: "bitte manuell prüfen", `actual` null; a known service that needs consent, alone and beside an unknown one: "nicht erfüllt" with 1; no third-party service: "erfüllt" with 0; a CDN and the consent tool alone: "erfüllt"; an unknown service without an answer: "erfüllt"; a quick check: "nicht geprüft"); one expectation of `frame-unknown.test.ts` changed (its unknown widget answers, so the row is now "bitte manuell prüfen"); one test of the example state in `web/test/report-states.test.tsx`. On the sources of `main` 3 of the 18 tests of the two scanner files fail (the three that expect "bitte manuell prüfen"), the 15 others pass, so the other cases keep their behaviour.
- The row on the saved captures (`local/tools/measure-row-c10b.ts` before and after, `measure-row-diff-c10b.ts`; no site visited): the run of C8 **10 of 30 reports change** (of its 20 "erfüllt"; the 10 "nicht erfüllt" stay); all saved captures of listed sites under `local/` 82 of 251 with the row (of 161 "erfüllt"); captures of our own fixtures 12 of 68. Every change is "erfüllt, Ist 0" to "bitte manuell prüfen, Ist nicht ermittelt"; 0 changes the rule does not explain. Saved reports are not rebuilt; by the rule 14 of 51 reports of listed sites would change, 1 of them among the 3 production reports of C10. A known service marked "bitte manuell prüfen" in the Stückliste next to "erfüllt": 0 in all 447 captures and reports (`docs/backlog.md`, the third item "Fedor decides"). An unknown service only without an answer next to "erfüllt": 1 of the 30 of C8 (stays "erfüllt"). Of the 10 changed reports of C8, 2 changed only by hosts of the platform the site runs on that the rules data does not name (Jimdo, Shopify); the other 8 also load other unknown services (`docs/backlog.md`, "After the launch", the item on platform hosts).
- The standard checks:
  - `npm test` 1,999 of 1,999 (101 files); `test:integration` scanner 93 of 93, worker 70 of 70, web 4 of 4; `typecheck` no errors;
  - `build:web` passes in full (12 pages, 28 rules, the longest line 1,600 characters, no placeholder left);
  - `check:report` Problems 0 (146 pages with the CSP of production, 4 more than in C10a: the new state; 0 CSP violations, 0 requests to other hosts); `check:scan` Problems 0 (110 pages, 0 CSP violations, 0 requests to other hosts);
  - `visual` 0.000 % on every comparison, the summary equal to C10a to the last digit: no page with a reference shows the changed row (the example report has three findings, so its row stays "nicht erfüllt"); `motion` passes (0 differences in the animation lists, every frame 0.000 % in the normal count; the strict count of the home frame "switch + 0.08 s" at 390 px 23 pixels and 1 at 0.16 s, the sign of C10a); `a11y` Problems 0, 0 CSP violations, 0 requests to other hosts; `self-scan` Problems 0 (our own row "erfüllt" with 0, 0 services);
  - the example page: `npm run preview:examples`, `/bericht/beispiel/unbekannter-dienst` HTTP 200 at 1440 and 390 px, the row "Fremde Dienste vor der Einwilligung · 0 · nicht ermittelt · bitte manuell prüfen", the six others "erfüllt"; the Stückliste jsDelivr "Graubereich", `termin-muster.example` "unbekannter Dienst" "Graubereich", Cookiebot "nicht nötig".
- Leak search (`local/tools/leak-check-c10a.ts`, 326 strings; this session added no value of a listed site): the tracked files 65 hits in 39 files, as in C10a; `main..HEAD` (the three commits of steps 1 to 3): 2 hits in added lines, the public address of the site in two lines of `docs/backlog.md` whose status word changed; 0 in messages; 0 values shaped like a token, a hex key or a uuid. The rule of finding 93: 0 "Site NN" in added lines and messages. `git ls-files local`: empty.

### For Fedor

- Look at the row: `npm run preview:examples`, then http://127.0.0.1:3000/bericht/beispiel/unbekannter-dienst (and `/bericht/beispiel/gekuerzt`).
- Three items of "Before the launch" are his: the lead slot after a failed D1 insert, the line "Soll nach Gesetz und Richtlinie" that the review package marks as final, and the same rule for a known service that the Stückliste marks "bitte manuell prüfen" (each with the recommendation in `docs/backlog.md`).

## C10c: the merge of C10b, hosts of the platforms, a known service "bitte manuell prüfen", Fedor's answers (03.12.2026)

Session C10c, outside the list of the brief of stage C (Fedor's message), on 03.12.2026 from 02:36 to about 03:35 (about 1 hour). Branch `c10c-platform-hosts`, **merged into `main`** at the end. Nothing deployed, nothing pushed, no Cloudflare, no listed site opened (every count below comes from saved captures and reports under `local/`). Two helpers (Sonnet, read only) looked for the sources of the platform hosts, before the final run; no helper during it. Another project's development server and a job of it (about 1.4 GB) ran on the laptop during the session; every check passed in its first run.

### Fedor's message of C10c

- Fedor looked at the row on the example pages `unbekannter-dienst` and `gekuerzt`: "bitte manuell prüfen" with "nicht ermittelt" stays.
- Answers to the three questions of C10b (1: the lead slot to "After the launch"; 2: a separate question in the review package; 3: the same rule for a known service "bitte manuell prüfen") and the decision on the hosts of the platforms: `docs/decisions.md`, owner decisions of 03.12.2026.

### Steps (each committed)

- Step 1 (e5ac9a2): `c10b-measure` merged into `main` with `git merge --no-ff` (message file); this branch from `main`.
- Step 3 (620b78b, 972b4a7), done before step 2 while the helpers looked for the sources: in `buildMeasures` (`scanner/src/report/build.ts`) the row is "bitte manuell prüfen" without a count also when a known service has the consent `manual` of the Stückliste (a class that needs consent, answered only from a document the capture does not know); a known service with a finding still gives "nicht erfüllt" with the count. `docs/report-schema.md`.
- Step 4 (36adcb1), also before step 2: answer 1 (the lost slot of a lead after a failed D1 insert moved to "After the launch", "Moved from before the launch"); answer 2 (a short block "One separate question before the review" at the start of part 1 of `docs/review-package.md`, written by `npm run review:package` from `SEPARATE_QUESTION` in `web/scripts/review-package.ts`, about entry 474; the 932 texts unchanged); Fedor's decisions in `docs/decisions.md`; no item of "Before the launch" open; C10c in the log of `docs/brief-c.md`.
- Step 2 (1b6e8a4): the hosts of the platforms. A tool over the saved captures (`local/tools/platform-groups-c10c.ts`) listed the unknown services of the 254 full captures of listed sites by registrable domain with the detected system; the hosts of Shopify, Wix and Jimdo among them went to the helpers (WordPress and Shopware had none). In the rules data with a source of the platform: Shopify `shop.app` (new service "Shop Pay"), `forms.shopifyapps.com` (new service "Shopify Forms"), and to `shopify-cdn` (not-flagged) `*.myshopify.com/cdn/`, `extensions.shopifycdn.com/shopifycloud/`, `shopify-assets.shopifycdn.com/shopifycloud/`; Wix `video.wixstatic.com` (to `wix-media`, not-flagged), `duplexer.wix.com`, `panorama.wixapps.net`, `engage.wixapps.net` (to `wix-platform-other`, grey-zone); Jimdo `image.jimcdn.com`, `u.jimcdn.com`, `storage.e.jimdo.com`, `a.jimdo.com` (to `jimdo-static-assets`, grey-zone). 16 new sources in `docs/rules-sources.md`, a new section "Hosts of the platforms" with the hosts left unknown and why: `at.prod.jimdo.systems`, `api.dmp.jimdo-server.com`, `*.wixappcloud.com`, `*.wix-host.com`, the Firebase hosts of Wix Chat (no page of the platform names them); Duda is not of our list. The list of `/methode` counts 97 services (was 95; `docs/content-drafts.md`, "Session C10c").
- The sources of Shopify and Jimdo rest on one read by a helper; the Wix facts the agent checked in the pages the helper saved. The agent's own requests to the pages of Shopify and Jimdo and a follow-up question to the helper (to re-read the quotes word for word) were refused by the permission check of the session and not tried again; the second read is in `docs/backlog.md` (rules data, after the launch).
- Step 5: the standard checks and the dry run of the deploy, from 03:00 to 03:30, one after the other (logs `local/runs/c10c-*`).

### Numbers against the merge condition of C10c

- The standard checks:
  - `npm test` 2,027 of 2,027 (102 files; 28 more than C10b: 7 of step 3, 1 of the review package, 20 of the platform hosts); `test:integration` scanner 93 of 93, worker 70 of 70, web 4 of 4; `typecheck` no errors;
  - `build:web` passes in full (12 pages, 28 rules, the longest line 1,600 characters, no placeholder left);
  - `check:report` Problems 0 (146 pages with the CSP of production, as in C10b; 0 CSP violations, 0 requests to other hosts); `check:scan` Problems 0 (110 pages, 0 CSP violations, 0 requests to other hosts);
  - `visual` 0.000 % on every comparison, the summary equal to C10b to the last digit; `motion` passes (0 differences in the animation lists, every frame 0.000 % in the normal count; the strict count of the home frame "switch + 0.08 s" at 390 px 23 pixels and 1 at 0.16 s, the sign of C10a); `a11y` Problems 0, 0 CSP violations, 0 requests to other hosts; `self-scan` Problems 0;
  - the leak search (`local/tools/leak-check-c10a.ts`, 326 strings): the tracked files 65 hits in 39 files, as in C10a and C10b; the 4 commits of `main..HEAD`: 0 hits in added lines, 0 in messages, 0 values shaped like a token or a hex key, one shaped like a uuid (the invented `a0000000-…` of a host in the new test). The rule of finding 93: 0 "Site NN" in added lines and messages. `git ls-files local`: empty. Commit messages: all by message file, 0 backticks, 0 `$`.
- `npm run deploy -- --dry-run`: passes, nothing uploaded; scan Worker 2,159.70 KiB (gzip 523.10 KiB; 3.1 KiB more than C10a, the rules data), API Worker 45.25 KiB (gzip 13.69 KiB, unchanged); 0 local-only tools in both bundles and in the 77 files of `web/out`.
- Tests of steps 2 and 3: `scanner/test/platform-hosts.test.ts` 20 of 20 (every host and path of the list matches its service, class, category `platform` and provider; the hosts left unknown, other paths and look-alike hosts match nothing; every service of the category `platform` cites a source whose issuer is its platform, and every new source has its issuer; a Shopify store, a Wix site and a Jimdo site with only these hosts: no unknown service, the row "erfüllt" with 0; a host left unknown beside them: "bitte manuell prüfen"); on the rules data of `main` 18 of the 20 fail, the 2 controls of the hosts left unknown pass. `scanner/test/measure-unknown-service.test.ts` 14 of 14 (6 new of step 3 and one that compares the row with the Stückliste in the cases of C10b); on the code of `main` 2 of the 14 fail, the two that expect "bitte manuell prüfen". `web/test/review-package.test.ts` 6 of 6 (the block of answer 2).
- The row on the saved captures (`local/tools/measure-row-c10c.ts` on three states of the code, `measure-row-diff-c10c.ts`; 447 captures and reports, no site visited):
  - step 3 against `main`: 0 rows change anywhere;
  - step 2 against step 3: 16 of the 251 captures of listed sites with the row change from "bitte manuell prüfen" back to "erfüllt, 0", 1 of them of the run of C8; 0 changes the rules do not explain, 0 rows that differ from the rule, 0 unknown services changed other than the platform groups, 0 platform groups left among the unknown services;
  - so against the code before C10b the row now changes in **66 of 251** captures of listed sites (82 after C10b) and in **9 of the 30** reports of the run of C8 (10 after C10b): of the two reports of C8 that changed only by hosts of their platform, the Shopify one is back to "erfüllt"; the Jimdo one stays "bitte manuell prüfen" by `at.prod.jimdo.systems` alone; so do 7 of the 251 captures, that report among them (4 of the 7 detected as system "unbekannt");
  - unknown services: 527 → 374 in all captures of listed sites (153 fewer), 59 → 40 in the run of C8 (19 fewer); with "Graubereich" 508 → 355 and 57 → 38;
  - our fixtures: 0 changes (the 24 almost empty pages of A3 keep every row "bitte manuell prüfen", fix-a2);
  - saved reports are not rebuilt: by the rules now 13 of the 51 reports of listed sites would change (14 by the rule of C10b), 1 of them among the 3 production reports of C10.
- A host of a platform only with a source: the test above; every host and the source it rests on in `docs/rules-sources.md`, "Hosts of the platforms".
- No new visible state: the hosts of the platforms show the existing tags of the Stückliste ("Graubereich", "nicht nötig") and hint texts; `check:report` loads the same 146 pages as in C10b and `visual` equals C10b; visitors read two new short names ("Shop Pay", "Shopify Forms", drafts) and the number 97 on `/methode`.

### For Fedor

- The code of the report changed (the rules data and the row), so the live site needs the deploy again by "Deploy again when only the code changed" of `docs/deploy.md` (`npm run deploy`, `npm run smoke`, `npm run smoke:browser`), then push `main`. `package-lock.json` did not change.
- The review package can go to the native speaker as it is (`docs/review-package.md`, with the separate question at the start of part 1).

## C11: part 1 of the review package proofread by AI, the second read of the sources of C10c (03.12.2026)

Session C11 of the brief of stage C, with one replacement by Fedor's message: there is no native speaker, so the agent proofread part 1 of `docs/review-package.md` itself. On 03.12.2026 from 04:18 to about 05:35 (about 1 hour 15 minutes). Branch `c11-review`, **not merged into `main`**: Fedor looks first, the working copy stays on the branch. Nothing deployed, nothing pushed, no Cloudflare, no listed site opened. Two helpers (Sonnet, read only), both before the final run: one read the Shopify and Jimdo sources again, one read the legal pages as a second reader without seeing the agent's corrections. No helper and no other job during the final run.

### Fedor's message of C11

- Decision 1: the condition of the goal "the legal pages have been reviewed by a native speaker" becomes "an independent review by AI (session C11)"; a review by a person goes to "After the launch" (`docs/decisions.md`, the goal and the log of `docs/brief-c.md`, `docs/backlog.md`).
- Decision 2: the deploy of C10c is done (`npm run smoke` 13 of 13, `npm run smoke:browser` 11 of 11), `main` is pushed.
- Decision 3: the agent does not widen a task; what the message does not name goes to `docs/backlog.md` or as a question into the report.

### Steps (each committed)

- Step 1 of the message, the second read of the sources: one helper read the pages of the ten Shopify and Jimdo source entries of C10c again and saved their raw text; the agent checked the key quotes in the saved files. Nine of ten read (HTTP 200), the fact of each holds, no host goes back to unknown. One page (`jimdo-press-storage-images`) answered the fetch tool with 403 and was not reached another way. Two entries quote their page inexactly (`shopify-dev-shop-pay-csp`: the sentence goes on with three more hosts, one of another company; `shopify-help-pos-network`: the quoted sentence stands on the second page the entry names). Described in `docs/review-c11.md` (section 6) and `docs/backlog.md`, not corrected (Fedor's rule); one pointer line in `docs/rules-sources.md`.
- Steps 2 to 4 (88edd97): the agent read all 679 texts of part 1 in their place on the page (450 drafts, 229 final texts of the reference); the second reader read the 114 entries of the three legal pages. The corrections are in the sources (`web/lib/legal-texts.ts`, `report-texts.ts`, `info-texts.ts`, `lead-texts.ts`, `scan-texts.ts`), in their copies in two check scripts and two tests, and word for word in `docs/content-drafts.md`, which has a section "Session C11": proofread by AI, not by a native speaker, the texts stay drafts. `docs/review-package.md` rebuilt (932 texts, part 1 679).
- Step 5 (79dfaf7): `docs/review-c11.md` with every correction (page, entry, was, became, kind, the reason in one Russian sentence), what was not applied and why, the two readers compared, the answer to the question of the package, the second read of the sources, the pages before and after. One wording of the second reader taken over after the comparison (entry 31, "Diese eigenen Daten"). `docs/backlog.md`, the technical decisions in `docs/decisions.md`, the status of `docs/brief-c.md`.
- Step 6: the standard checks, from 04:55 to 05:28, one after the other (logs `local/runs/c11-*`).

### Numbers against the condition of C11

- Texts read: 679 of 679 of part 1. Corrections applied: **42 in 35 texts**: Stil 19, Terminologie 10, Rechtschreibung 9, Grammatik 4. By page: Datenschutzerklärung 17, Erklärung zur Barrierefreiheit 6, Impressum 0, "So prüfen wir" 8, the report 9, the lead form 1, the form of the home page 1; "Für Agenturen", the 404 page, the scan screen, the header and the footer 0.
- Not applied: 15 proposals. 10 would change a meaning or a fact of a legal page (each with a recommendation for Fedor), 4 are a matter of taste, 1 cannot be written with the tools of a session (no-break spaces in citations).
- Final texts of the reference changed: 0; `design/` untouched (`git diff --stat main -- design` empty). One observation on a final text (entry 588) and the answer on entry 474, both only listed.
- The two readers on the legal pages: the agent had marked 10 places, the second reader 30 and 5 that would change a meaning; 8 marked by both. Of the 23 corrections of the legal pages 13 exist only because of the second reader.
- The question of the package (entry 474, "Soll nach Gesetz und Richtlinie, Ist auf Ihrer Startseite"): yes, the line suggests a legal duty for every target. Recommendation "Soll nach Gesetz und Empfehlung, Ist auf Ihrer Startseite", not applied (final copy of the reference).
- Forbidden words of the brief in part 1: 0.
- The pages before and after (`local/tools/pages-blocks-c11.ts`, `pages-diff-c11.ts`; the example build of the texts of `main` against the branch, 23 pages at 1440 and 390 px): 46 pairs; in 24 no text changed and 0 pixels differ; in 22 only corrected texts changed (72 text blocks), 0 unchanged texts with another size or number of lines, 0 texts outside the window or cut, 0 pages that scroll sideways, 0 requests to other hosts. The corrected blocks at 390 px were looked at in the montages one by one.
- The standard checks:
  - `npm test` 2,027 of 2,027 (102 files) in the second run; in the first run one test of the worker timed out at 5 s (`worker/test/altcha.test.ts`, "a production challenge solved in Node is accepted"), 2,026 of 2,027; alone it passed 3 of 3 runs. The session did not touch `worker/`. A test with a limit of wall time, as review finding 97 (`docs/backlog.md`);
  - `test:integration` scanner 93 of 93, worker 70 of 70, web 4 of 4; `typecheck` no errors;
  - `build:web` passes in full (12 pages, 28 rules, the longest line 1,600 characters, no placeholder left);
  - `check:report` Problems 0 (146 pages with the CSP of production, 0 CSP violations, 0 requests to other hosts); `check:scan` Problems 0 (110 pages, 0 CSP violations, 0 requests to other hosts);
  - `visual` 0.000 % on every comparison (no corrected text stands on a page state compared with the reference, so no new decided text); `motion` passes (0 differences in the animation lists; the strict count of the home frame "switch + 0.08 s" at 390 px 23 pixels and 1 at 0.16 s, as in C10c); `a11y` Problems 0, 0 CSP violations, 0 requests to other hosts; `self-scan` Problems 0;
  - the leak search (`local/tools/leak-check-c10a.ts`, 326 strings), after the final run: the tracked files 65 hits in 39 files, as in C10c; the commits of `main..HEAD` (run again after the last commit): 0 hits in added lines, 0 in messages, 0 values shaped like a token, a hex key or a uuid. The rule of finding 93: 0 "Site NN" in added lines and messages. No e-mail address in added lines; `web/content/owner.json` untouched. `git ls-files local`: empty. Commit messages: all by message file, 0 backticks, 0 `$`.

### For Fedor

- To look at the changed pages: `npm run preview:examples`, then `http://127.0.0.1:3000/datenschutz`, `/barrierefreiheit`, `/methode`, `/beispiel/formular/ungueltig`, `/beispiel/anfrage/angaben-pruefen`, `/bericht/beispiel/land`, `/bericht/beispiel/fast-leer`, `/bericht/beispiel/gekuerzt`. Every correction with its wording before: `docs/review-c11.md`, section 1.
- After the merge the live site needs the deploy again ("Deploy again when only the code changed" of `docs/deploy.md`): texts of the pages changed. `package-lock.json` did not change.
- The ten points of the legal pages that only he can decide: `docs/review-c11.md`, section 2.1.

## C11, end: Fedor's answers to the review, the merge (03.12.2026)

The end of session C11 (Fedor's message): his answers to the review by AI, small corrections and the merge. On 03.12.2026 from 12:06 to about 13:10 (about 1 hour). Branch `c11-review`, **merged into `main`** with `git merge --no-ff` at the end, without Fedor's look at the pages (his permission in the message: the agent compared the pages before and after). Nothing deployed, nothing pushed, no Cloudflare, no listed site opened, no helper.

### Steps (each committed)

- Step 1 (f43950f), answer 1: two decided texts in place of final texts of the reference. The line of the Prüfmaße "Soll nach Gesetz und Empfehlung, Ist auf Ihrer Startseite" (`REPORT_TEXTS.measuresLead`) and exit 4 of the BFSG page "Für Sie als Kleinstunternehmen gelten die Pflichten für Dienstleistungen nicht. Datenschutz und Impressum betreffen Sie trotzdem." (`BFSG_EXITS[3]`). `design/` unchanged; `npm run visual`, `motion` and `a11y` put them into the reference (`web/scripts/image-diff.ts`: `REPORT_DECIDED_TEXTS` through `decidedWording`, now 3 places; `BFSG_DECIDED_TEXTS`, now 4 texts). A new unit test of the report keeps the page, the reference and the list in step. The separate question of the review package (C10c) is gone; its test now checks that the decided line is an entry of part 1 marked "draft".
- Step 2 (739f690), answer 2: four of the ten points of `docs/review-c11.md`, section 2.1, in the Datenschutzerklärung (entries 52, 55 and 78, 42, 70); the other six stay. The facts checked in the code first (below).
- Step 3 (ded5b23), answer 3: the quotes of `shopify-dev-shop-pay-csp` and `shopify-help-pos-network` in `docs/rules-sources.md` corrected as section 6 of `docs/review-c11.md` describes; the rules data unchanged; `storage.e.jimdo.com` stays in "Graubereich", a second source in `docs/backlog.md`.
- Step 4 (fff7678): "Stand: Dezember 2026" on "So prüfen wir" ("Für Agenturen" keeps November); "USt-IdNr." with the full stop in the five texts of `web/lib/report-checks-texts.ts`; decision 3 of C11 in `docs/decisions.md` rewritten (the rule stays, the reason was wrong: the hosts of the platforms were in Fedor's message of C10c). `docs/backlog.md`: the items of C11 done or decided, no item of "Before the launch" open. The review package rebuilt after each step.
- Step 5 (ca2e1ff): `docs/review-c11.md`, section 8: the answers, the checks in the code, the pages before and after.
- Step 6: the pages before and after (12:18 to 12:21), then the standard checks from 12:22 to 13:00, one after the other, nothing else running (logs `local/runs/c11e-*`).

### What the code says (entries 52, 55, 78 and 70)

- Entry 52: the counter of the calls is the `VisitorLimiter` of the API Worker (`worker/src/api/visitor-limits.ts`), one object in the memory of the isolate (`const LIMITER = new VisitorLimiter()`, `worker/src/app.ts`); its key goes nowhere else, not into D1, a log or an answer. "Steht nur im Arbeitsspeicher und wird nicht in der Datenbank gespeichert" holds.
- Entries 55 and 78: a challenge of ALTCHA expires `ttlSeconds` = 300 s after it was created (`ALTCHA_SETTINGS`, `worker/src/queue/altcha.ts`); a solution of an expired challenge is refused; the identifier of an accepted solution is kept with that time and deleted with the next accepted solution after it. The five minutes are the validity of the task, counted from its creation, not from the solution.
- Entry 70: the e-mail provider is not called a processor "in unserem Auftrag" anywhere else on the three legal pages ("liegen bei unserem E-Mail-Anbieter" twice); "in unserem Auftrag" stands elsewhere only for Cloudflare. So nothing else was left as it was.

### Numbers against the merge condition

- The standard checks:
  - `npm test` 2,028 of 2,028 (102 files; one more than C11, the test of the line of the Prüfmaße); `test:integration` scanner 93 of 93, worker 70 of 70, web 4 of 4; `typecheck` no errors;
  - `build:web` passes in full (12 pages, 28 rules, the longest line 1,600 characters, no placeholder left);
  - `check:report` Problems 0 (146 pages with the CSP of production, 0 CSP violations, 0 requests to other hosts); `check:scan` Problems 0 (110 pages, 0 CSP violations, 0 requests to other hosts);
  - `visual`: the report 0 of 5,791,680 pixels at 1440 and 0 of 2,651,220 at 390 against the reference with the decided texts and the data of schema v1 (strict 0.000 %); the BFSG page 0 pixels in all ten comparisons (the start and the four paths at both widths, also in the strict count); the home page and the scan screen 0 pixels. Against the references as they are: the report 6.023 % and 6.323 %, the BFSG page 7.945 % to 14.253 %, the home page 0.126 % and 0.257 % (the decided texts);
  - `motion` passes: 0 differences in the animation lists, every frame 0 pixels, also in the strict count (the home frame "switch + 0.08 s" at 390 px, 23 pixels in C11, is 0 now); the frames of the reference of the report with 3 decided places, of the BFSG page with 4 decided texts;
  - `a11y` Problems 0, 0 CSP violations, 0 requests to other hosts; `self-scan` Problems 0 (the same output as in C11);
  - the leak search (`local/tools/leak-check-c10a.ts`, 326 strings) before the final run: the tracked files 65 hits in 39 files, as in C11; the 10 commits of `main..HEAD`: 0 hits in added lines, 0 in messages, 0 values shaped like a token, a hex key or a uuid. The rule of finding 93: 0 "Site NN" in added lines and messages. `git ls-files local`: empty. `design/` and `web/content/owner.json` untouched. Commit messages by message file, 0 backticks, 0 `$`.
- Tests of the changed texts: `web/test/report-view.test.tsx` (the decided line: once in the reference, the page shows the decided one, the list equals `REPORT_TEXTS.measuresLead`), `web/test/bfsg.test.tsx` (the whole text of the page equals the reference with the four decided texts), `web/test/review-package.test.ts` (no separate question, the decided line an entry of part 1 marked draft), `web/test/legal.test.tsx` and `web/test/info-pages.test.tsx` (every text of the legal pages and of "So prüfen wir" word for word in `docs/content-drafts.md`).
- The review package rebuilt (`npm run review:package`, its unit test "is current" passes): 934 texts; part 1 680 (453 drafts, 227 final texts of the reference: entries 474 and 588 are drafts now, and "Stand: Dezember 2026" is new), part 2 254 (221 drafts: "USt-IdNr." is a new entry).
- The pages before and after (`local/tools/pages-blocks-c11e.ts`, `pages-diff-c11.ts`; the example build of 82fbda5 against the branch, 20 pages at 1440 and 390 px): 40 pairs; 16 without a changed text, 0 pixels each; 24 with changed texts, 36 text blocks, each one a changed text; 0 unchanged texts with another size or number of lines; 0 texts outside the window or cut, 0 pages that scroll sideways at 390 px or 1440 px, 0 requests to other hosts. The Datenschutzerklärung grew by 48 px at 1440 and 72 px at 390; every other page kept its height. The changed blocks at 390 px were looked at one by one; "USt-IdNr.?" stays on one line.

### For Fedor

- The live site needs the deploy again ("Deploy again when only the code changed" of `docs/deploy.md`): texts of the pages changed. `package-lock.json`, `worker/` and `scanner/src` did not change; no migration.

## P1: the README of the repository, the help line with a missing redirect, three observations of a check on a phone (03.12.2026)

The first session after the launch (Fedor's message). On 03.12.2026 from 17:18 to about 17:45 (about 30 minutes). Branch `p1-readme`, **merged into `main`** with `git merge --no-ff` at its end: the condition of the message held, Fedor approved the help line in the message and looks at the README on GitHub after the push. Nothing deployed, nothing pushed, no Cloudflare, no listed site opened, no helper.

### Steps (each committed)

- Step 1 (fa72b90), decision 2: the help block of the report names the finding "Keine Weiterleitung von http:// auf https://" "Weiterleitung auf HTTPS einrichten" (`HELP_TASKS.redirect`, draft); when the report has the finding without HTTPS, both findings stay "HTTPS einrichten", once; when HTTPS is "bitte manuell prüfen", the line names the redirect (technical decision). `helpView` in `web/lib/report-detail-view.ts`; three tests in `web/test/report-detail.test.tsx` (two fail on the old code, the case without HTTPS passes on both, as it should); `docs/content-drafts.md` (section "Session P1"); the review package rebuilt (935 texts, part 1 681; the new text is entry 402, draft). The line stands on no page that `npm run visual` compares with the reference (the example report names Google Fonts, Google Analytics and the contrast), so no decided text.
- Step 2 (4cd6f37), decision 1: `README.md` in English: what the service is and the live address; what it checks and what it does not do (no legal advice); the principles; how it is built; numbers, each with its source in `docs/`; how it was made (Claude Code, decisions and acceptance by the project owner); how to run it locally and `docs/deploy.md`; contact only through the form; no open-source licence, no LICENSE file. Two pictures in `docs/readme/`: the home page (1440 × 1455, 68 KB) and the top of the example report (1440 × 1330, 54 KB), from the example build at 1440 px with reduced motion, 0 requests to other hosts, palette PNG without text chunks (local script `local/tools/readme-shots-p1.ts`); the button "An Entwickler weitergeben" of stage D hidden in the picture of the report, as on the live report (the caption says so).
- Step 3 (a31affc), decision 3: "After the launch" of `docs/backlog.md` begins with the three observations of Fedor's check of the live site on a phone (the website builder of STRATO with the system "unbekannt" and two hosts "unbekannter Dienst", a candidate for the first work after the launch; a finding card split across two pages in print; the label of the Zeitschnitt A–A cut at the right edge in print). The name and the address of the checked site are not in git. Fedor's decisions 1 to 3 and two technical decisions in `docs/decisions.md`.
- Step 4: the checks of the message, from 17:29 to 17:38, one after the other, nothing else running (logs `local/runs/p1-*`).

### The help line on the saved captures

`local/tools/help-line-p1.ts` (local, run with jiti because `web/lib` imports without extensions) rebuilds the report of every saved capture under `local/` and reads every saved report, then takes the line of `helpView`; run before the edit and after it. 447 items (322 captures, 125 reports), 0 errors. The line changes in **14 of 447**: all 14 are reports of our own fixture pages from the labs of A5, C1, C2 and C9 ("HTTPS einrichten, Sicherheits-Header setzen" becomes "Weiterleitung auf HTTPS einrichten, Sicherheits-Header setzen"). On the 306 items of listed sites it changes in **0**: none has HTTPS without the redirect (the redirect passes on 191, was not checked on 111 older captures, 4 have no security part). 10 reports of fixture pages without HTTPS keep "HTTPS einrichten". 0 items with HTTPS "bitte manuell prüfen" and a missing redirect.

### Numbers against the merge condition

- `npm test` 2,031 of 2,031 (102 files; three more than at the end of C11); `typecheck` no errors.
- `check:report` Problems 0 (146 pages with the CSP of production, 0 CSP violations, 0 requests to other hosts; 36 errors in the console from the states of the API the script answers with 404, 409, 503 and no answer, 4 different, as in C11).
- `visual`: 0.000 % on every comparison: the report 0 of 5,791,680 pixels at 1440 and 0 of 2,651,220 at 390 (against the reference with the decided texts and the data of schema v1, strict 0.000 %), the BFSG page 0 pixels in all ten comparisons, the home page and the scan screen 0 pixels. Against the references as they are the same numbers as at the end of C11 (the report 6.023 % and 6.323 %, the BFSG page 7.945 % to 14.253 %, the home page 0.126 % and 0.257 %).
- The leak search (`local/tools/leak-check-c10a.ts`, 326 strings), after the final run: the tracked files 67 hits in 40 files (65 in 39 at the end of C11; the 2 new ones are in `README.md`: the address of the live site and of its form); the 3 commits of `main..HEAD`: 3 hits in added lines, each the public address of the site (twice in `README.md`, once an existing entry of the review package with a new number), 0 in messages, 0 values shaped like a token, a hex key or a uuid. The rule of finding 93: 0 "Site NN" in added lines and messages. No e-mail address in added lines. `git ls-files local`: empty. `design/` and `web/content/owner.json` untouched. Commit messages by message file, 0 backticks, 0 `$`.
- `README.md` and the two pictures (`local/tools/readme-check-p1.ts`): 0 hosts of the 30 listed sites, 0 values of the owner file, 0 e-mail addresses, 0 forbidden words, 0 "Site NN"; the owner's name only inside the address of the site. The pictures show only example pages with invented data (looked at one by one) and carry no text chunks; both under 300 KB.
- The other standard checks did not run: the session changed only a text of the report, the README and `docs/` (the message).

### For Fedor

- The help line is code of the report page: the live site shows it only after the deploy ("Deploy again when only the code changed" of `docs/deploy.md`). The README and the pictures need only the push. `package-lock.json`, `worker/` and `scanner/src` did not change; no migration.
- After the push: the README on GitHub (the pictures in `docs/readme/`).

## P2: the STRATO website builder detected, two faults of the printed report (03.12.2026)

Session P2 after the launch (Fedor's message), on 03.12.2026 from about 17:55 to about 19:10 (about 1 hour 15 minutes). Branch `p2-strato`, **merged into `main`** with `git merge --no-ff` at its end: the condition of the message held, and Fedor allowed the merge of the print without his look. Nothing deployed, nothing pushed, no Cloudflare, no listed site opened (the counts come from saved captures and reports). One helper (Sonnet, read only) looked for the sources, with one follow-up question, both before the final run; no helper during it.

### Fedor's message of P2

- Answer 1: the button of stage D in the picture of the README stays hidden. Answer 2: STRATO is no sixth system with steps of its own; only the detection and the hosts of the platform with a source of the platform (rule of C10c); no steps, no sentence "Zu jedem gibt es eine Anleitung für …" with it; the lists of systems on the home page and on "So prüfen wir" unchanged. Both in `docs/decisions.md`.

### Steps (each committed)

- Step 3 (ed300ef), done first while the helper searched: the print. A finding card avoids a break inside, its title row a break after it; the heading "Weitere Punkte mit Risiko" may end a page (with it the first card of that part could not fit a page). The label "Einwilligungsbanner erscheint nach …" stands on paper in the column of the names of its row, in two balanced lines (a copy shown only in print), the label beside the mark is hidden in print. `web/components/report/report.module.css` (print only) and `timeline.tsx`; the screen unchanged.
- Step 1 (d7a8083): the sources. The helper read 30 pages of STRATO and CM4all (all HTTP 200 but `https://cm4all.net/`, a timeout) and the datasets, saved raw; the agent checked the key quotes in the saved files. A follow-up read STRATO's gallery of designs: no links to previews. Found: STRATO calls the builder "Homepage-Baukasten" (brand STRATO, tariffs "SmartWebsite"); CM4all writes that it supplies "the Strato site builder" and the builder of Deutsche Telekom. Not found: any page of STRATO or CM4all that names `strato-editor.com`, `cm4all.net` or `fonts.cm4all.net`, or that documents a signal of the builder's pages. STRATO writes that the fonts of the builder come from a proxy in Germany it runs, without a host. The only signal: the dataset enthec/webappanalyzer, "Strato Website" (scripts from `strato-editor.com`, the global `Strftime.configuration`). The permission check refused nothing. `docs/cms-fingerprints.md` (section "STRATO Homepage-Baukasten"), `docs/rules-sources.md` ("Hosts of the platforms": the three hosts left unknown, no source added).
- Step 2 (3cccf3d): the detection. The system `strato` in `scanner/src/platform/fingerprints.ts`: `strato-editor-script` (strong: scripts of the top-level document from `strato-editor.com`; two different files name the system, as every file signal since fix-a6; images, styles and fonts of the host do not count) and `strato-strftime-global` (weak); no signal of CM4all (it supplies other providers). A host signal counts a file without its query; `PLATFORM_ANALYSIS_VERSION` 3. Report schema v1 gets the value `strato` (`report.v1.schema.json`, `types.ts`, `docs/report-schema.md`). The line "System" names it "STRATO Homepage-Baukasten" (draft, `SYSTEM_NAMES.strato`, `docs/content-drafts.md`, "Session P2"); no tab, no "erkannt", no sentence "Zu jedem …" (`isCoveredSystem`, `web/lib/fix-coverage.ts`, `scan-view.ts`); the cards show what they show for "unbekannt". The example state `strato` (`/bericht/beispiel/strato`). Tests: `scanner/test/platform-strato.test.ts` 11, `web/test/strato.test.tsx` 5. The review package rebuilt (936 texts, part 1 682; the new entry 297 "STRATO Homepage-Baukasten", draft). Fedor's answers and nine technical decisions in `docs/decisions.md`; `docs/backlog.md`: the three items of P1 done (the STRATO item in part), five items of P2.
- Step 4: the checks, from 18:21 to 19:00, one after the other, nothing else running (logs `local/runs/p2-*`).

### The saved captures (step 2)

`local/tools/strato-counts-p2.ts` on the code of `main` (its scanner sources unpacked into the scratchpad) and of the branch, `strato-diff-p2.ts`; 447 items under `local/`, no site visited, 0 errors. Listed sites, 254 captures and 52 saved reports: the system changes in **0**, **0** become STRATO, **0** show a signal of STRATO, the row "Fremde Dienste vor der Einwilligung" changes in **0**, the unknown services stay **463 → 463**; fixtures, 68 captures and 73 reports: 0, 0, 0, 0, 28 → 28. So 0 changes the rule does not explain, and 0 that it does: no file under `local/` contains `strato-editor` or `cm4all` (none of the 30 test sites runs on the builder). The run of C8 keeps its systems (WordPress 12, Shopify 4, Shopware 4, Wix 3, Jimdo 3, unbekannt 4).

### The print before and after (step 3)

`local/tools/print-pages-p2.ts` (the example build, Chromium, A4 with the page's own margin of 12 mm, every page rendered by pdf.js 5.7.284 from the scratchpad, the text of every page with its place), `print-check-p2.ts`, `print-flow-diff-p2.ts`, `print-montage-p2.ts`; every page of the example report looked at, before and after.
- The example report: **10 → 11 pages**; cards split across pages **4 of 6 → 0 of 6** (each card's title, the line after it and its last line on one page). The label: before it ended at 560.1 pt, at the right margin, and its " s" was cut off; after it stands at 33.7 pt in the column of the names, "Einwilligungsbanner / erscheint nach 1,4 s", within the page. The label had made the page 718 px wide instead of 703, so Chrome printed the whole report at **97.9 %**; after the fix at 100 %.
- What else changed: the print layout without page breaks (the print media at the width of A4) differs only in one band of 28 px, the row of the label (2,351 pixels), with the same height (9,319 px); the words of the PDF are the same 1,428, plus the " s" that was cut; three hyphenated words break at another place (the scale of 100 %), and the first row of the Prüfmaße and the last line of the help block fall otherwise. So only the breaks of pages and lines and the label changed.
- Four states beside it: `weitere-funde` 12 → 14 pages, split cards 6 of 9 → 0; `zwei-punkte` 5 → 5, 0 of 2 → 0; `fund-ohne-systeme` 4 → 5, 1 of 2 → 0; `gekuerzt` (after) its card on one page. For the three states compared, the print layout without page breaks differs in 0 pixels and the words are the same. The tallest card is 1,021 px, an A4 page holds 1,032 px: a card taller than a page breaks inside, but not after its title.

### Numbers against the merge condition

- `npm test` 2,048 of 2,048 (104 files; 17 more than P1: 11 and 5 in the two new files, one per state in `report-tab-names.test.tsx`); `test:integration` scanner 93 of 93, worker 70 of 70, web 4 of 4; `typecheck` no errors; `build:web` passes in full (12 pages, 28 rules, the longest line 1,600 characters, no placeholder left).
- `check:report` Problems 0 (150 pages with the CSP of production, 4 more than in P1: the state `strato`; 0 CSP violations, 0 requests to other hosts; 36 errors in the console from the states of the API the script answers with errors, as in P1). `check:scan` Problems 0 (110 pages, 0 CSP violations, 0 requests to other hosts).
- `visual`: **0.000 % on every comparison** (the home page, the scan screen, the report, the BFSG page in all ten), in two runs. In the first run the strict count (threshold 0) of the report at 1440 px was 0.005 % (306 pixels in the hatched bars of the Zeitschnitt and the hatched key of the legend, elements the session did not touch); the second run gave 0 pixels, as in P1, so it was noise of the gradients. The report 0 of 5,791,680 pixels at 1440 and 0 of 2,651,220 at 390 against the reference with the decided texts and the data of schema v1; against the references as they are the numbers of P1.
- `motion` passes (0 differences in the animation lists, every frame 0 pixels, also in the strict count); `a11y` Problems 0, 0 CSP violations, 0 requests to other hosts (4 errors in the console, the 404 of the check of the 404 page, as in C11); `self-scan` Problems 0 (system "unknown", 0 services).
- The leak search (`local/tools/leak-check-c10a.ts`, 326 strings), after the final run: the tracked files 67 hits in 40 files, as at the end of P1; the 3 commits of `main..HEAD`: 1 hit in added lines (the public address of the site in an entry of the review package with a new number), 0 in messages, 0 values shaped like a token, a hex key or a uuid. The rule of finding 93: 0 "Site NN" in added lines and messages. No e-mail address in added lines but the invented `name@ihre-website.de` of the form (renumbered lines). `git ls-files local`: empty. `design/` and `web/content/owner.json` untouched. Commit messages by message file, 0 backticks, 0 `$`.
- Every host of STRATO in the rules data has a source of the platform itself: there is no host of STRATO in the rules data (0 added), because no page of STRATO or CM4all names one.

### For Fedor

- The live site needs the deploy again ("Deploy again when only the code changed" of `docs/deploy.md`): the scan Worker (the detection) and the pages (the name, the print). `package-lock.json` did not change; no migration. The scan Worker first, then the API Worker, as the runbook says (a STRATO report needs the page of P2).
- To look at the STRATO report: `npm run preview:examples`, then `http://127.0.0.1:3000/bericht/beispiel/strato`; the print with "Als PDF speichern" on `/bericht/beispiel`.

## Next

- **Fedor:** the push of `main` (with P1, if not pushed yet, and P2), then the deploy (`docs/deploy.md`, "Deploy again when only the code changed"; `npm run smoke` and `npm run smoke:browser` after it); a look at the STRATO example report and at a printed report, if he wants.
- Stage C is done and the site is live. P2 did the work Fedor chose from "After the launch" (the section of the check on a phone): STRATO is detected, its print faults are fixed. Open from it (`docs/backlog.md`, items of P2): the hosts of the STRATO builder without a source (they stay "unbekannter Dienst"), the signal of STRATO checked on a real STRATO site, the card of a detected system without steps, a check of page breaks in the repository, the Zeitschnitt split between rows in print.
- Later (`docs/backlog.md`, after the launch): a review by a native speaker, if one is found; the six points of the legal pages that stay; a second source of Jimdo for `storage.e.jimdo.com` (`jimdo-press-storage-images` not read a second time); `at.prod.jimdo.systems` without a source of Jimdo; the Jimdo CDN hosts as `not-flagged`, if Fedor wants; the detection of the newer Jimdo website builder; no-break spaces in the citations of the legal pages.
- Fedor (from C10, if not done yet): look at Cloudflare's own count of the browser time of the day in the dashboard.
- Fedor, as he decides (C1, answer 1): the dynamic port range back to the Windows default (`netsh int ipv4 set dynamicport tcp start=49152 num=16384` as administrator, also for udp and ipv6). The tests and checks no longer need it.
