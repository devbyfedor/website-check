import { defineConfig } from 'vitest/config';

// Session A5: the Cloudflare adapter on plain `wrangler dev` (local workerd and local Chrome,
// no Cloudflare account, no browser minutes) against local fixture sites: `ssrf-dev.test.ts` runs the lab
// Workers of the end-to-end check (real API and queue object), the other files the capture function on a local Chromium.
export default defineConfig({
  test: {
    name: 'worker-integration',
    root: import.meta.dirname,
    include: ['test/integration/**/*.test.ts'],
    environment: 'node',
    testTimeout: 90_000,
    hookTimeout: 150_000,
    fileParallelism: false,
    // Session C3 (Fedor): the lower bound of the observation (3 s in production) is 0 in every test that does not check it;
    // the tests of the bound pass it themselves (`minObserveMsOf`, scanner/src/capture/settings.ts).
    env: { WC_MIN_OBSERVE_MS: '0' },
    // Session C0 part 2: no fixture server, no local runtime of wrangler and no debugging port of Chrome on a port that
    // Chrome and the fetch of Node refuse (scanner/src/local/ports.ts).
    // Session C1: a temp folder of the run's own (the `miniflare-*` folders of wrangler, Chromium profiles), deleted at its end.
    globalSetup: ['../scanner/test/support/hold-bad-ports.ts', '../scanner/test/support/integration-temp.ts'],
  },
});
