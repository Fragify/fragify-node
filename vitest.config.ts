import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: { include: ['src/**'], thresholds: { lines: 95, branches: 90, functions: 95 } },
  },
});
