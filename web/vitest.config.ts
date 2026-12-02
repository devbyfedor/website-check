import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'web',
    root: import.meta.dirname,
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx'],
    // Session C10a: the tests with a browser run in `npm run test:integration` (vitest.integration.config.ts).
    exclude: ['test/integration/**', '**/node_modules/**'],
    environment: 'node',
  },
});
