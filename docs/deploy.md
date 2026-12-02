# Deploy runbook (Fedor)

Written in session C9 (01.12.2026). The first public deploy of Website-Check DE to `https://website-check.devbyfedor-dev.workers.dev`. Everything here is free-plan only: if any step asks for a payment method or a paid plan, stop and do not accept it.

How to use it: open the Windows command line (cmd), one command per step, in this order. Each step says what you should see and what to do if you see something else. The commands that print secrets never show them. The same runbook in Russian is in `local/deploy-ru.md` (not in git).

Before you start: the laptop runs Node 26.13.1, `npm ci` has run in the project, and no other deploy runs.

## 0. Go to the project

```
cd /d D:\dev\website-check
```

You see: the prompt `D:\dev\website-check>`. All later commands run from here.

## 1. Fill in the owner file and commit it

1.1 Open `web/content/owner.json` in a text editor and replace every `[PLATZHALTER: …]` with your value: name, street and house number, postcode (five digits), city, the e-mail address for enquiries, phone (`""` keeps the line empty, as decided), USt-IdNr. (`DE` and nine digits, or `""`), the provider of your mailbox with its seat in one line, and the data protection supervisory authority (name, address in one line, website with `https://`). Save the file.

1.2 Check it:

```
npm run deploy
```

You see: `1. Placeholders: none in web/content/owner.json and the sources of the legal pages.`, then `The D1 database id is not set: … the database_id is still the placeholder …` and `Stopped; nothing was deployed.` That is right at this point: the database comes in step 3.
If you see `Placeholders left, fill in web/content/owner.json first:` with lines such as `web/content/owner.json: city: placeholder …` or `postalCode: not five digits`, fix exactly those fields and run the command again.

1.3 Stage the file:

```
git add web/content/owner.json
```

You see: nothing. If git answers with an error, check that you are in `D:\dev\website-check`.

1.4 Commit it:

```
git commit -m "Owner data for the legal pages"
```

You see: `1 file changed`. If git says `nothing to commit`, the file was committed before; go on.

## 2. Check the Cloudflare login

```
npx wrangler whoami
```

You see: `You are logged in with an OAuth Token, associated with the email …` and a table with your account.
If you see `You are not authenticated`: run `npx wrangler login`, allow it in the browser, then run `npx wrangler whoami` again.

## 3. Create the database in the EU and write its id into the configs

3.1 Create it, with the EU jurisdiction (it cannot be added later, and the Datenschutzerklärung says the database is in the EU):

```
npx wrangler d1 create website-check --jurisdiction=eu
```

You see: `✅ Successfully created DB 'website-check' in region EEUR` and a block with `"database_id": "…"`. Copy that id (8-4-4-4-12 letters and digits).
If wrangler asks whether it should add the binding to a configuration file, answer `n`: step 3.3 does that.
If it says a database named `website-check` already exists, do not create another one: run step 3.2 and take the id from there.

3.2 Check the jurisdiction:

```
npx wrangler d1 info website-check --json
```

You see: `"jurisdiction": "eu"` (and `"num_tables": 0` before step 4).
If `jurisdiction` is missing or not `eu`: the database is not in the EU. While it is still empty, delete it with `npx wrangler d1 delete website-check` and go back to 3.1.

3.3 Write the id into both Worker configs (replace `<id>` with the copied id):

```
npm run d1:set-id -- <id>
```

You see: `worker/wrangler.scanner.jsonc: database_id set`, `worker/wrangler.jsonc: database_id set` and `Both configs hold the id now.`
If you see `Nothing written: the id has not the form of a D1 database id`, the copy is incomplete or has extra characters; copy it again from 3.1 or 3.2.

3.4 Stage both configs:

```
git add worker/wrangler.jsonc worker/wrangler.scanner.jsonc
```

You see: nothing.

3.5 Commit them:

```
git commit -m "D1 database id"
```

You see: `2 files changed, 2 insertions(+), 2 deletions(-)`.

## 4. Create the tables in the database

```
npx wrangler d1 migrations apply website-check --remote -c worker/wrangler.jsonc
```

