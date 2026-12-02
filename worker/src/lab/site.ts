import { handleFetch, isApiPath, type Env as AppEnv } from '../app.ts';
import e2e from './e2e.ts';

/**
 * Lab Worker of session C9a (Fedor's permission in the session message): our own site, the static export of web/out, with
 * the production entry of the API Worker in front of it, on workers.dev only, deleted at the end of the session. It
 * answers as production does, in two phases set by the var `LAB_PHASE` of its config (session C10a; in C9a the phase
 * before was the routing without the Worker in front of the pages):
 *
 *   before  the routing of `main` before C10a: over https:// a page is the answer of the assets as it comes, deployed with
 *           the build of `main` (its `_headers` with the CSP of `/*` and the removals `!`), a git-ignored copy;
 *   after   the routing of C10a (`handleFetch`, the same `assets` block as `wrangler.jsonc`): an answer without a CSP gets the
 *           one of the 404 page; http:// to https:// for pages, 403 for the API, in both phases.
 *
 * As in every lab since A2 the requests that cost something stay behind the lab token of `worker/.dev.vars` (`e2e.ts`): a
 * start, a cancel or a lead (every method but GET and HEAD on `/api/*`, over https:// and in the phase before) and the
 * lab's own routes `/lab/*`. Pages and the API's reads (challenge, status, report) are open, as in production.
 *
 * A request with the query `label` (the CPU rounds of the lab driver) gets `x-lab-isolate` and `x-lab-served`, so the
 * first request of a fresh instance can be told apart; every other answer is passed on untouched.
 */

interface Env extends AppEnv {
  SCAN_QUEUE: DurableObjectNamespace;
  LAB_TOKEN?: string;
  LAB_RATE_PER_HOUR?: string;
  LAB_PHASE?: string;
}

async function route(request: Request, env: Env, url: URL): Promise<Response> {
  if (url.pathname.startsWith('/lab/')) return e2e.fetch(request, env);
  const write = isApiPath(url.pathname) && request.method !== 'GET' && request.method !== 'HEAD';
  if (write && url.protocol === 'https:') return e2e.fetch(request, env);
  // Session C10a, phase before: the routing of `main` before C10a, the answer of the assets as it comes (no CSP of the 404
  // page added; the build of `main` gives every path the CSP of the rule `/*`).
  if (env.LAB_PHASE === 'before' && url.protocol === 'https:' && !isApiPath(url.pathname) && env.ASSETS !== undefined) return env.ASSETS.fetch(request);
  return handleFetch(request, env);
}

// Random values are not allowed in a Worker's global scope: the isolate's name is made on its first request.
let isolate: string | null = null;
let served = 0;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    isolate ??= crypto.randomUUID().slice(0, 8);
    served += 1;
    const n = served;
    const url = new URL(request.url);
    const response = await route(request, env, url);
    if (!url.searchParams.has('label')) return response;
    const marked = new Response(response.body, response);
    marked.headers.set('x-lab-isolate', isolate);
    marked.headers.set('x-lab-served', String(n));
    return marked;
  },
} satisfies ExportedHandler<Env>;
