import { defineConfig } from 'vitest/config';

// Session C10a: the integration tests of web/scripts that start a real Chromium (Playwright) against a small site of the
// test on 127.0.0.1 (`npm run smoke:browser`). No request leaves the machine.
export default defineConfig({
  test: {
    name: 'web-integration',
    root: import.meta.dirname,
    include: ['test/integration/**/*.test.ts'],
    environment: 'node',
    testTimeout: 60_000,
    hookTimeout: 60_000,
    fileParallelism: false,
    globalSetup: ['../scanner/test/support/hold-bad-ports.ts'],
  },
});