You see: a list of six migrations, `0001_initial.sql` to `0006_leads_form.sql`, and the question `About to apply 6 migration(s) … continue?`. Answer `y`. Then the same list with ✅ for each of the six.
If it says `No migrations to apply`, they were applied before; go on.
If a migration shows ❌ or an error: stop and send me the output (without your e-mail address).

## 5. Telegram notifications (optional)

Without the bot every lead is stored and you read it with `npm run leads`; you just get no message. With it, each lead sends "Neue Anfrage #<number>" and the time, nothing else.

5.1 In Telegram, open @BotFather, send `/newbot`, give it a name. BotFather answers with a token. Write your new bot one message (any text), so it can write to you.

5.2 Open `worker\.dev.vars` in a text editor and add one line `TELEGRAM_BOT_TOKEN=<token>`. Save.

5.3 Get the chat id:

```
npm run telegram:chat-id
```

You see: `chat id: <number> (private)` and `Put it into worker/.dev.vars as TELEGRAM_CHAT_ID=<chat id>.`; the token is never printed.
If it says `No chat yet`, write the bot a message (for example `/start`) and run it again. If it says `TELEGRAM_BOT_TOKEN is not in worker/.dev.vars`, check the line of 5.2.

5.4 Add one more line `TELEGRAM_CHAT_ID=<number>` to `worker\.dev.vars` and save. (`.dev.vars` is never committed.)

## 6. Set the secrets (before the first deploy)

```
npm run secrets:put
```

You see: `website-check-scanner: RATE_LIMIT_SECRET, ALTCHA_HMAC_KEY`, wrangler's lines `There doesn't seem to be a Worker called "website-check-scanner" …`, `Using fallback value in non-interactive context: yes`, `Creating new Worker …` (only the first time: an empty draft with no address, which the deploy replaces) and `2 secrets successfully created`. Then either `website-check: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID` with `2 secrets successfully created`, or one line `TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID: skipped, …` (no step 5). At the end `wrangler's log of this run: … 0 hold a secret value; deleted.` and `Secrets set. Next: npm run deploy`.
If you see `failed` (for example an authentication error): go back to step 2, then run this step again.
Run it once. Running it again later makes new keys: security tasks of the last minutes are refused and the visitor limits of the day start again; nothing else breaks.

## 7. Deploy

```
npm run deploy
```

You see, in this order: `1. Placeholders: none …`, `2. D1: both configs name the same database.`, `3. npm run build:web` with the build (about one to two minutes; it ends with `Placeholders: none left …`), `4. website-check-scanner: RATE_LIMIT_SECRET, ALTCHA_HMAC_KEY set.` and the line of the API Worker, `5. wrangler deploy -c worker/wrangler.scanner.jsonc` with `Uploaded website-check-scanner`, `6. wrangler deploy -c worker/wrangler.jsonc` with `Uploaded website-check`, the two schedules `0 * * * *` and `30 2 * * *`, the address `https://website-check.devbyfedor-dev.workers.dev`, and at the end `Deployed. Next: npm run smoke`.
If it stops, the last line says why, and nothing after it ran:
- `Placeholders left …`: step 1.
- `The D1 database id is not set …`: step 3.
- `npm run build:web failed`: send me the output.
- `website-check-scanner lacks … Run npm run secrets:put first.`: step 6, then this step again.
- `wrangler deploy of worker/wrangler.scanner.jsonc failed`: nothing new is live; send me the output.
- `wrangler deploy of worker/wrangler.jsonc failed`: the scan Worker is new, the site is not (on the first deploy there is no site yet). Send me the output; or roll back (below).
If wrangler asks to switch on a paid plan or to enter a payment method: answer no and stop.

## 8. Check the live site

```
npm run smoke
```

