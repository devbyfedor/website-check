# C9a: the redirect from http:// in the lab

Session C9a, 02.12.2026, 15:58 to 16:28 Berlin (14:58 to 15:28 UTC), with Fedor's permission in the session message. Only our own site; no site of the list was opened. No helper ran during the lab. Raw data in `local/c9a/` (git-ignored). Driver: `web/scripts/redirect-lab.ts`.

## What ran

- A lab D1 database `website-check-lab-db`, created with `--jurisdiction=eu` (wrangler: "Successfully created DB … in region EEUR"), its id only in git-ignored copies of the lab configs; the six migrations 0001 to 0006 in order (`d1_migrations` lists all six).
- The lab scan Worker `website-check-lab-scanner` (the production entry, `wrangler.lab-e2e-scanner.jsonc`) and the lab site Worker `website-check-lab` (`wrangler.lab-site.jsonc`, entry `worker/src/lab/site.ts`): the draft build of web/out (`npm run build:web:draft`, the same build in both phases) with the production fetch handler in front of it; the requests that cost something (start, cancel, lead, `/lab/*`) behind the lab token, pages and the API's reads open as in production.
- Secrets with `npm run secrets:put -- --lab` (the two keys on the lab scan Worker, the lab token on `website-check-lab`; wrangler's log: 0 files with a secret value).
- **Phase before** (15:59): the `assets` block of `main` before C9a (`run_worker_first: ["/api/*"]`, no binding), the API through `handleRequest`. **Phase after** (16:00): the `assets` block of `worker/wrangler.jsonc` of C9a (a unit test keeps the two equal), every request through `handleFetch`.

## Before the fix: http:// answered the page itself

- `curl http://website-check-lab…/`: HTTP 200, no `Location` (as the lab of C9 found).
- `redirect-lab.ts http`: 0 of 48 requests as expected (every page answered over http://, the API too).
- `npm run smoke -- --base https://website-check-lab…`: `Problems: 1 (passed 12)`, the one problem `http://: HTTP 200, expected a redirect`.

## Over https:// the answers before and after are the same

`redirect-lab.ts snapshot`, 56 answers each: GET and HEAD of 16 page addresses (the ten pages, `/index.html`, `/bfsg.html`, `/methode/`, `/pruefung?id=…`, `/404`, `/404.html`), of 2 unknown addresses (the 404 page), of 3 files of the build (a script, a style sheet, a font) and the two icons; a POST to a page; GET and HEAD of 4 reads of the API (the challenge only by the form of its JSON, it changes on every request); an empty start with the lab token (400). Compared: the status, the SHA-256 of the body and every header but `date`, `cf-ray`, `report-to`, `nel`, `server-timing` and the lab's own two.

- Two snapshots in the phase before, one right after the other: 15 differences, every one `cf-cache-status` MISS → HIT (the first request of a file after a deploy is a miss of the cache). So each phase was asked twice and the second, warm snapshots compared.
- **Before (warm) against after (warm): 56 answers, 0 differences**: the same statuses (200, 307, 400, 404, 405), the same bodies, the same headers, also the CSP with the hashes of each page and the five security headers.
- The same comparison on local `wrangler dev` before the lab: 56 answers, 0 differences.

## After the fix: http:// goes to https://

- `redirect-lab.ts http` (18 page addresses and unknown addresses, GET and HEAD, each expected 301 to the same path and query over https://; 4 API addresses with GET, HEAD and POST, each expected 403 without a redirect): first run stopped by one request without an answer (`ECONNRESET`, which one was not recorded; the script then learned to name it); second run **48 of 48**; third run 47 of 48 and `HEAD /` without an answer (`ECONNRESET`).
- Then 150 more requests over http:// with Node's fetch (which keeps connections and reuses them): 150 × 301; 150 over http:// with curl, a new connection each: 150 × 301; 150 over https:// with Node's fetch: 120 × 200 and 30 × 404 (the unknown address). So 2 of 444 requests over http:// made with Node's fetch got no answer, and every request that got one got the right one. The raw answer is well formed (`HTTP/1.1 301`, `Content-Length: 0`, `Connection: keep-alive`, `Location` the https:// address); a connection the edge closed while the client reused it would explain the two, it was not proven.
- `npm run smoke -- --base https://website-check-lab…`: **13 of 13, Problems 0** (`http:// → https://: HTTP 301 to https://website-check-lab…/`).

## Our scanner on the lab address

One full check of `https://website-check-lab.devbyfedor-dev.workers.dev/` through the lab API (`scanner/src/local/c1-lab.ts --step sites`), 16:26:22 to 16:26:34:
- `complete`, mode `full`, valid against the schema, homepage and Impressum checked, country of the visit SE (data center ARN).
- **HTTPS `pass`, the redirect from http:// `pass`, 5 of 5 headers counted**; 0 third-party services; **0 findings** (`counts.findings` 0).
- 5 manual checks, none about security: the four fields of the Impressum "nicht gefunden" (the draft build still holds the placeholders of `web/content/owner.json`), and the contrast of 38 elements that axe-core leaves undecided because of the grid behind the text (known since B1 part 2, `docs/decisions.md`, measured by pixels there).
- **Browser time: one session of 7.506 s** (Cloudflare's history, `NormalClosure`); the whole session used no other browser.

## CPU of the Worker on requests of pages (at most 8 ms on every request)

Each round right after a deploy of the lab site Worker (so it began on a fresh instance), under a tail of its own started 15 s before the first request and stopped 35 s or more after the last: 11 pages over https:// (the ten and the 404 page), `HEAD /`, `/methode.html` (307 of the assets), 6 requests over http:// (301) and one API request over http:// (403), each tagged with `?label=` (`redirect-lab.ts cpu`, summary `cpu-summary`).

- **Rounds 7, 8 and 10, one second between requests: 60 of 60 requests with their own tail event, CPU 0 ms (57) and 1 ms (3), every outcome `ok`; 0 above 8 ms.** The first request of each fresh instance (an https:// page, the first http:// one and the API refusal, which landed on instances of their own): 0 ms each.
- Rounds 1 to 6, each request right after the answer of the one before (100 to 500 ms apart): 120 requests, 108 with their event, CPU 0 or 1 ms, 0 above 8 ms. The 12 without an event did run in the Worker (each answer had the lab's `x-lab-isolate` and `x-lab-served` headers); round 6 ran two tails at once and both had the same 16 of 20 events, so Cloudflare sent no event of the other 4 to any tail. Every kind of request has events in other rounds (most 0 ms). With one second between requests every event came: the pace, not the code, decided it.
- Round 9: its deploy failed ("fetch failed", a network error on this side), so it ran on an instance that had served 13 requests; 20 of 20 events, 0 ms. Not counted as a fresh round.
- In all: 200 requests, 188 with their event, **the highest CPU 1 ms**. For comparison C9: the API's requests 0 to 4 ms.

## One page view costs one Worker request

`redirect-lab.ts view`: each of the ten pages loaded in Chromium in a fresh context, every request to our host recorded, under a tail. Per page 14 to 17 requests: **1 to the Worker (the page itself)** and 13 to 16 straight to the assets (scripts, styles, fonts under `/_next/`). The tail had exactly 10 events, one per page (`GET /`, `GET /bfsg`, …), CPU at most 2 ms. The same count on local `wrangler dev`.

## Lab deleted

- `npx wrangler delete` of `website-check-lab` and `website-check-lab-scanner`: "Successfully deleted" each (at the scan Worker wrangler warned again that it could not check for Container applications; this project never deployed any). `npx wrangler d1 delete website-check-lab-db -y`: deleted.
- Checked: `https://website-check-lab…/`, `http://website-check-lab…/` and `https://website-check-lab-scanner…/` answer HTTP 404 with error 1042, three times each; `wrangler deployments list` answers "does not exist on your account" (code 10007) for `website-check-lab`, `website-check-lab-scanner`, `website-check-lab-pages` and `website-check-lab-tracker`; `wrangler d1 list --json`: `[]`.
- The lab token removed from `worker/.dev.vars` (`npm run secrets:put -- --lab-forget`), the generated lab configs deleted.
