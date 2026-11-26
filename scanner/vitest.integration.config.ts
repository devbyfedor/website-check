import { defineConfig } from 'vitest/config';

// Integration tests start a real Chromium (Playwright) against local fixture pages.
// No request leaves the machine: fixture host names are mapped to 127.0.0.1.
export default defineConfig({
  test: {
    name: 'scanner-integration',
    root: import.meta.dirname,
    include: ['test/integration/**/*.test.ts'],
    environment: 'node',
    testTimeout: 60_000,
    hookTimeout: 60_000,
    fileParallelism: false,
    // Session C3 (Fedor): the lower bound of the observation (3 s in production) is 0 in every test that does not check it;
    // the tests of the bound pass it themselves (`minObserveMsOf`, scanner/src/capture/settings.ts).
    env: { WC_MIN_OBSERVE_MS: '0' },
    // Session C0 part 2: no fixture server and no debugging port of Chrome on a port Chrome refuses (src/local/ports.ts).
    // Session C1: a temp folder of the run's own (miniflare, Chromium profiles), deleted at its end.
    globalSetup: ['test/support/hold-bad-ports.ts', 'test/support/integration-temp.ts'],
  },
});