You see: one `ok` line for each of the ten pages and the 404 page (`HTTP 200, German HTML, 5 of 5 headers, 1 CSP with all … inline hashes`; the 404 page `HTTP 404`), `ok  http:// → https://: HTTP 301 to https://website-check.devbyfedor-dev.workers.dev/`, `/api/challenge: HTTP 200, a challenge, not cached`, and at the end `Passed: 13 checks.`: 0 problems. It starts no check of a website and uses no browser minute.
Any `!!` line is a problem. `!!  http://: HTTP 200 …` means the version live is older than the redirect of C9a; run `npm run deploy` again. `!!  /: 2 CSP policies, expected exactly 1 …` (or `… inline hashes outside CSP policy …`) means the version live is older than session C10a, whose fix gives every page one CSP; run `npm run deploy` again. A page without one of the headers, or a wrong status, means the deploy of step 7 is not the one live; run `npm run deploy` again. `/api/challenge: HTTP 503` means the scan Worker has no key: step 6, then step 7. Anything else: send me the output.

Then the same pages in Chrome (session C10a), as a visitor opens them:

```
npm run smoke:browser
```

You see: `Browser: 158.…` (the Chrome installed on the laptop, opened without a window), one `ok` line for each of the ten pages and the 404 page (`0 CSP violations, 0 errors, 0 Permissions-Policy warnings, 0 other hosts`; the home page also `React started, the layer buttons switch`), and at the end `Passed: 11 pages.` It takes about half a minute. It never presses "Website prüfen" and sends no form: it starts no check of a website, uses no browser minute of Cloudflare and writes nothing.
Any `!!` line is a problem; the lines below it show the first messages of the browser. `!!  /: … CSP violations; React did not start …` is the mistake C10 found on the live home page (no visitor can start a check): run `npm run deploy` again, and if it stays, send me the output. If Chrome is not installed, `npm run smoke:browser -- --chromium` uses the browser of the project's tests instead.

## 9. Read the leads

```
npm run leads
```

You see: `No new leads.` right after the launch; later each new lead with its number, time, name, e-mail, website, message and the link of the report.
If it says `wrangler d1 execute failed` with wrangler's error below it: not logged in (step 2), or the id in `worker/wrangler.jsonc` is not the database's (step 3).

## Deploy again when only the code changed

Written in session C10a. After the first deploy the database, its tables and the secrets stay; a new version of the code (for example the merge of a fix session) needs only these commands, one after the other:

```
cd /d D:\dev\website-check
git switch main
git status
npx wrangler whoami
npm run deploy
npm run smoke
npm run smoke:browser
git -C D:\dev\website-check push origin main
```

- `git switch main` and `git status`: the merge of the session is on `main`, and `git status` says `nothing to commit, working tree clean`. If it lists files, stop and send me the list.
- If `package-lock.json` changed in the merge (`git log -1 --stat` names it), run `npm ci` before the deploy.
- `npx wrangler whoami`: step 2.
- `npm run deploy`: step 7. It builds the site again and deploys both Workers in the right order.
- `npm run smoke` and `npm run smoke:browser`: step 8, both with 0 problems.
- Not needed again: steps 1, 3, 5 and 6. Step 4 only when the session report says that it added a migration (a new file in `worker/migrations`); then step 4 before `npm run deploy`.
- If `smoke` or `smoke:browser` shows a problem that another deploy does not fix: roll back (below) and send me the output.
- The push: last, only after both checks passed (Push, below).

## Roll back

A rollback brings back the code of the version before the last deploy; the data in the database stays as it is, and migrations are not undone.

The site (the API Worker):

```
npx wrangler rollback -c worker/wrangler.jsonc
```

The scan Worker, if a deploy of it caused the problem:

```
npx wrangler rollback -c worker/wrangler.scanner.jsonc
```

You see: wrangler shows the version it goes back to, asks `Please provide an optional message for this rollback` (Enter keeps "Rollback") and `Are you sure you want to deploy this Worker Version to 100% of traffic?` (answer `y`); if a secret changed since that version, it lists the secret and asks once more (answer `y`). Then `Worker Version … has been deployed to 100% of traffic.` Run `npm run smoke` and `npm run smoke:browser` afterwards (a version older than C10a shows the two CSPs of the home page again).
On the very first deploy there is no earlier version. To take the site offline then, delete the API Worker (the database and the scan Worker stay):

```
npx wrangler delete -c worker/wrangler.jsonc
```

## Push

Only `main`, only this way, after the deploy works:

```
git -C D:\dev\website-check push origin main
```

You see: `main -> main`. Never push other branches, tags or `--all`.
