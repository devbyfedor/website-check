import { handleFetch, handleRequest, isApiPath, type Env as AppEnv } from '../app.ts';
import e2e from './e2e.ts';

/**
 * Lab Worker of session C9a (Fedor's permission in the session message): our own site, the static export of web/out, with
 * the production entry of the API Worker in front of it, on workers.dev only, deleted at the end of the session. It
 * answers as production does, in two phases set by the var `LAB_PHASE` of its config:
 *
 *   before  the routing of `main` before C9a (`run_worker_first: ["/api/*"]`, no assets binding): pages come from the assets
 *           without the Worker, the API goes to `handleRequest`;
 *   after   the routing of C9a (`wrangler.lab-site.jsonc`, the same `assets` block as `wrangler.jsonc`): every request but
 *           `/_next/*` and the icons goes to `handleFetch` (http:// to https:// for pages, 403 for the API).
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
  const before = env.LAB_PHASE === 'before';
  if (url.pathname.startsWith('/lab/')) return e2e.fetch(request, env);
  const write = isApiPath(url.pathname) && request.method !== 'GET' && request.method !== 'HEAD';
  if (write && (before || url.protocol === 'https:')) return e2e.fetch(request, env);
  return before ? handleRequest(request, env) : handleFetch(request, env);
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
